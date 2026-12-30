/* La baguette magique : les six sorts, leur dessin et leurs sons. Un invité agite son téléphone (baguette/m.html), tous les écrans de la soirée
   obéissent (ensemble/baguette.js), les lampes aussi (lib/lumieres.js). Ce fichier ne décide de rien : il montre.

   LE CATALOGUE. SORTS[id] : nom (la formule), geste (ce qu'on fait), effet et bref (ce qui arrive, en long et en court), dit (ce que l'écran annonce : au singulier, au pluriel), c (couleur vive,
   couleur pâle), d (durée en secondes), retour (l'instant où tout commence à rentrer dans l'ordre : le contre-sort y saute), lampes (liste
   d'instants [seconde, 'signe' ou 'ambiance' ou 'auto', valeur], pour lib/lumieres.js).
   POUR AJOUTER UN SORT : une entrée ici, un geste dans baguette/gestes.js, un dessin dans FX, un son dans SONS, un croquis dans CROQUIS.

   L'AFFICHAGE. Une toile WebGL transparente posée sur ce que l'écran montre déjà : photos, jeu, bestiole continuent dessous. C'est ce qui fait croire
   que l'écran lui-même se casse ou gèle.
     BAGUETTE.montre({s,k,g,qui:['Léa'],gr},{mode:'mur'|'sol',ac,cibles:()=>[éléments à retourner]})   k : numéro du sort, g : graine du hasard, gr : sort à plusieurs
     BAGUETTE.joint(k,['Léa','Tom'])   un second sorcier s'ajoute au sort k : les deux noms, le dessin redouble
     BAGUETTE.etincelle({n:'Léa',c:'#ff0'},{ac})   un petit sort sans conséquence, quand un grand est déjà en cours
     BAGUETTE.range()         le contre-sort : ce qui est en cours rentre dans l'ordre        BAGUETTE.arrete()   tout s'efface en une demi-seconde
     BAGUETTE.lecon({s:45,url,ac,mode})     les six gestes en grand, avec un QR code           BAGUETTE.prechauffe()   prépare la carte graphique
     BAGUETTE.croquis(toile,id,t)           le dessin animé d'un geste
   CONFORT. Aucun éclair répété : l'explosion est une seule lueur, sur une petite partie de l'image, et le noir ne dure que quelques secondes. */
(()=>{
if(window.BAGUETTE)return;
const RACINE=new URL('../',document.currentScript.src).href,PI=Math.PI,TAU=2*PI,borne=(v,a,b)=>v<a?a:v>b?b:v,mel=(a,b,k)=>a+(b-a)*k,doux=k=>(k=borne(k,0,1),k*k*(3-2*k)),pas=(a,b,x)=>doux((x-a)/(b-a)),sort_=k=>1-(1-borne(k,0,1))**3,entre_=k=>borne(k,0,1)**3;
const hasard=g=>{let a=(g|0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const rvb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

const SORTS={
  casse:{nom:'Patatrax',geste:'Un coup sec, de haut en bas, comme pour lancer un caillou.',court:'Un coup sec',effet:'L’écran vole en éclats',bref:'L’écran éclate',dit:['%n a cassé l’écran','%n ont cassé l’écran'],c:['#ff9a4a','#ffe3c2'],d:10,retour:6,
    lampes:[[0,'signe',[{c:'#fff2d8',l:1,f:.25,d:.25},{c:'#ff5a1f',l:.5,f:.6,d:.5}]],[0,'ambiance',{n:'Patatrax',c:['#ff6a2a','#c9452b'],l:.16,m:'respire',p:5,amp:.2,tr:.8}],[6.4,'signe',[{c:'#ffcf50',l:1,f:.9,d:.7}]],[6.4,'auto']]},
  nuit:{nom:'Noctambulus',geste:'Abaisse lentement la pointe vers le sol.',court:'Abaisser, doucement',effet:'La lumière s’éteint',bref:'Tout s’éteint',dit:['%n a soufflé la lumière','%n ont soufflé la lumière'],c:['#9aaeff','#e0e6ff'],d:8.6,retour:5.8,
    lampes:[[0,'signe',[{l:0,f:.9,d:2.4}]],[0,'ambiance',{n:'Noctambulus',c:['#1b2a6b'],l:0,m:'fixe',tr:.9}],[5.9,'signe',[{c:'#ffb347',l:.9,f:1.4,d:.3}]],[5.9,'auto']]},
  lumiere:{nom:'Toutvabienum',geste:'Lève la pointe vers le plafond et garde-la en l’air.',court:'Lever, et tenir',effet:'La lumière revient, tout se répare',bref:'Tout se répare',dit:['%n a rallumé le jour','%n ont rallumé le jour'],repare:['%n a tout réparé','%n ont tout réparé'],c:['#ffd45e','#fff3cf'],d:6.5,retour:4.5,
    lampes:[[0,'signe',[{c:'#ffdf9a',l:1,f:.6,d:2}]],[0,'auto']]},
  lierre:{nom:'Chlorofollum',geste:'Dessine un grand rond en l’air.',court:'Un grand rond',effet:'Tout passe au vert',bref:'Tout passe au vert',dit:['%n a réveillé la forêt','%n ont réveillé la forêt'],c:['#7fe07a','#dcf8d2'],d:12,retour:9.2,
    lampes:[[0,'signe',[{c:'#2fd04a',l:.9,f:.5,d:1.4}]],[0,'ambiance',{n:'Chlorofollum',c:['#1fbf3a','#57e05a','#0f9d58'],l:.8,m:'derive',p:5,tr:.6}],[10,'auto']]},
  envers:{nom:'Tourneboulum',geste:'Tends-la devant toi et tourne le poignet, comme une clé.',court:'Tourner, comme une clé',effet:'L’image se retrouve à l’envers',bref:'Tout est à l’envers',dit:['%n a mis la maison à l’envers','%n ont mis la maison à l’envers'],c:['#d08bff','#f1dcff'],d:10,retour:7.6,
    lampes:[[0,'signe',[{c:'#b04bff',l:.85,f:.5,d:.9}]],[0,'ambiance',{n:'Tourneboulum',c:['#b04bff','#ff4bd8','#6a5cff'],l:.7,m:'derive',p:3,tr:.6}],[8,'auto']]},
  givre:{nom:'Grelottus',geste:'Secoue-la de gauche à droite, comme si tu avais froid.',court:'Secouer de côté',effet:'Tout se couvre de givre',bref:'Tout gèle',dit:['%n a tout gelé','%n ont tout gelé'],c:['#9fe4ff','#e6f8ff'],d:11.5,retour:8.6,
    lampes:[[0,'signe',[{c:'#bfe9ff',l:1,f:.6,d:1}]],[0,'ambiance',{n:'Grelottus',c:['#7ad1ff','#dff4ff','#4aa8ff'],l:.75,m:'derive',p:6,tr:.7}],[9.4,'auto']]}};
const ORDRE=['casse','nuit','lumiere','lierre','envers','givre'];

/* ================= la toile ================= */
const VS='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}',
  TETE='precision highp float;varying vec2 v;uniform vec2 uR;uniform vec4 uA,uB;uniform float uT,uG;'+
  'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'+
  'float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}'+
  'float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*bn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s/.9375;}';
/* v : le bas à gauche en (0,0) ; p : en pixels depuis le haut à gauche, comme la page */
const PLEINS={
  /* l'écran à cristaux liquides crevé : l'encre qui s'étale autour de l'impact, les colonnes de couleur mortes. uA : impact (px), avancée de l'encre, force des colonnes */
  lcd:'void main(){vec2 p=vec2(v.x,1.-v.y)*uR;float m=min(uR.x,uR.y),d=length((p-uA.xy)*vec2(.86,1.))/m;float n=fb(p/m*3.1+uG*7.),n2=fb(p/m*11.+uG*3.);'+
    'float f=uA.z*.62-d+(n-.5)*.62+(n2-.5)*.10;float e=smoothstep(0.,.035,f),fr=smoothstep(-.075,.0,f)*(1.-e);vec3 c=vec3(.012,.010,.020)*e;float a=e*.975;'+
    'vec3 q=mix(vec3(.16,.05,.55),vec3(.75,.12,.62),smoothstep(.35,.7,n2));c+=q*fr*.55;a=max(a,fr*.62);'+
    'float x=p.x/uR.x;vec3 lc=vec3(0.);float la=0.;for(int i=0;i<11;i++){float k=float(i),hx=h1(vec2(k*3.7+uG,2.3)),w=(.6+2.6*h1(vec2(k,uG+5.)))/uR.x*m/900.;float cx=mix(hx,uA.x/uR.x,.45*step(.4,h1(vec2(k+.5,uG))));'+
      'float on=step(h1(vec2(k*1.9,uG+8.)),uA.w)*(1.-smoothstep(w*.7,w,abs(x-cx)));float t=h1(vec2(k+9.,uG+1.));vec3 kc=t<.2?vec3(1.,.15,.75):t<.4?vec3(.1,1.,.45):t<.6?vec3(.15,.85,1.):t<.8?vec3(1.):vec3(1.,.9,.15);lc=mix(lc,kc,on);la=max(la,on*.86);}'+
    'float bx=h1(vec2(uG,77.))*.7+.1,bw=.035+.05*h1(vec2(uG,31.)),ba=step(bx,x)*step(x,bx+bw)*smoothstep(.35,.8,uA.w)*.34;vec3 bc=vec3(.55,.95,.80)*ba;float r=1.-e*.35;'+
    'c=c*(1.-ba)+bc;a=a+ba*(1.-a);c=c*(1.-la*r)+lc*la*r;a=a+la*r*(1.-a);gl_FragColor=vec4(c,a);}',
  /* la nuit : l'encre vient des bords, puis une flamme rouvre l'image par le milieu. uA.x : nuit, uA.y : retour du jour, uB.xy : la flamme */
  nuit:'void main(){vec2 p=(vec2(v.x,1.-v.y)*uR-uB.xy)/min(uR.x,uR.y);float d=length(p)/length(uR/min(uR.x,uR.y))*2.;float an=atan(p.y,p.x);vec2 w=vec2(cos(an+uT*.35-d*2.2),sin(an+uT*.35-d*2.2))*(1.2+d*2.4);float n=fb(w+uT*.12),n2=fb(p*5.-uT*.25);'+
    'float k=smoothstep(0.,.42,d+(n-.5)*.95+(n2-.5)*.18-(1.55-2.35*uA.x));float r=uA.y*1.75,o=smoothstep(r-.34,r,d+(n2-.5)*.22+(n-.5)*.16);o=mix(1.,o,step(.001,uA.y));float a=k*o*.988;'+
    'vec3 c=vec3(.010,.013,.034)+vec3(.018,.020,.055)*n+vec3(.02,.0,.03)*n2*n;float b=k*(1.-abs(o*2.-1.))*uA.y*(1.-uA.y)*4.;c=c*a+vec3(1.,.50,.14)*b*.42;gl_FragColor=vec4(c,max(a,b*.30));}',
  /* le jour : de grands rayons d'or qui tombent, et montent. uA.x : force */
  jour:'void main(){vec2 p=(vec2(v.x,1.-v.y)*uR-vec2(uR.x*.5,-uR.y*.22))/min(uR.x,uR.y);float an=atan(p.x,p.y),d=length(p);float r=fb(vec2(an*7.+uT*.10,uT*.16))*.6+fb(vec2(an*17.-uT*.16,uT*.12+4.))*.4;r=smoothstep(.40,.82,r);float s=exp(-d*.75);'+
    'float h=exp(-abs(v.y-.0)*3.2)*.35;float g=(r*1.65*s+.20*s+h*.5)*uA.x;vec3 c=mix(vec3(1.,.62,.20),vec3(1.,.90,.62),clamp(r*s*1.4,0.,1.))*g;gl_FragColor=vec4(c,g*.10);}',
  /* une brume de sous-bois sur les bords. uA.x : force ; uB : couleur */
  brume:'void main(){vec2 q=v-.5;float b=smoothstep(.22,.74,length(q*vec2(1.12,1.18)));vec2 p=vec2(v.x*uR.x/uR.y,v.y);float n=fb(p*2.6+vec2(uT*.07,-uT*.03)),m=fb(p*6.-vec2(uT*.05,uT*.02));float a=b*(.30+.75*n)*(.6+.6*m)*uA.x;gl_FragColor=vec4(uB.rgb*a,a*uB.a);}',
  /* le givre : uS le dessin des plumes, uS2 l'instant où la glace arrive ; uA.x : avancée de 0 à 1, uA.y : fonte ; uB.xy : cadrage */
  givre:'uniform sampler2D uS,uS2;void main(){vec2 u=vec2(v.x,1.-v.y);u=(u-.5)*uB.xy+.5;float T=texture2D(uS2,u).r;float gr=h1(floor(u*vec2(1280.,720.)));float d=texture2D(uS,u).r;float av=uA.x*1.12,l=smoothstep(T+.0,T-.07,T*2.-av);'+
    'l=smoothstep(.0,.09,av-T-(1.-d)*.05);float bord=smoothstep(.0,.05,av-T)*(1.-smoothstep(.05,.17,av-T));float px=1./1280.;float dx=texture2D(uS,u+vec2(px*1.5,0.)).r-d,dy=texture2D(uS,u+vec2(0.,px*1.5)).r-d;'+
    'float lu=clamp(.55+(dx*.8+dy)*2.4*sin(uT*.35+u.x*4.),0.,1.);float ec=pow(clamp(sin(gr*90.+uT*(.6+gr*1.6))*.5+.5,0.,1.),22.)*step(.86,gr)*smoothstep(.45,.9,d);'+
    'd=mix(d,d*d*.8,uA.y);float vg=smoothstep(.25,.80,length((v-.5)*vec2(1.1,1.15)));float a=l*clamp(d*1.12+vg*.16,0.,1.);vec3 c=mix(vec3(.52,.76,.96),vec3(.96,.99,1.),clamp(d*.75+lu*.45,0.,1.))*a;c+=vec3(.75,.93,1.)*(bord*d*.7+ec*l*.9);'+
    'float fr=vg*.20*min(1.,uA.x*1.6)*(1.-uA.y);c+=vec3(.12,.34,.62)*fr*(1.-a);a+=fr*(1.-a);gl_FragColor=vec4(c,a);}',
  /* le tourbillon qui retourne l'image. uA.x : force, uA.y : tour déjà fait */
  tourbillon:'void main(){vec2 p=(v-.5)*uR/min(uR.x,uR.y);float d=length(p),a=atan(p.y,p.x);float s=a+uA.y*6.2832+3.2/(d+.28);float n=fb(vec2(cos(s),sin(s))*2.2+d*1.5-uT*.2),m=fb(vec2(cos(s*2.),sin(s*2.))*3.4+d*4.);float e=smoothstep(.12,.55,d)*(1.-smoothstep(.85,1.25,d)*.35);'+
    'float g=smoothstep(.42,.86,n*.7+m*.4)*e*uA.x;vec3 c=mix(vec3(.38,.10,.95),vec3(1.,.42,.95),m)*g;gl_FragColor=vec4(c*1.05,g*.42);}'};
/* les petites formes : un seul programme. K : 0 aplat, 1 pastille douce, 2 feuille, 3 ombre de feuille, 4 trait au bord doux, 5 éclat de verre, 6 anneau */
const VL='attribute vec2 aP,aU;attribute vec4 aC;attribute float aK;uniform vec2 uR;varying vec2 u;varying vec4 c;varying float k;void main(){u=aU;c=aC;k=aK;gl_Position=vec4(aP.x/uR.x*2.-1.,1.-aP.y/uR.y*2.,0.,1.);}',
  FL='precision mediump float;varying vec2 u;varying vec4 c;varying float k;uniform sampler2D uS;void main(){'+
  'if(k<.5){gl_FragColor=c;return;}'+
  'if(k<1.5){float d=dot(u,u);float g=exp(-d*4.5)-.0111;gl_FragColor=c*max(0.,g);return;}'+
  'if(k<2.5){vec4 t=texture2D(uS,u);gl_FragColor=vec4(t.rgb*c.rgb*c.a,t.a*c.a);return;}'+
  'if(k<3.5){float a=texture2D(uS,u,3.).a;gl_FragColor=vec4(0.,0.,0.,a*c.a);return;}'+
  'if(k<4.5){float g=1.-abs(u.y);g=smoothstep(0.,.75,g);gl_FragColor=c*g;return;}'+
  'if(k<5.5){float l=.5+.5*sin(u.x*2.1+u.y*1.3);float s=pow(l,9.);gl_FragColor=vec4(mix(c.rgb*.55,c.rgb*1.25,l)*c.a+vec3(.75,.88,1.)*s*.55*c.a,c.a);return;}'+
  'float d=length(u);float g=smoothstep(.70,.90,d)*(1.-smoothstep(.90,1.,d));gl_FragColor=c*g;}';
let S=null;                                                       // la scène : l'élément, la carte graphique, les programmes
const PF=13,MAXI=60000;                                           // nombres par sommet, sommets au plus
function scene(){if(S)return S;style();const el=document.createElement('div'),cv=document.createElement('canvas');el.id='baguette';el.setAttribute('aria-hidden','true');el.innerHTML='<div class="bg-flou"></div>';el.append(cv);document.body.append(el);
  const g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,powerPreference:'high-performance'});
  S={el,cv,g,flou:el.firstChild,W:0,H:0,k:1,progs:{},tex:{},buf:new Float32Array(MAXI*9),n:0,lent:0,ims:0};
  if(g){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();S.perdu=1});cv.addEventListener('webglcontextrestored',()=>{S.perdu=0;S.progs={};S.tex={};amorce()});amorce()}
  addEventListener('resize',taille);taille();return S}
function amorce(){const g=S.g;S.quad=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,S.quad);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);S.vb=g.createBuffer();S.lot=programme(VL,FL,['aP','aU','aC','aK']);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)}
function programme(vs,fs,at){const g=S.g,p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())console.warn('baguette',g.getShaderInfoLog(o));g.attachShader(p,o)}
  at.forEach((a,i)=>g.bindAttribLocation(p,i,a));g.linkProgram(p);const u={};for(const n of['uR','uA','uB','uT','uG','uS','uS2'])u[n]=g.getUniformLocation(p,n);return{p,u}}
function image(nom,mip){if(S.tex[nom])return S.tex[nom];const g=S.g,t=g.createTexture(),o=S.tex[nom]={t,la:false};g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
  const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{if(S.perdu)return;g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,mip?1:0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0);
    if(mip){g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)}else g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);o.la=true};i.src=RACINE+'baguette/img/'+nom;return o}
function taille(){if(!S)return;const W=innerWidth,H=innerHeight,k=Math.min(devicePixelRatio||1,1920/Math.max(1,W))*S.k;S.W=W;S.H=H;S.cv.width=Math.max(2,Math.round(W*k));S.cv.height=Math.max(2,Math.round(H*k));S.el.style.setProperty('--u',(Math.min(W,H*1.7)/100).toFixed(2)+'px')}
function plein(nom,A,B,t,gr,texs){const g=S.g;vide();const P=S.progs[nom]||(S.progs[nom]=programme(VS,TETE+PLEINS[nom],['a']));g.useProgram(P.p);g.bindBuffer(g.ARRAY_BUFFER,S.quad);g.enableVertexAttribArray(0);for(let i=1;i<4;i++)g.disableVertexAttribArray(i);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  g.uniform2f(P.u.uR,S.W,S.H);g.uniform4f(P.u.uA,...A);g.uniform4f(P.u.uB,...B);g.uniform1f(P.u.uT,t);g.uniform1f(P.u.uG,gr);if(texs)texs.forEach((o,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,o.t);g.uniform1i(i?P.u.uS2:P.u.uS,i)});g.drawArrays(g.TRIANGLES,0,3)}
/* le lot de triangles : x, y, u, v, r, v, b, a (déjà multipliés par a), genre */
function s3(x,y,u,v,c,k){const b=S.buf,i=S.n*9;if(S.n>=MAXI-6)return;b[i]=x;b[i+1]=y;b[i+2]=u;b[i+3]=v;b[i+4]=c[0];b[i+5]=c[1];b[i+6]=c[2];b[i+7]=c[3];b[i+8]=k;S.n++}
function vide(){if(!S.n)return;const g=S.g,L=S.lot;g.useProgram(L.p);g.bindBuffer(g.ARRAY_BUFFER,S.vb);g.bufferData(g.ARRAY_BUFFER,S.buf.subarray(0,S.n*9),g.DYNAMIC_DRAW);const o=36;[[0,2,0],[1,2,8],[2,4,16],[3,1,32]].forEach(([i,n,d])=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,o,d)});
  g.uniform2f(L.u.uR,S.W,S.H);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,image('lierre.webp',true).t);g.uniform1i(L.u.uS,0);g.drawArrays(g.TRIANGLES,0,S.n);S.n=0}
/* add : 1, la forme ajoute sa lumière sans rien cacher ; 0, elle recouvre */
const teinte=(c,a,add)=>[c[0]*a,c[1]*a,c[2]*a,add?0:a];
function carre(x,y,r,c,k,rot=0,ry=r,uv){const co=Math.cos(rot),si=Math.sin(rot),P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*r*co-b*ry*si,y+a*r*si+b*ry*co]),U=uv||[[-1,-1],[1,-1],[1,1],[-1,1]];for(const i of[0,1,2,0,2,3])s3(P[i][0],P[i][1],U[i][0],U[i][1],c,k)}
function trait(x,y,X,Y,w,c,w2=w,c2=c){const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;s3(x+nx*w,y+ny*w,0,1,c,4);s3(x-nx*w,y-ny*w,0,-1,c,4);s3(X+nx*w2,Y+ny*w2,0,1,c2,4);s3(X+nx*w2,Y+ny*w2,0,1,c2,4);s3(x-nx*w,y-ny*w,0,-1,c,4);s3(X-nx*w2,Y-ny*w2,0,-1,c2,4)}
const poly=(P,c,k=0,U)=>{for(let i=1;i<P.length-1;i++)for(const j of[0,i,i+1])s3(P[j][0],P[j][1],U?U[j][0]:0,U?U[j][1]:0,c,k)};

/* ================= les sorts ================= */
/* chacun : fabrique(graine, W, H, m, cadre) → {dessine(t, dt)} ; m : le petit côté de l'image, u : un millième de m */
const FX={
casse(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,ix=W*(.32+.36*R()),iy=H*(.36+.28*R()),D=Math.hypot(W,H),NR=o.gr?17:14,rr=[0,.05,.115,.205,.33,.52,.80,1.5].map(v=>v*m),V=[];
  let a=R()*TAU;const an=[];for(let i=0;i<NR;i++)an.push(a+(i+(R()-.5)*.62)/NR*TAU);
  for(let i=0;i<NR;i++)V.push(rr.map((r,j)=>{const b=an[i]+(j>1?(R()-.5)*.13:0),q=r*(j?.84+.32*R():0);return[ix+Math.cos(b)*(j===7?D*1.2:q),iy+Math.sin(b)*(j===7?D*1.2:q)]}));
  /* les morceaux : entre deux rayons et deux cercles, coupés en deux ou en trois quand ils sont grands */
  const C=[],E=[];for(let i=0;i<NR;i++){const n=(i+1)%NR;for(let j=0;j<7;j++){const A=V[i][j],B=V[i][j+1],Q=V[n][j+1],Z=V[n][j];
      const pousse=P=>{const x=P.reduce((s,p)=>s+p[0],0)/P.length,y=P.reduce((s,p)=>s+p[1],0)/P.length;C.push({P,x,y,d:Math.hypot(x-ix,y-iy),j,f:R(),f2:R(),f3:R()})};
      if(j===0)pousse([A,B,Q]);else if(R()<.45||j>5)pousse([A,B,Q,Z]);else{const t=.3+.4*R(),M=[mel(B[0],Q[0],t),mel(B[1],Q[1],t)];if(R()<.5){pousse([A,B,M]);pousse([A,M,Q,Z]);E.push([A,M,j])}else{pousse([A,B,M,Z]);pousse([Z,M,Q]);E.push([Z,M,j])}}
      E.push([A,B,j]);if(j>0&&j<7&&(j<5||R()<.62))E.push([V[i][j],V[n][j],j])}}
  /* des fêlures plus fines, qui se perdent */
  for(let k=0;k<(o.gr?46:32);k++){const i=R()*NR|0,j=2+(R()*4|0),A=V[i][j],b=an[i]+(R()-.5)*2.4,l=m*(.04+.13*R());E.push([A,[A[0]+Math.cos(b)*l,A[1]+Math.sin(b)*l],j,.5])}
  const F=E.map(([A,B,j,f=1])=>{const n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/(m*.09))),L=[A],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1;for(let i=1;i<n;i++){const q=(R()-.5)*u*(f<1?9:4);L.push([A[0]+dx*i/n-dy/l*q,A[1]+dy*i/n+dx/l*q])}L.push(B);return{L,f:f*(j<8&&f===1?.38+.95*R()*R()+(R()<.16?.5:0):.6),v:.45+.55*R(),j,D:L.map(p=>Math.hypot(p[0]-ix,p[1]-iy))}});
  /* qui tombe, et quand */
  const vit=D*4.2;for(const c of C){c.tombe=c.j<=2||(c.j===3&&c.f<(o.gr?.8:.55))||(c.j===4&&c.f<(o.gr?.4:.22));if(!c.tombe)continue;c.t=c.j<=2?.03+c.d/vit*1.4:c.j===3?.12+c.f2*1.5:.6+c.f2*2.6;const b=Math.atan2(c.y-iy,c.x-ix),ex=c.j<=2?1:.18;
    c.vx=Math.cos(b)*m*(.5+1.1*c.f3)*ex+(c.f-.5)*m*.1;c.vy=Math.sin(b)*m*(.45+.8*c.f3)*ex-m*(c.j<=2?.35:.02);c.vz=c.j<=2?1.1+1.6*c.f2:.10+.2*c.f2;c.wx=(R()-.5)*(c.j<=2?13:5);c.wy=(R()-.5)*(c.j<=2?13:5);c.wz=(R()-.5)*(c.j<=2?9:3);c.tm=c.j<=2?1.5:1.35;c.r=6.05+R()*.75}
  const Pi=Array.from({length:o.gr?210:150},()=>{const b=R()*TAU,d=m*(.012+.085*R()*R()+.02*R()),a=R()*TAU,q=u*(4+11*R());return{x:ix+Math.cos(b)*d,y:iy+Math.sin(b)*d,P:[0,1,2].map(i=>[Math.cos(a+i*2.1+R()*.7)*q,Math.sin(a+i*2.1+R()*.7)*q]),l:R(),d}});const P=[];for(let k=0;k<(o.gr?230:170);k++){const b=R()*TAU,v=R()**.6,sp=k%3===0;P.push({b,v:m*(.35+1.9*v),sp,r:u*(sp?2.4:1.2+3.2*R()),d:.5+1.3*R(),q:R()})}
  const fum=Array.from({length:9},()=>({b:R()*TAU,v:m*(.06+.16*R()),r:m*(.10+.12*R()),q:R()})),Or=Array.from({length:120},()=>({q:R(),i:R()*F.length|0,s:R(),t:R()}));
  return{secoue:1,dessine(t){const rep=pas(5.95,7.7,t),front=vit*t,encre=sort_(t/2.6)*(.62+.10*Math.sin(t*.7))*(1-pas(6,7.5,t)),col=pas(.15,1.7,t)*(1-pas(6.1,7.2,t));
      if(encre>.001||col>.001)plein('lcd',[ix,iy,encre*(o.gr?1.25:1),col],[0,0,0,0],t,(g%97)/9.7);
      /* le trou, puis les facettes de ce qui tient encore */
      for(const c of C){const k=c.tombe&&t>c.t&&t<c.r+.92;if(k)poly(c.P,teinte([.012,.013,.022],.975));else if(c.d<front&&rep<1){const f=(1-pas(6.3,7.6,t))*borne((front-c.d)/(m*.2),0,1);poly(c.P,c.f<.5?teinte([1,1,1],.115*c.f2*c.f2*f):teinte([0,.01,.03],.26*c.f2*f))}}
      /* les fêlures : un sillon sombre, une arête claire, puis l'or qui les referme en venant des bords */
      const gf=pas(5.8,7.25,t),fin=1-pas(8.3,9.7,t);if(fin>0)for(const f of F){const n=f.L.length;for(let i=0;i<n-1;i++){const d0=f.D[i],d1=f.D[i+1];if(Math.min(d0,d1)>front)continue;let A=f.L[i],B=f.L[i+1];const k=borne((front-Math.min(d0,d1))/(Math.abs(d1-d0)+1),0,1);if(k<1)B=d1>d0?[mel(A[0],B[0],k),mel(A[1],B[1],k)]:B;
          const pr=1-borne(d0/(D*.62),0,1),or=doux((gf*1.5-pr*.0-(1-borne(d0/(m*1.05),0,1)))/.35),w=u*(1.1+2.5*pr)*f.f;if(or<1){const q=1-or;trait(A[0],A[1],B[0],B[1],w*2.6,teinte([0,0,.015],.62*q));const br=.5+.5*Math.sin(i*2.1+f.v*40);trait(A[0]-u*.8,A[1]-u*.8,B[0]-u*.8,B[1]-u*.8,w*(.55+.5*br),teinte([.92,.97,1],(.30+.62*br)*f.v*q));trait(A[0]+w*1.3,A[1]+w*1.5,B[0]+w*1.3,B[1]+w*1.5,w*.45,teinte([.6,.8,1],.30*(1-br*.6)*q))}
          if(or>0){const q=or*fin;const de=[.10,.16,.26,.5,.8,1,1,1][f.j]||1;trait(A[0],A[1],B[0],B[1],w*5+u*7,teinte([1,.50,.10],.30*q*de,1));trait(A[0],A[1],B[0],B[1],w*.9+u*1.4,teinte([.86,.58,.17],.97*q));trait(A[0]-u*.7,A[1]-u*.7,B[0]-u*.7,B[1]-u*.7,w*.35+u*.6,teinte([1,.90,.60],.92*q))}}}
      const pil=pas(.02,.1,t)*(1-pas(6.4,7.3,t));if(pil>0)for(const p of Pi)poly(p.P.map(q=>[p.x+q[0],p.y+q[1]]),teinte(p.l<.35?[.05,.06,.09]:[.70+.3*p.l,.82+.18*p.l,1],pil*(p.l<.35?.8:.16+.62*p.l*p.l)));
      if(t>6)for(const p of Or){const k=(t-6-p.t*1.9)/1.1;if(k<=0||k>=1)continue;const f=F[p.i],j=p.s*(f.L.length-1)|0,A=f.L[j],B=f.L[j+1],s=p.s*(f.L.length-1)-j;carre(mel(A[0],B[0],s)+Math.sin(p.q*40+t*2)*u*12*k,mel(A[1],B[1],s)-u*70*k,u*(6+9*p.q),teinte([1,.82,.42],Math.sin(k*PI)*.95,1),1)}
      for(const p of fum){const k=t/2.6;if(k<1)carre(ix+Math.cos(p.b)*p.v*sort_(k)*2,iy+Math.sin(p.b)*p.v*sort_(k)*2-m*.12*k,p.r*(1+1.6*sort_(k)),teinte([.13,.12,.13],.34*Math.sin(Math.min(1,k*3)*PI/2)*(1-k)),1)}
      /* la lueur de l'impact : une seule, sur un tiers de l'image au plus */
      if(t<1){const f=pas(0,.05,t)*(1-pas(.07,.95,t));carre(ix,iy,m*(.34+.32*sort_(t/.6)),teinte([1,.30+.42*f,.05+.33*f*f],1.15*f,1),1);carre(ix,iy,m*(.10+.08*f),teinte([1,.40+.55*f,.10+.75*f*f],1.5*f*f,1),1)}
      /* les éclats : ils partent vers nous en tournant, puis reviennent à leur place par le même chemin */
      for(const c of C){if(!c.tombe||t<c.t||t>c.r+.92)continue;let q=t-c.t;if(t>c.r)q=c.tm*(1-sort_((t-c.r)/.92));else if(q>c.tm)continue;const z=c.vz*q,pe=1/Math.max(.16,1-z*.42),cx=c.x+c.vx*q,cy=c.y+c.vy*q+m*1.75*q*q,X=ix+(cx-ix)*pe,Y=iy+(cy-iy)*pe,ax=c.wx*q,ay=c.wy*q,az=c.wz*q,ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay),cc=Math.cos(az),sc=Math.sin(az);
        const Q=c.P.map(p=>{let x=p[0]-c.x,y=p[1]-c.y,zz=0;[x,y]=[x*cc-y*sc,x*sc+y*cc];[y,zz]=[y*ca,y*sa];[x,zz]=[x*cb+zz*sb,-x*sb+zz*cb];const e=pe/(1-borne(zz/(m*1.6),-.5,.5));return[X+x*e,Y+y*e]}),al=1-borne((pe-3)/2.6,0,1);if(al<=0)continue;
        const li=.5+.5*Math.sin(ax*1.3+c.f*6)*Math.cos(ay*1.1),U=Q.map(p=>[(p[0]-X)/(m*.10)+ax,(p[1]-Y)/(m*.10)+ay]),b=mel(.10,.46,li*li);poly(Q,[b*.72,b*.88,b*1.08,.80*al],5,U);
        for(let i=0;i<Q.length;i++){const A=Q[i],B=Q[(i+1)%Q.length];trait(A[0],A[1],B[0],B[1],u*1.9*Math.min(2.2,pe),teinte([.80,.95,1],(.45+.5*li)*al))}}
      for(const p of P){const k=t/p.d;if(k>=1)continue;const s=p.v*(1-Math.exp(-t*2.6))/2.6*2,x=ix+Math.cos(p.b)*s,y=iy+Math.sin(p.b)*s+m*.62*t*t*(p.sp?1:.8);if(p.sp){const x2=ix+Math.cos(p.b)*s*.93,y2=iy+Math.sin(p.b)*s*.93+m*.62*t*t*.86;trait(x2,y2,x,y,p.r*.4,teinte([1,.45,.10],0,1),p.r*1.5,teinte([1,.80,.42],(1-k)*1.3,1))}
        else carre(x,y,p.r*(1.4+Math.sin(t*22+p.q*40)),teinte([.86,.96,1],(1-k)*.95),1)}
      return t<this.fin},fin:10,moments:{0:'boum',6:'repare'}}},
nuit(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,cx=W/2,cy=H*.56,A=Array.from({length:190},()=>({a:R()*TAU,r:.35+.75*R(),d:R()*.75,q:R(),h:R()})),L=Array.from({length:o.gr?46:30},()=>({x:R()*W,y:H*(.22+.74*R()),a:R()*TAU,v:.3+R()*.7,q:R(),p:R()*TAU})),
    et=Array.from({length:150},()=>({x:R()*W,y:R()*H,q:R(),s:R()}));
  return{dessine(t){const k=pas(0,1.5,t),jour=doux((t-5.9)/2.3);plein('nuit',[k*1.0,jour,0,0],[cx,cy,0,0],t,(g%89)/8.9);
      /* la lumière est aspirée par le milieu */
      for(const p of A){const q=(t-p.d)/1.15;if(q<=0||q>=1)continue;const e=1-entre_(q)*.98,a=p.a+q*q*3.2,r=p.r*Math.hypot(W,H)*.55*e,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,a2=a-.10*q-.02,r2=r*1.06;trait(cx+Math.cos(a2)*r2,cy+Math.sin(a2)*r2,x,y,u*.5,teinte([1,.8,.5],0,1),u*(1.6+3.2*p.q),teinte(p.h<.6?[1,.86,.58]:[.72,.84,1],Math.sin(q*PI)*.95,1))}
      const n=pas(1.3,2.6,t)*(1-pas(5.9,7.3,t));if(n>0){for(const p of et)carre(p.x,p.y,u*(1.6+2.8*p.s*p.s),teinte([.8,.87,1],n*(.22+.5*p.q)*(.65+.35*Math.sin(t*(.6+p.s)+p.q*30)),1),1);
        for(const p of L){const x=p.x+Math.sin(t*.5*p.v+p.p)*m*.09+Math.sin(t*1.3*p.v+p.q*9)*m*.02,y=p.y+Math.cos(t*.42*p.v+p.p*1.7)*m*.06,b=n*borne(.35+.75*Math.sin(t*(1.0+p.q*.7)+p.p*3),0,1);const e=.7+1.1*p.q;carre(x,y,u*62*e,teinte([.62,.86,.20],b*.34,1),1);carre(x,y,u*11*e,teinte([.96,1,.62],b*1.2,1),1)}}
      /* une flamme renaît, et rouvre l'image */
      if(t>4.9){const f=pas(4.9,5.8,t)*(1-pas(7,8.3,t)),v=1+.06*Math.sin(t*7.3)+.04*Math.sin(t*12.1);carre(cx,cy,m*.52*f*v,teinte([1,.50,.15],.52*f,1),1);const la=Math.sin(t*4.1)*.05;carre(cx+la*m*.1,cy-m*.03,m*.046*v*Math.min(1,f*1.2),teinte([1,.62,.20],1.3*f,1),1,la,m*.125*f*v);carre(cx+la*m*.05,cy-m*.012,m*.026*v,teinte([1,.93,.68],1.6*f,1),1,la,m*.072*f*v);carre(cx,cy+m*.045,m*.024,teinte([.35,.5,1],.7*f,1),1,0,m*.026)}
      return t<this.fin},fin:8.6,moments:{0:'souffle',5:'flamme'}}},
lumiere(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,P=Array.from({length:o.gr?320:210},()=>({x:R()*W,q:R(),v:.16+.5*R(),d:R()*2.4,s:R(),p:R()*TAU}));
  return{dessine(t){const f=pas(0,.7,t)*(1-pas(3,6.2,t));plein('jour',[f*(o.gr?1.05:.85),0,0,0],[0,0,0,0],t,(g%83)/8.3);
      const r=t/1.5;if(r<1)carre(W/2,H*1.02,Math.hypot(W,H)*1.15*sort_(r),teinte([1,.80,.38],.62*(1-r),1),6);
      for(const p of P){const k=(t-p.d)/3.4;if(k<=0||k>=1)continue;const y=H*(1.04-k*p.v*2.1),x=p.x+Math.sin(t*.9+p.p)*m*.035,b=Math.sin(k*PI)*(.55+.45*Math.sin(t*(3+p.q*2)+p.p*5));carre(x,y,u*(7+17*p.s*p.s),teinte([1,.72,.26],b*.42,1),1);carre(x,y,u*(2+3.6*p.s),teinte([1,.95,.76],b*1.1,1),1)}
      return t<this.fin},fin:6.5,moments:{0:'harpe'}}},
lierre(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,T=[],F=[],pa=u*21,maxF=S.k<.8?260:o.gr?620:460;
  /* les tiges : elles partent des bords, longent le cadre, s'aventurent un peu, et se ramifient */
  const tige=(x,y,a,n,w,t0,gen)=>{const L=[[x,y,t0]];let cote=R()<.5?1:-1,cap=a;for(let i=0;i<n;i++){const dx=Math.min(x,W-x),dy=Math.min(y,H-y),d=Math.min(dx,dy),lim=m*(.17+.10*(o.gr?1:0));
        if(d>lim){const v=dx<dy?(x<W/2?PI:0):(y<H/2?-PI/2:PI/2);let q=v-a;q=Math.atan2(Math.sin(q),Math.cos(q));a+=q*.10}else if(d<m*.02){const v=Math.atan2(H/2-y,W/2-x);let q=v-a;q=Math.atan2(Math.sin(q),Math.cos(q));a+=q*.22}else{let q=cap-a;q=Math.atan2(Math.sin(q),Math.cos(q));a+=q*.05}
        a+=(R()-.5)*.62;x+=Math.cos(a)*pa;y+=Math.sin(a)*pa;const t=t0+(i+1)/n*(gen?1.5:3.1);L.push([x,y,t]);cote=-cote;
        if(F.length<maxF&&R()<.92)F.push({x,y,a:a+cote*(1.0+.55*R()),s:u*(gen?27:33)*(.62+.85*R())*(1-.45*i/n),t:t+.12+R()*.25,k:R()<.16||i>n*.82?3:R()*3|0,q:R(),p:R()*TAU,l:.78+.34*R()});
        if(gen<2&&i>4&&i<n-6&&R()<(gen?.05:.11))tige(x,y,a+(R()<.5?1:-1)*(.6+.6*R()),8+(R()*12|0),w*.62,t,gen+1)}T.push({L,w})};
  const nb=o.gr?16:12;for(let i=0;i<nb;i++){const q=(i+.5*R())/nb*(2*W+2*H);let x,y,a;if(q<W){x=q;y=H+u*20;a=-PI/2+(R()<.5?-1:1)*1.15}else if(q<W+H){x=W+u*20;y=q-W;a=PI+(R()<.6?1:-1)*1.15}else if(q<2*W+H){x=q-W-H;y=-u*20;a=PI/2+(R()<.5?-1:1)*1.2}else{x=-u*20;y=q-2*W-H;a=(R()<.6?-1:1)*1.15}tige(x,y,a,30+(R()*26|0),u*6.4,R()*.55,0)}
  F.sort((a,b)=>a.t-b.t);const Po=Array.from({length:90},()=>({x:R()*W,y:R()*H,q:R(),p:R()*TAU})),UV=[0,1,2,3].map(k=>{const x=k%2*.5,y=(k>>1)*.5,e=.004;return[[x+e,y+e],[x+.5-e,y+e],[x+.5-e,y+.5-e],[x+e,y+.5-e]]});
  return{dessine(t){const fin=9.2,b=pas(.1,1.6,t)*(1-pas(9.4,11.4,t));plein('brume',[b*(o.gr?1.05:.8),0,0,0],[.10,.42,.14,.72],t,1);
      const rec=t>fin?doux((t-fin)/2):0,av=q=>borne((t*(1-rec)-q)/.3+(rec?-rec*2:0),0,1);
      for(const i of T)for(let j=0;j<i.L.length-1;j++){const A=i.L[j],B=i.L[j+1],k=av(A[2]);if(k<=0)break;const e=1-j/i.L.length,w=i.w*(.28+.72*e),X=mel(A[0],B[0],k),Y=mel(A[1],B[1],k),w2=i.w*(.28+.72*(1-(j+1)/i.L.length));trait(A[0]+u*5,A[1]+u*8,X+u*5,Y+u*8,w*1.5,teinte([0,0,0],.32),w2*1.5);trait(A[0],A[1],X,Y,w,teinte([.17,.14,.07],1),w2);trait(A[0]-w*.25,A[1]-w*.3,X-w*.25,Y-w*.3,w*.42,teinte([.42,.40,.20],.8),w2*.42)}
      const N=[];for(const f of F){const k=(t-f.t)/.75;if(k<=0)continue;const e=k<1?1-Math.pow(1-k,3)*Math.cos(k*5.2):1;let x=f.x,y=f.y,a=f.a+Math.sin(t*1.25+f.p)*.07,sx=1,al=1;
        if(t>fin+f.q*1.3){const q=t-fin-f.q*1.3;y+=m*.42*q*q+m*.05*q;x+=Math.sin(q*3.2+f.p)*m*.05*Math.min(1,q*2);a+=q*(f.q-.5)*5;sx=Math.cos(q*(3+3*f.q));al=1-pas(1.0,1.7,q);if(al<=0)continue}N.push([x,y,a,f.s*e,sx,al,f])}
      for(const[x,y,a,s,sx,al,f]of N){const co=Math.cos(a),si=Math.sin(a);carre(x+co*s*.62+s*.16,y+si*s*.62+s*.26,s*1.18*Math.abs(sx),[0,0,0,.46*al],3,a+PI/2,s*1.18,UV[f.k])}
      for(const[x,y,a,s,sx,al,f]of N){const co=Math.cos(a),si=Math.sin(a),l=f.l*(sx<0?.72:1);carre(x+co*s*.62,y+si*s*.62,s*1.12*sx,[l,l*1.02,l*.95,al],2,a+PI/2,s*1.12,UV[f.k])}
      for(const p of Po){const q=pas(1,3,t)*(1-pas(9.4,11,t))*borne(.3+.7*Math.sin(t*(.8+p.q)+p.p),0,1);if(q>0)carre(p.x+Math.sin(t*.4+p.p)*m*.05,p.y-t*m*.012+Math.cos(t*.5+p.p)*m*.03,u*(4+8*p.q),teinte([.78,1,.45],q*.7,1),1)}
      return t<this.fin},fin:12,moments:{0:'pousse',9.2:'feuilles'}}},
envers(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,P=Array.from({length:130},()=>({a:R()*TAU,r:.22+.85*R(),q:R(),d:R()})),sens=g&1?1:-1;
  return{sens,tourne:[0,1.7,7.6,9.4],dessine(t){const f=Math.sin(PI*borne(t/2,0,1))**.7+Math.sin(PI*borne((t-7.4)/2.2,0,1))**.7,tr=(doux(t/1.7)+doux((t-7.6)/1.8))*.5*sens;if(f>.002)plein('tourbillon',[f*.95,tr*2,0,0],[0,0,0,0],t,(g%79)/7.9);
      const c=pas(.2,1.2,t)*(1-pas(8.4,9.8,t));for(const p of P){const v=(f*2.2+.16)*sens,a=p.a+t*.16*sens*(1+p.q)+tr*TAU*(.6+p.q),r=p.r*Math.hypot(W,H)*.5*(1-.10*f),x=W/2+Math.cos(a)*r,y=H/2+Math.sin(a)*r,b=c*(.25+.6*f)*(.5+.5*Math.sin(t*(1.2+p.q)+p.d*30)),l=.02+.10*f*Math.abs(v);trait(W/2+Math.cos(a-l*sens)*r,H/2+Math.sin(a-l*sens)*r,x,y,u*.5,teinte([.7,.3,1],0,1),u*(2+4*p.q),teinte(p.d<.6?[.82,.55,1]:[1,.62,.92],b,1))}
      return t<this.fin},fin:10,moments:{0:'glisse',7.6:'glisse2'}}},
givre(g,W,H,o){const R=hasard(g),m=Math.min(W,H),u=m/1000,fx=R()<.5?-1:1,fy=R()<.5?-1:1,r=W/H/(16/9),z=o.gr?.86:.97,B=[(r>1?1:r)*z*fx,(r>1?1/r:1)*z*fy],N=Array.from({length:150},()=>({x:R(),y:R(),q:R(),p:R()*TAU,v:.05+.12*R()}));
  const d=image('givre.webp'),tp=image('givre-temps.png');
  return{flou:1,dessine(t){const av=sort_(t/5.2)*(o.gr?1.12:.96)+t*.004,fo=pas(8.6,11.2,t);plein('givre',[av*(1-fo*1.08),fo,0,0],[...B,0,0],t,1,[d,tp]);this.voile=pas(.6,3.4,t)*(1-pas(8.8,10.8,t));
      const n=pas(.3,2,t)*(1-pas(8.8,11,t));for(const p of N){const x=((p.x+t*.018+Math.sin(t*.7+p.p)*.012)%1)*W,y=((p.y+t*p.v)%1)*H*1.06-H*.03;carre(x,y,u*(3+11*p.q*p.q),teinte([.92,.98,1],n*(.35+.5*p.q)),1)}
      return t<this.fin},fin:11.5,moments:{0:'gele',8.6:'fond'}}}};

/* ================= les sons, fabriqués ici ================= */
const bruits=new WeakMap();function souffleur(a){let o=bruits.get(a);if(o)return o;const n=a.sampleRate*3,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const L=a.sampleRate*2.6|0,r=a.createBuffer(2,L,a.sampleRate);for(let c=0;c<2;c++){const q=r.getChannelData(c);let y=0;for(let i=0;i<L;i++){const t=i/L;y+=(Math.random()*2-1-y)*(.85-.65*t);q[i]=y*Math.pow(1-t,2.6)*(i<400?i/400:1)}}o={b,r};bruits.set(a,o);return o}
function table(a){const e=souffleur(a),G=a.createGain(),c=a.createDynamicsCompressor(),v=a.createConvolver(),w=a.createGain(),s=a.createGain();v.buffer=e.r;G.gain.value=.85;w.gain.value=.42;s.gain.value=1;c.threshold.value=-14;c.ratio.value=6;s.connect(G);s.connect(v);v.connect(w);w.connect(G);G.connect(c);c.connect(a.destination);return{a,G,s,ferme(d=.4){try{G.gain.setTargetAtTime(0,a.currentTime,d/3);setTimeout(()=>{try{c.disconnect()}catch(e){}},d*1000+900)}catch(e){}}}}
const no=(T,t,f,d,v,o={})=>{const a=T.a,q=a.createOscillator(),g=a.createGain();q.type=o.type||'sine';q.frequency.setValueAtTime(f,t);if(o.vers)q.frequency.exponentialRampToValueAtTime(o.vers,t+(o.glisse||d));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.att||.004));if(o.tenue)g.gain.setValueAtTime(v,t+o.tenue);g.gain.exponentialRampToValueAtTime(.0001,t+d);q.connect(g);g.connect(o.sec?T.G:T.s);q.start(t);q.stop(t+d+.05);return q};
const br=(T,t,d,v,o={})=>{const a=T.a,q=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();q.buffer=souffleur(a).b;q.loop=true;f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.vers)f.frequency.exponentialRampToValueAtTime(o.vers,t+(o.glisse||d));f.Q.value=o.q||.8;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.att||.005));if(o.tenue)g.gain.setValueAtTime(v,t+o.tenue);g.gain.exponentialRampToValueAtTime(.0001,t+d);q.connect(f);f.connect(g);g.connect(o.sec?T.G:T.s);q.start(t,Math.random()*2);q.stop(t+d+.05)};
const cloche=(T,t,f,v=.12,d=1.6)=>{no(T,t,f,d,v);no(T,t,f*2.76,d*.5,v*.35);no(T,t,f*5.4,d*.25,v*.18)},nappe=(T,t,L,d,v)=>{for(const f of L)for(const q of[.997,1.003])no(T,t,f*q,d,v,{type:'triangle',att:d*.3,tenue:d*.5})};
const tesson=(T,t,v)=>{const f=1900+Math.random()*5200;no(T,t,f,.05+Math.random()*.3,v,{att:.001});no(T,t,f*1.47,.04+Math.random()*.16,v*.6,{att:.001});no(T,t,f*2.09,.03+Math.random()*.09,v*.4,{att:.001})};
const SONS={
  boum(T,t){no(T,t,150,.9,.95,{vers:34,glisse:.35,sec:1});br(T,t,.5,.9,{type:'lowpass',f:1400,vers:120,sec:1});br(T,t,.16,.75,{type:'highpass',f:2600,att:.001});br(T,t+.02,.9,.32,{type:'highpass',f:5200});for(let i=0;i<80;i++)tesson(T,t+.02+(-Math.log(1-Math.random()*.97))*.36,.085*Math.random()+.02);for(let i=0;i<22;i++)tesson(T,t+1.1+Math.random()*2.6,.035*Math.random()+.012);br(T,t+.3,3.2,.03,{f:60,q:6,att:.4})},
  repare(T,t){for(let i=0;i<34;i++)tesson(T,t+1.35*Math.sqrt(Math.random()),.03);[523.25,587.33,659.25,783.99,880,1046.5,1174.7,1318.5,1568,2093].forEach((f,i)=>cloche(T,t+.15+i*.13,f,.07,1.9));nappe(T,t+.4,[261.63,329.63,392,523.25],3.4,.035);cloche(T,t+1.75,2637,.09,2.6)},
  souffle(T,t){br(T,t,1.55,.5,{f:2600,vers:110,q:1.2,att:.5,tenue:1.0});no(T,t,420,1.6,.14,{vers:48,att:.4});no(T,t+1.45,52,1.4,.4,{vers:36});
    for(let k=0;k<3;k++)for(let i=0;i<7;i++)no(T,t+2.3+k*1.15+i*.045,4350+k*60,.03,.022,{att:.008});for(const[d,l]of[[2.7,.32],[3.12,.75]])no(T,t+d,392,l,.13,{vers:352,att:.07,tenue:l*.5})},
  flamme(T,t){br(T,t,.32,.30,{type:'highpass',f:2200,att:.02});br(T,t+.2,2.6,.07,{f:420,q:.6,att:.3,tenue:1.4});nappe(T,t+.7,[196,293.66,392,493.88],3.2,.035);cloche(T,t+.95,783.99,.07,2.2);cloche(T,t+1.25,987.77,.06,2.2)},
  harpe(T,t){[261.63,329.63,392,493.88,523.25,659.25,783.99,987.77,1046.5,1318.5,1568,1975.5,2093,2637].forEach((f,i)=>{no(T,t+i*.062,f,1.7,.105,{type:'triangle'});no(T,t+i*.062,f*2,.7,.035)});nappe(T,t+.5,[261.63,392,523.25,659.25,987.77],4.2,.03);cloche(T,t+1,2637,.07,3);br(T,t,1.1,.10,{type:'highpass',f:1200,vers:7000,att:.6})},
  pousse(T,t){for(let i=0;i<90;i++){const d=t+3.6*Math.pow(Math.random(),.8);br(T,d,.05+Math.random()*.09,.05+Math.random()*.09,{f:1500+Math.random()*3800,q:1.6,att:.012})}for(let i=0;i<9;i++)no(T,t+.2+i*.33+Math.random()*.1,120+Math.random()*90,.13,.10,{type:'sawtooth',vers:90+Math.random()*150,att:.02});[293.66,349.23,440,523.25,587.33,698.46,880,1046.5].forEach((f,i)=>no(T,t+.15+i*.21,f,.8,.13,{att:.003}));nappe(T,t+1.6,[146.83,220,293.66,440],5,.03)},
  feuilles(T,t){for(let i=0;i<60;i++)br(T,t+Math.random()*1.9,.12,.035+Math.random()*.05,{f:2400+Math.random()*2600,q:1.1,att:.04});[1046.5,880,698.46,587.33,440].forEach((f,i)=>no(T,t+i*.17,f,.7,.07))},
  glisse(T,t){no(T,t,190,1.7,.20,{vers:980,glisse:1.5,att:.12,tenue:1.2});no(T,t,192,1.7,.11,{type:'triangle',vers:1470,glisse:1.5,att:.12,tenue:1.2});br(T,t,1.75,.26,{f:300,vers:2600,q:.9,att:.6});no(T,t+1.68,98,.5,.42,{vers:52});cloche(T,t+1.7,622.25,.07,1.5)},
  glisse2(T,t){no(T,t,980,1.8,.20,{vers:190,glisse:1.6,att:.12,tenue:1.3});no(T,t,1470,1.8,.10,{type:'triangle',vers:192,glisse:1.6,att:.12,tenue:1.3});br(T,t,1.8,.24,{f:2600,vers:300,q:.9,att:.5});no(T,t+1.75,110,.5,.42,{vers:60});cloche(T,t+1.78,783.99,.08,1.8)},
  gele(T,t){for(let i=0;i<120;i++){const d=t+4.4*Math.pow(Math.random(),1.3);no(T,d,2600+Math.random()*6200,.018+Math.random()*.05,.05*Math.random()+.012,{att:.001});if(i%5===0)br(T,d,.03,.14,{type:'highpass',f:3200,att:.001})}br(T,t,5.4,.10,{f:520,vers:900,q:3.5,att:1.6,tenue:3});nappe(T,t+.3,[329.63,493.88,622.25,987.77],6,.022);[1318.5,1244.5,1975.5,2637].forEach((f,i)=>cloche(T,t+.4+i*.55,f,.05,2.8))},
  fond(T,t){for(let i=0;i<16;i++){const d=t+Math.random()*2.3,f=700+Math.random()*900;no(T,d,f,.11,.10,{vers:f*1.9,glisse:.06,att:.002})}nappe(T,t+.3,[261.63,329.63,392],2.6,.03)},
  etincelle(T,t){const f=[1046.5,1174.7,1318.5,1568,1760][Math.random()*5|0];cloche(T,t,f,.06,.9);cloche(T,t+.08,f*1.5,.045,.9);br(T,t,.35,.06,{type:'highpass',f:5000})},
  lecon(T,t){[392,493.88,587.33,783.99].forEach((f,i)=>cloche(T,t+i*.16,f,.08,2));nappe(T,t+.3,[196,293.66,392],3,.03)}};

/* ================= le style ================= */
function style(){if(document.getElementById('baguette-s'))return;const s=document.createElement('style');s.id='baguette-s';s.textContent=`@font-face{font-family:"Baguette Gotisch";font-weight:700;font-display:swap;src:url(${RACINE}chateaux/polices/grenze-gotisch-700.woff2) format("woff2")}
@font-face{font-family:"Baguette Bricolage";font-weight:200 800;font-stretch:75% 100%;font-display:swap;src:url(${RACINE}jukebox/polices/bricolage.woff2) format("woff2")}
#baguette{--u:10px;position:fixed;inset:0;z-index:15;pointer-events:none;overflow:hidden;visibility:hidden;font:600 calc(var(--u)*2.2)/1.2 "Baguette Bricolage",system-ui,sans-serif;font-stretch:88%;color:#fff;text-align:center;transition:opacity .45s}
#baguette.bg-la{visibility:visible}#baguette.bg-part{opacity:0}
#baguette canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#baguette .bg-flou{position:absolute;inset:0;opacity:0;-webkit-backdrop-filter:blur(7px) saturate(.75);backdrop-filter:blur(7px) saturate(.75);-webkit-mask:radial-gradient(ellipse 62% 62% at 50% 50%,#0000 38%,#000 92%);mask:radial-gradient(ellipse 62% 62% at 50% 50%,#0000 38%,#000 92%);display:none}
#baguette .bg-mot{position:absolute;left:0;right:0;top:0;padding:calc(var(--u)*2.6) calc(var(--u)*4) calc(var(--u)*7);background:radial-gradient(ellipse calc(var(--u)*46) calc(var(--u)*17) at 50% calc(var(--u)*7),#04020ad9 20%,#04020a99 52%,#04020a00);opacity:0;transform:translateY(calc(var(--u)*-2));transition:opacity .5s ease,transform .7s cubic-bezier(.2,.9,.25,1)}
#baguette .bg-mot.bg-bas{top:auto;bottom:0;transform:rotate(180deg)}
#baguette .bg-mot.bg-vu{opacity:1;transform:none}#baguette .bg-mot.bg-bas.bg-vu{transform:rotate(180deg)}
#baguette .bg-mot b{display:block;font:700 calc(var(--u)*8.4)/.95 "Baguette Gotisch","Baguette Bricolage",serif;letter-spacing:.01em;color:var(--c2);text-shadow:0 0 calc(var(--u)*2.6) var(--c1),0 0 calc(var(--u)*.7) var(--c1),0 calc(var(--u)*.25) calc(var(--u)*.5) #000c}
#baguette .bg-mot span{display:block;margin-top:calc(var(--u)*.7);font-size:calc(var(--u)*3);font-weight:700;text-shadow:0 calc(var(--u)*.15) calc(var(--u)*.8) #000}
#baguette .bg-mot i{display:inline-block;margin-top:calc(var(--u)*.6);padding:.18em .8em .24em;border-radius:99px;font-style:normal;font-size:calc(var(--u)*2);font-weight:800;color:#160b22;background:var(--c1)}
#baguette .bg-nom{position:absolute;transform:translate(-50%,-50%);font-weight:800;font-size:calc(var(--u)*2.7);white-space:nowrap;text-shadow:0 0 calc(var(--u)*1.2) #000,0 0 calc(var(--u)*.4) #000;opacity:0}
#lecon{--u:10px;position:fixed;inset:0;z-index:14;box-sizing:border-box;display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr) auto;gap:calc(var(--u)*1.6) calc(var(--u)*2.6);padding:calc(var(--u)*2.6) calc(var(--u)*3);background:radial-gradient(120% 90% at 50% 0,#2a1748,#140a26 55%,#08040f);color:#f4ecff;font:600 calc(var(--u)*1.75)/1.25 "Baguette Bricolage",system-ui,sans-serif;font-stretch:88%;opacity:0;transition:opacity .6s}
#lecon.bg-la{opacity:1}
#lecon h1{grid-column:1/-1;margin:0;font:700 calc(var(--u)*6.4)/1 "Baguette Gotisch",serif;color:#ffe9ad;text-shadow:0 0 calc(var(--u)*2) #ffb83d88}
#lecon h1 small{display:block;margin-top:.35em;font:600 calc(var(--u)*2.2)/1.2 "Baguette Bricolage",system-ui,sans-serif;font-stretch:88%;color:#e2d4f5;text-shadow:none}
#lecon ol{list-style:none;margin:0;padding:0;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:calc(var(--u)*1.4)}
#lecon li{min-height:0;display:grid;grid-template:minmax(0,1fr) auto auto auto/minmax(0,1fr);gap:calc(var(--u)*.3);padding:calc(var(--u)*.8) calc(var(--u)*1.4) calc(var(--u)*1.2);border-radius:calc(var(--u)*1.6);background:#ffffff10;text-align:center}
#lecon li canvas{width:100%;height:100%;min-height:0;display:block}
#lecon li b{font:700 calc(var(--u)*3.3)/1 "Baguette Gotisch",serif;color:var(--c2);text-shadow:0 0 calc(var(--u)*1.2) var(--c1)}
#lecon li span{font-size:calc(var(--u)*1.9);font-weight:700}#lecon li em{font-style:normal;font-size:calc(var(--u)*1.7);color:var(--c1)}
#lecon aside{align-self:center;width:calc(var(--u)*24);display:flex;flex-direction:column;gap:calc(var(--u)*1.2);text-align:center;font-size:calc(var(--u)*2);font-weight:700}
#lecon aside div{background:#fff;border-radius:calc(var(--u)*1.4);overflow:hidden;aspect-ratio:1}#lecon aside svg{width:100%;height:100%;display:block}
#lecon.bg-haut{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}#lecon.bg-haut ol{grid-template-columns:repeat(2,minmax(0,1fr))}#lecon.bg-haut aside{flex-direction:row;align-items:center;justify-self:center;width:auto;text-align:left}#lecon.bg-haut aside div{width:calc(var(--u)*20);flex:none}`;document.head.append(s)}

/* ================= le déroulé ================= */
let actifs=[],mini=[],noms=[],raf=0,avant=0,tour=[],cache_=0;
const T0=()=>performance.now()/1000,titreDe=(o,D)=>{const q=o.qui&&o.qui.length?o.qui:['Quelqu’un'],n=q.length<2?q[0]:q.slice(0,-1).join(', ')+' et '+q[q.length-1],L=o.rep&&D.repare||D.dit;return L[q.length>1?1:0].replace('%n',n)};
function cadre(){const s=scene();clearTimeout(cache_);s.el.classList.remove('bg-part');s.el.classList.add('bg-la');return s}
function mot(e){const D=SORTS[e.s],o=e.o;for(const bas of e.opt.mode==='sol'?[0,1]:[0]){const d=document.createElement('div');d.className='bg-mot'+(bas?' bg-bas':'');d.style.setProperty('--c1',D.c[0]);d.style.setProperty('--c2',D.c[1]);const b=document.createElement('b'),p=document.createElement('span');b.textContent=D.nom+' !';p.textContent=titreDe(o,D);d.append(b,p);
    if(o.gr){const i=document.createElement('i');i.textContent=o.qui.length>2?'Sort à '+o.qui.length:'Sort à deux';d.append(i)}S.el.append(d);d.offsetWidth;d.classList.add('bg-vu');e.mots.push(d)}}
function sansMot(e){for(const d of e.mots){d.classList.remove('bg-vu');setTimeout(()=>d.remove(),700)}e.mots=[]}
/* l'image elle-même tourne ou tremble : on anime ce que la page montre, sans toucher à sa mise en page */
function anime(e,encore){const L=(e.opt.cibles?e.opt.cibles():[]).filter(Boolean),W=innerWidth,H=innerHeight;for(const x of L){const r=x.getBoundingClientRect(),c={transformOrigin:(W/2-r.left)+'px '+(H/2-r.top)+'px'};try{
    if(e.fx.secoue){const a=S.W/170,K=[];for(let i=0;i<=11;i++){const f=(1-i/11)**1.6*a;K.push({transform:'translate('+(Math.sin(i*2.6)*f).toFixed(1)+'px,'+(Math.cos(i*3.4)*f).toFixed(1)+'px)'})}tour.push([e,x.animate(K,{duration:620,easing:'linear'})])}
    if(e.fx.tourne&&!encore){const s=e.fx.sens*180,k=.80;x.style.willChange='transform';tour.push([e,x.animate([{...c,transform:'none',easing:'cubic-bezier(.5,0,.6,.9)'},{...c,transform:'rotate('+s*.5+'deg) scale('+k*.72+')',easing:'cubic-bezier(.3,.3,.3,1)',offset:.5},{...c,transform:'rotate('+s+'deg)'}],{duration:1700,fill:'forwards'}),x])}}catch(q){}}
  if(e.fx.tourne&&L.length&&!encore){e.fond=document.createElement('div');e.fond.style.cssText='position:fixed;inset:0;z-index:0;background:radial-gradient(circle at 50% 50%,#7a35c9,#2b0f52 45%,#0b0418)';document.body.prepend(e.fond)}}
function redresse(e){if(e.redresse)return;e.redresse=1;const L=tour.filter(q=>q[0]===e&&q[2]),W=innerWidth,H=innerHeight;for(const[,a,x]of L){const r=e.opt.mode;try{const o=getComputedStyle(x).transformOrigin,s=e.fx.sens*180,c={transformOrigin:o};const b=x.animate([{...c,transform:'rotate('+s+'deg)',easing:'cubic-bezier(.5,0,.6,.9)'},{...c,transform:'rotate('+s*1.5+'deg) scale(.58)',easing:'cubic-bezier(.3,.3,.3,1)',offset:.5},{...c,transform:'rotate('+s*2+'deg)'}],{duration:1750,fill:'forwards'});tour.push([e,b,x]);b.onfinish=()=>{for(const q of tour)if(q[2]===x)q[1].cancel();tour=tour.filter(q=>q[2]!==x);x.style.willChange=''}}catch(q){try{a.cancel()}catch(z){}}}
  if(e.fond){const f=e.fond;e.fond=null;setTimeout(()=>f.remove(),1900)}}
function lache(e){for(const q of tour)if(q[0]===e){try{q[1].cancel()}catch(z){}if(q[2])q[2].style.willChange=''}tour=tour.filter(q=>q[0]!==e);if(e.fond){e.fond.remove();e.fond=null}}
function joue(e,nom){if(!e.son||!SONS[nom])return;try{SONS[nom](e.son,e.son.a.currentTime+.02)}catch(q){console.warn(q)}}
function montre(o,opt={}){const D=SORTS[o&&o.s];if(!D||!document.body)return null;const s=cadre();if(actifs.some(e=>e.o.k===o.k))return null;
  const e={s:o.s,o,opt,D,t0:T0(),fx:null,mots:[],son:null,dit:new Set()};if(opt.ac&&opt.ac.state==='running')try{e.son=table(opt.ac)}catch(q){}
  e.fx=FX[o.s](o.g|0||1,s.W,s.H,o);if(!s.g||s.perdu)e.fx.dessine=function(t){return t<this.fin};
  if(o.s!=='lumiere')for(const a of actifs)if(a.s!=='lumiere')finit(a);
  for(const a of actifs)sansMot(a);actifs.push(e);mot(e);if(e.fx.secoue||e.fx.tourne)anime(e);if(e.fx.flou&&s.k>=.8)s.flou.style.display='block';boucle();return e}
/* un autre sorcier lance le même sort presque en même temps : les deux noms, et le dessin redouble (deux impacts, deux fois plus de lierre…) */
function joint(k,qui){const e=actifs.find(e=>e.o.k===k&&!e.fini);if(!e)return false;const t=T0()-e.t0,n=qui.length;if(n<=(e.o.qui||[]).length)return false;e.o.qui=qui;e.o.gr=1;sansMot(e);for(const d of S.el.querySelectorAll('.bg-mot'))d.remove();mot(e);
  if(!e.couche&&t<e.D.retour-1){const o={...e.o,g:(e.o.g|0)+7717,gr:0};e.couche={fx:FX[e.s](o.g,S.W,S.H,o),dj:t};if(e.fx.secoue)anime(e,true);joue(e,e.fx.moments[0]&&e.s==='casse'?'boum':'etincelle')}return true}
/* rentrer dans l'ordre : on saute à l'instant du retour, le sort se défait de lui-même */
function finit(e){const t=T0()-e.t0,r=e.D.retour;if(t<r)e.t0=T0()-r}
function range(){let n=0;for(const e of actifs)if(e.s!=='lumiere'&&T0()-e.t0<e.D.retour+1.2){finit(e);n++}return n}
function arrete(){lecon(null);for(const e of actifs){lache(e);sansMot(e);if(e.son)e.son.ferme(.3)}if(!S||(!actifs.length&&!mini.length))return;S.el.classList.add('bg-part');clearTimeout(cache_);cache_=setTimeout(()=>{actifs=[];mini=[];efface()},480);const L=actifs;for(const e of L)e.fini=1}
function efface(){if(!S)return;for(const n of noms)n.remove();noms=[];S.el.classList.remove('bg-la','bg-part');S.flou.style.display='none';S.flou.style.opacity=0;if(S.g&&!S.perdu){S.g.clearColor(0,0,0,0);S.g.clear(S.g.COLOR_BUFFER_BIT)}cancelAnimationFrame(raf);raf=0}
function etincelle(o,opt={}){const s=cadre(),R=hasard((o.g|0)||(Math.random()*1e9|0)),x=s.W*(.12+.76*R()),y=s.H*(.30+.5*R()),c=rvb(/^#[0-9a-f]{6}$/i.test(o.c||'')?o.c:'#ffd45e'),m=Math.min(s.W,s.H);if(mini.length>6)return;
  mini.push({t0:T0(),x,y,c,P:Array.from({length:46},()=>({a:R()*TAU,v:m*(.08+.30*R()),r:R(),d:.7+.9*R()}))});if(o.n){const n=document.createElement('div');n.className='bg-nom';n.textContent=String(o.n);n.style.left=x+'px';n.style.top=y+'px';n.style.color=o.c||'#ffd45e';s.el.append(n);noms.push(n);const a=n.animate([{opacity:0,transform:'translate(-50%,-20%) scale(.7)'},{opacity:1,transform:'translate(-50%,-110%)',offset:.2},{opacity:1,transform:'translate(-50%,-130%)',offset:.75},{opacity:0,transform:'translate(-50%,-160%)'}],{duration:2600,easing:'ease-out'});a.onfinish=()=>{n.remove();noms=noms.filter(q=>q!==n)}}
  if(opt.ac&&opt.ac.state==='running')try{const T=table(opt.ac);SONS.etincelle(T,opt.ac.currentTime+.02);setTimeout(()=>T.ferme(.3),2200)}catch(q){}boucle()}
function petits(t){const u=Math.min(S.W,S.H)/1000;mini=mini.filter(q=>t-q.t0<1.7);for(const q of mini){const d=t-q.t0;carre(q.x,q.y,u*130*(1+d),teinte(q.c,.55*pas(0,.12,d)*(1-pas(.12,.9,d)),1),1);for(const p of q.P){const k=d/p.d;if(k>=1)continue;const s=p.v*(1-Math.exp(-d*4))/1.4,x=q.x+Math.cos(p.a)*s,y=q.y+Math.sin(p.a)*s+u*150*d*d;carre(x,y,u*(4+8*p.r)*(1-k*.5),teinte(q.c.map(v=>mel(v,1,.45)),(1-k)*1.2,1),1)}}}
function boucle(){if(!raf){avant=0;raf=requestAnimationFrame(im)}}
function im(){raf=0;if(!S)return;const t=T0(),dt=avant?t-avant:0;avant=t;const g=S.g;
  /* un appareil trop lent (petite tablette) : la toile devient moins fine, on ne revient plus en arrière */
  if(dt>0&&dt<.5&&actifs.length){S.ims++;S.lent+=(dt-S.lent)*.08;if(S.ims>18&&S.lent>.034&&S.k>.45){S.k=Math.max(.45,S.k*.72);S.ims=0;S.lent=.02;S.flou.style.display='none';taille()}}
  if(g&&!S.perdu){g.viewport(0,0,S.cv.width,S.cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT)}
  let voile=0;for(const e of actifs){const q=t-e.t0;if(e.fini)continue;for(const k in e.fx.moments)if(q>=+k&&!e.dit.has(k)){e.dit.add(k);if(q<+k+.6)joue(e,e.fx.moments[k])}
    if(e.fx.tourne&&q>=e.fx.tourne[2])redresse(e);if(e.mots.length&&q>=Math.max(6,e.D.d-2.2))sansMot(e);
    if(e.couche){const c=e.couche,R=e.D.retour;c.fx.dessine(q<R?Math.max(0,(q-c.dj)*R/(R-c.dj)):q,dt)}
    if(!e.fx.dessine(q,dt)){e.fini=1;lache(e);sansMot(e);if(e.son)e.son.ferme(1.5);if(e.opt.surFin)try{e.opt.surFin(e.o)}catch(x){console.warn(x)}}voile=Math.max(voile,e.fx.voile||0)}
  if(g&&!S.perdu){petits(t);vide()}else mini=[];if(S.flou.style.display==='block')S.flou.style.opacity=voile.toFixed(2);
  actifs=actifs.filter(e=>!e.fini||S.el.classList.contains('bg-part'));if(actifs.length||mini.length)raf=requestAnimationFrame(im);else setTimeout(()=>{if(!actifs.length&&!mini.length)efface()},800)}

/* ================= le croquis des gestes ================= */
/* un téléphone tenu comme une baguette, vu de côté (il se lève, il s'abaisse) ou par celui qui le tient (le rond, la clé, les secousses).
   Chaque croquis rend, à l'instant k (0 à 1), la position de la main et l'inclinaison du téléphone, puis le tracé que laisse la pointe. */
const CROQUIS={
  casse:{d:1.9,f(k){const a=k<.30?mel(-1.0,-1.75,doux(k/.3)):k<.42?mel(-1.75,.12,entre_((k-.30)/.12)*.4+sort_((k-.30)/.12)*.6):.12;return{x:-.42,y:.34,a:a}},de:.30,a:.42},
  nuit:{d:3.4,f(k){return{x:-.40,y:-.10,a:mel(-.78,1.12,doux((k-.12)/.62))}},de:.12,a:.74},
  lumiere:{d:3,f(k){const q=doux((k-.12)/.34);return{x:mel(-.30,-.06,q),y:mel(.56,.42,q),a:mel(.10,-PI/2,q)}},de:.12,a:.46,halo:1},
  lierre:{d:2.5,f(k){const a=-PI/2+doux((k-.08)/.72)*TAU,r=.34;return{x:Math.cos(a)*r*.32,y:.62+Math.sin(a)*r*.10,tx:Math.cos(a)*r*1.35,ty:-.22+Math.sin(a)*r}},de:.08,a:.80},
  envers:{d:2.5,cle:1,f(k){const q=doux((k-.15)/.38);return{x:0,y:.60,a:-PI/2,w:q*1.72}},de:.15,a:.53},
  givre:{d:1.7,f(k){const q=Math.sin(k*TAU*3)*Math.min(1,k*6)*Math.min(1,(1-k)*6+.2);return{x:q*.10,y:.60,a:-PI/2+q*.52}},de:0,a:1}};
function croquis(cv,id,t){const D=CROQUIS[id],C=SORTS[id].c,r=cv.getBoundingClientRect(),dp=Math.min(2.5,devicePixelRatio||1),W=Math.round((r.width||200)*dp),H=Math.round((r.height||150)*dp);if(W<4||H<4)return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const x=cv.getContext('2d'),e=Math.min(W/1.5,H/1.66),k=(t/(D.d+.7))%1*(D.d+.7)/D.d,LG=.92,lg=.30;
  x.clearRect(0,0,W,H);x.save();x.translate(W/2,H/2);x.scale(e,e);x.lineCap='round';x.lineJoin='round';
  const pt=q=>{const o=D.f(borne(q,0,1));if(o.tx!==undefined){o.a=Math.atan2(o.ty-o.y,o.tx-o.x);o.l=Math.hypot(o.tx-o.x,o.ty-o.y)}else{o.l=LG;o.tx=o.x+Math.cos(o.a)*LG;o.ty=o.y+Math.sin(o.a)*LG}return o},o=pt(k),fondu=k>1?1-(k-1)/(.7/D.d):1;
  /* le sillage de la pointe */
  if(!D.cle){const q1=borne(k,D.de,D.a),n=46;if(q1>D.de)for(let i=0;i<n;i++){const a=mel(D.de,q1,i/n),b=mel(D.de,q1,(i+1)/n);if(id==='givre'&&b<q1-.34)continue;const A=pt(a),B=pt(b),f=id==='givre'?(b-(q1-.34))/.34:(i+1)/n;x.globalAlpha=fondu*f*.95;x.strokeStyle=C[0];x.lineWidth=.022+.05*f;x.beginPath();x.moveTo(A.tx,A.ty);x.lineTo(B.tx,B.ty);x.stroke()}}
  else{const q=pt(k).w/1.72;x.globalAlpha=fondu;x.strokeStyle=C[0];x.lineWidth=.06;if(q>.03){x.beginPath();x.ellipse(0,-.30,.52,.17,0,PI*1.12,PI*1.12+q*PI*.80);x.stroke()}if(q>.25){const a=PI*1.12+q*PI*.80,X=Math.cos(a)*.52,Y=-.30+Math.sin(a)*.17,d=Math.atan2(Math.cos(a)*.17,-Math.sin(a)*.52);x.fillStyle=C[0];x.beginPath();x.moveTo(X+Math.cos(d)*.17,Y+Math.sin(d)*.17);x.lineTo(X+Math.cos(d+2.3)*.12,Y+Math.sin(d+2.3)*.12);x.lineTo(X+Math.cos(d-2.3)*.12,Y+Math.sin(d-2.3)*.12);x.fill()}}
  x.globalAlpha=1;if(D.halo&&k>D.a){const h=x.createRadialGradient(o.tx,o.ty,0,o.tx,o.ty,.5);h.addColorStop(0,C[0]+'cc');h.addColorStop(1,C[0]+'00');x.globalAlpha=fondu*doux((k-D.a)/.12);x.fillStyle=h;x.fillRect(o.tx-.6,o.ty-.6,1.2,1.2);x.globalAlpha=1}
  /* le téléphone : sa tranche se rétrécit quand le poignet tourne */
  const w=o.w||0,la=lg*Math.max(.17,Math.abs(Math.cos(w))),dos=Math.cos(w)<0,l=Math.max(.45,o.l);x.save();x.translate(o.x,o.y);x.rotate(o.a);x.fillStyle='#0c0814';x.strokeStyle='#cbbfe0';x.lineWidth=.028;const rr=(a,b,c,d,e)=>{x.beginPath();x.roundRect(a,b,c,d,e);};
  rr(-.10,-la/2,l+.10,la,Math.min(.075,la/2));x.fill();x.stroke();if(!dos&&la>.12){const gr=x.createLinearGradient(0,0,l,0);gr.addColorStop(0,'#2a1b45');gr.addColorStop(1,C[0]);x.fillStyle=gr;rr(-.055,-la/2+.045,l+.01,la-.09,.04);x.fill()}
  /* la main, par-dessus : quatre doigts et le pouce */
  x.fillStyle='#e8b48f';x.strokeStyle='#7a4a34';x.lineWidth=.018;for(let i=0;i<4;i++){rr(-.06+i*.082,la/2-.055,.076,.12,.036);x.fill();x.stroke()}rr(.02,-la/2-.07,.25,.105,.05);x.fill();x.stroke();x.restore();
  x.fillStyle=C[1];x.shadowColor=C[0];x.shadowBlur=e*.14;x.beginPath();for(let i=0;i<8;i++){const a=i*PI/4+t*.8,r=i%2?.028:.085;x.lineTo(o.tx+Math.cos(a)*r,o.ty+Math.sin(a)*r)}x.closePath();x.fill();x.restore()}

/* ================= la leçon : les six gestes en grand ================= */
let L_=null;function lecon(o){if(L_){const l=L_;L_=null;cancelAnimationFrame(l.r);clearTimeout(l.t);l.el.classList.remove('bg-la');if(l.son)l.son.ferme(1);setTimeout(()=>l.el.remove(),700);if(l.o.surFin)try{l.o.surFin()}catch(e){}}if(!o)return;style();
  const el=document.createElement('div');el.id='lecon';el.innerHTML='<h1>Prends ta baguette !<small>Tiens ton téléphone comme une baguette, pose le pouce sur la pierre, puis fais le geste.</small></h1><ol></ol>';const ol=el.lastChild,cv=[];
  for(const i of(o.sorts||ORDRE).filter(i=>SORTS[i])){const D=SORTS[i],li=document.createElement('li'),c=document.createElement('canvas'),b=document.createElement('b'),s=document.createElement('span');li.style.setProperty('--c1',D.c[0]);li.style.setProperty('--c2',D.c[1]);b.textContent=D.nom;s.textContent=D.court;const f=document.createElement('em');f.textContent=D.bref;li.append(c,b,s,f);ol.append(li);cv.push([c,i])}
  if(o.url&&o.qr){const a=document.createElement('aside'),d=document.createElement('div'),p=document.createElement('span');p.textContent='Scanne pour prendre ta baguette';a.append(d,p);el.append(a);o.qr(d,o.url)}
  document.body.append(el);const me=()=>{el.style.setProperty('--u',(Math.min(innerWidth,innerHeight*1.72)/100).toFixed(2)+'px');el.classList.toggle('bg-haut',innerWidth<innerHeight*1.05)};me();L_={el,o,r:0,son:null,t:setTimeout(()=>lecon(null),(o.s||45)*1000)};if(o.ac&&o.ac.state==='running')try{L_.son=table(o.ac);SONS.lecon(L_.son,o.ac.currentTime+.05)}catch(e){}
  const t0=T0(),va=()=>{if(!L_||L_.el!==el)return;me();cv.forEach(([c,i],n)=>croquis(c,i,T0()-t0+n*.37));L_.r=requestAnimationFrame(va)};el.offsetWidth;el.classList.add('bg-la');va()}

/* la carte graphique compile les programmes et charge les images d'avance : le premier sort ne doit pas hoqueter */
let chaud=false;function prechauffe(){if(chaud||!document.body)return;chaud=true;const s=scene();if(!s.g)return;image('lierre.webp',true);image('givre.webp');image('givre-temps.png');const L=Object.keys(PLEINS);let i=0;const va=()=>{if(s.perdu||i>=L.length)return;const n=L[i++];if(!s.progs[n])s.progs[n]=programme(VS,TETE+PLEINS[n],['a']);setTimeout(va,120)};va();try{document.fonts.load('700 40px "Baguette Gotisch"')}catch(e){}}
window.BAGUETTE={SORTS,ORDRE,montre,joint,etincelle,range,arrete,lecon,croquis,prechauffe,RACINE,
  get cours(){const e=[...actifs].reverse().find(e=>!e.fini);return e?{s:e.s,k:e.o.k,t:T0()-e.t0,d:e.D.d,qui:e.o.qui||[]}:null},get lecture(){return!!L_},
  /* pour les bancs */
  outils:{get S(){return S},get actifs(){return actifs},SONS,table,FX,avance(k,t){const e=actifs.find(e=>e.o.k===k);if(e)e.t0=T0()-t}}};
})();
