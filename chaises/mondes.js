/* Les chaises musicales : les quatre mondes (salle de bal, piscine, goûter géant, Lune).
   Chaque monde fournit : monte() (décor), siege(teinte, k) (une place de rayon 1, posée en y=0),
   enleve(s, u, dt) (la place s disparaît, u de 0 à 1), casse(s) (une place piégée cède) et image(dt).
   Il s'appuie sur le moteur des jeux d'aventure : ../aventure/kit.js (sons, lumière, gerbes) et matieres.js. */
'use strict';
/* teintes des places : le nom sert à la surprise « couleur interdite » */
const TEINTES=[{nom:'rouge',c:'#c4161c',vif:'#ff5a4f'},{nom:'bleu',c:'#1650c8',vif:'#5b9bff'},{nom:'vert',c:'#14843a',vif:'#4fd477'},{nom:'jaune',c:'#f0ac08',vif:'#ffd23c'},{nom:'violet',c:'#6a28b0',vif:'#b98aff'},{nom:'rose',c:'#e8548e',vif:'#ff9cc4'},{nom:'blanc',c:'#e9e4da',vif:'#ffffff'}];
const MONDES={};
const T2=Math.PI/2;
/* matière par teinte, fabriquée une seule fois */
const parTeinte=f=>{const M={};return c=>M[c]||(M[c]=f(c))};
const tourne=(P,n=48)=>new T.LatheGeometry(P.map(p=>new T.Vector2(...p)),n);
/* même chose pour un profil décrit du centre vers le bord, face visible au-dessus */
const dome=(P,n)=>tourne(P.slice().reverse(),n);
/* poussière, miettes, éclaboussures autour d'un point */
const eclats=(x,z,o)=>gerbe({g:14,vie:1.6,...o,init(p){p.x+=x;p.z+=z;if(o.init)o.init(p)}});
const G_BILLE=new T.SphereGeometry(1,10,8),G_CUBE=new T.BoxGeometry(1,1,1),G_PAPIER=new T.PlaneGeometry(1,1.5);
/* trou rond vu de dessus : bord net, parois qui s'enfoncent dans le noir */
function trou(bord,paroi){const g=new T.Group,t=peinte(256,256,(c,w)=>{const q=c.createRadialGradient(w*.5,w*.44,w*.08,w*.5,w*.5,w*.5);q.addColorStop(0,'#000');q.addColorStop(.62,'#050302');q.addColorStop(.93,paroi);q.addColorStop(1,'#000');c.fillStyle=q;c.beginPath();c.arc(w/2,w/2,w/2,0,TAU);c.fill()});
  const d=new T.Mesh(new T.CircleGeometry(1.42,64),new T.MeshBasicMaterial({map:t,transparent:true}));d.rotation.x=-T2;d.position.y=.035;const b=objet(new T.TorusGeometry(1.44,.07,12,72),bord,0,.05,0);b.rotation.x=T2;g.add(d,b);g.visible=false;return g}

/* ================= La grande salle de bal ================= */
MONDES.bal={cle:'bal',nom:'La salle de bal',places:['chaise','chaises'],un:'une chaise',incl:13,emo:'🕺',siegeEmo:'🪑',c:'#ffcf50',
  retrait:['Une trappe s’ouvre…','La chaise tombe dans les oubliettes du château.'],
  monte(){const n=1024,F=nuage(n,6,5,.6,3),K=nuage(n,24,4,.6,9),h=new Float32Array(n*n),I=new Uint16Array(n*n),r=graine(12),ton=Array.from({length:512},()=>r());
    /* parquet en point de Hongrie : huit colonnes, lames à 45° */
    const cw=n/8,ph=n/16;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,c=x/cw|0,u=x/cw-c,yy=(y+(c%2?u:1-u)*cw+n)%n,j=yy/ph|0,v=yy/ph-j;I[k]=(c*31+j*7)%512;
      const joint=Math.min(1,Math.min(v,1-v)*ph/2.2)*Math.min(1,Math.min(u,1-u)*cw/2.2),fx=(yy*3|0)%n,fy=((x*.22|0)+c*97+j*53)%n;h[k]=joint*1.2+K[fy*n+fx]*.16;}
    const bois=matiere({n,h,force:1.1,col(k,x,y,o){const t=ton[I[k]];mel([112,66,34],[164,106,58],t*.75+F[k]*.25,o);const v=.86+h[k]*.12+K[k]*.05;for(let i=0;i<3;i++)o[i]*=v},rug:k=>.44+.3*(1-Math.min(1,h[k]))+F[k]*.06});
    this.sol=sol(varie(matStd(bois,{envMapIntensity:.3}),.22),7.5,46,30);
    /* tapis d'apparat, tissé */
    const tt=peinte(2048,1024,(c,w,H)=>{c.fillStyle='#5d0f1c';c.fillRect(0,0,w,H);const or='#c9a04e',cad=(m,l,col)=>{c.strokeStyle=col;c.lineWidth=l;c.strokeRect(m,m,w-2*m,H-2*m)};
      cad(12,24,or);cad(66,64,'#1c2440');cad(108,8,or);cad(134,4,or);
      const fleur=(x,y,s,a=0)=>{c.save();c.translate(x,y);c.rotate(a);for(let i=0;i<8;i++){c.rotate(TAU/8);c.fillStyle=i%2?or:'#e9d9b0';c.beginPath();c.ellipse(0,-s*.55,s*.17,s*.45,0,0,TAU);c.fill()}c.fillStyle='#5d0f1c';c.beginPath();c.arc(0,0,s*.24,0,TAU);c.fill();c.fillStyle=or;c.beginPath();c.arc(0,0,s*.13,0,TAU);c.fill();c.restore()};
      for(let x=66;x<=w-66;x+=(w-132)/24){fleur(x,66,25);fleur(x,H-66,25)}for(let y=66+(H-132)/11;y<H-100;y+=(H-132)/11){fleur(66,y,25);fleur(w-66,y,25)}
      /* semis de motifs et médaillon */
      for(let j=0;j<6;j++)for(let i=0;i<14;i++){const x=200+i*127+(j%2?63:0),y=205+j*123;if(x<w-160&&Math.hypot((x-w/2)/1.7,y-H/2)>260){c.globalAlpha=.55;fleur(x,y,20,.39);c.globalAlpha=1}}
      c.save();c.translate(w/2,H/2);c.scale(1.7,1);for(const[R,col]of[[236,or],[226,'#1c2440'],[172,or],[164,'#74172a'],[84,or],[78,'#1c2440']]){c.fillStyle=col;c.beginPath();for(let i=0;i<=96;i++){const a=i/96*TAU,q=R*(1+.05*Math.cos(a*12));c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.fill()}
      for(let i=0;i<12;i++){const a=i/12*TAU;fleur(Math.cos(a)*199,Math.sin(a)*199,24,a);fleur(Math.cos(a+.26)*122,Math.sin(a+.26)*122,30,a)}fleur(0,0,66);c.restore();
      const d=c.getImageData(0,0,w,H),D=d.data;for(let y=0;y<H;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,v=.86+.1*((x+y)&1)+.08*(y%3===0)-.12*Math.random();D[p]*=v;D[p+1]*=v;D[p+2]*=v}c.putImageData(d,0,0)});
    this.tapis=new T.Mesh(new T.BoxGeometry(1,.05,1),[0,1,2,3,4,5].map(i=>i===2?new T.MeshStandardMaterial({map:tt,roughness:.95,envMapIntensity:.25}):new T.MeshStandardMaterial({color:0x9a7a3a,roughness:1})));this.tapis.receiveShadow=true;sc.add(this.tapis);
    this.soleil=eclaire({ciel:0xffe9cc,sol:0x6a3c22,hemi:.42,soleil:0xffe0b0,force:2.3,pos:[-6,15,-7],flou:4,env:(()=>{const c=ciel({haut:'#3a2a22',bas:'#c09a68',sol:'#7a5636',dens:0}),x=c.getContext('2d');/* lustres : points brillants dans les reflets */for(let j=0;j<5;j++)for(let i=0;i<26;i++){const u=(j+.5)*205+Math.cos(i*2.4)*50*Math.sqrt(i/26),v=70+Math.sin(i*2.4)*34*Math.sqrt(i/26),g=x.createRadialGradient(u,v,0,u,v,11);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffe2a0');g.addColorStop(1,'rgba(255,200,110,0)');x.fillStyle=g;x.fillRect(u-11,v-11,22,22)}return c})()});
    this.or=new T.MeshStandardMaterial({color:0xd6a040,metalness:.85,roughness:.27,envMapIntensity:1.5});
    this.velours=parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.82,sheen:.7,sheenRoughness:.4,sheenColor:new T.Color(c).lerp(new T.Color('#fff'),.35),envMapIntensity:.4}));
    /* assise capitonnée : bombée, piquée de boutons */
    this.gAssise=(()=>{const nr=30,na=80,P=[],I=[],B=[[0,0]];for(let i=0;i<6;i++)B.push([Math.cos(i*TAU/6)*.5,Math.sin(i*TAU/6)*.5]);this.boutons=B;const H=(x,z)=>{const r=Math.hypot(x,z)/.9;let y=.56+.34*Math.pow(Math.max(0,1-r**4),.6);for(const[a,b]of B)y-=.17*Math.exp(-((x-a)**2+(z-b)**2)/.012);for(let i=0;i<6;i++){/* plis entre les boutons */const[a,b]=B[i+1],[c,d]=B[(i+1)%6+1];for(const[e,f,g,h]of[[0,0,a,b],[a,b,c,d]]){const l=(g-e)**2+(h-f)**2,t=clamp(((x-e)*(g-e)+(z-f)*(h-f))/l),q=(x-e-t*(g-e))**2+(z-f-t*(h-f))**2;y-=.035*Math.exp(-q/.0012)}}return y};this.hAssise=H;
      for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const r=j/nr*.9,a=i/na*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r;P.push(x,H(x,z),z)}for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+na+1;I.push(a,a+1,b,b,a+1,b+1)}
      const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g})();
    /* cadre doré : ceinture, pieds évasés, dossier cintré à barreaux et fronton */
    const L=[[tourne([[.8,.36],[.98,.38],[1.03,.47],[.98,.58],[.88,.6]],64),mat4()]],B=1.12;for(let i=0;i<4;i++){const a=i*T2+Math.PI/4;L.push([new T.CylinderGeometry(.075,.05,.5,12),mat4(Math.cos(a)*.88,.22,Math.sin(a)*.88,Math.sin(a)*.25,0,-Math.cos(a)*.25)])}
    const arc=new T.TorusGeometry(B,.085,12,48,2.3);L.push([arc,mat4(0,1.2,0,T2,0,-T2-1.15)]);for(let i=0;i<9;i++){const a=-T2-1.12+i*.28;L.push([new T.CylinderGeometry(.035,.045,.72,8),mat4(Math.cos(a)*B*.99,.85,Math.sin(a)*B*.99)])}
    for(const a of[-T2-1.15,-T2+1.15])L.push([G_BILLE,mat4(Math.cos(a)*B,1.22,Math.sin(a)*B,0,0,0,.14)]);for(let i=-2;i<=2;i++){const a=-T2+i*.13;L.push([G_BILLE,mat4(Math.cos(a)*(B+.03),1.27,Math.sin(a)*(B+.03),0,0,0,.15-Math.abs(i)*.03)])}
    this.gCadre=fusion(L);this.gClou=fusion(this.boutons.map(([x,z])=>[G_BILLE,mat4(x,this.hAssise(x,z)+.02,z,0,0,0,.055,.03,.055)]));
    this.trappes=[0,1,2].map(()=>{const t=trou(this.or,'#5a3a20');sc.add(t);return t});this.mPous=new T.MeshStandardMaterial({color:0xb59a78,roughness:1,transparent:true,opacity:.6})},
  taille(){this.tapis.scale.set(V.W*.95,1,Math.min(9.2,V.H*.88))},
  siege(t){const g=new T.Group;g.add(objet(this.gAssise,this.velours(t.c)),objet(this.gCadre,this.or),objet(this.gClou,this.or));g.userData.dos=1;return g},
  /* le trône de la finale : estrade ronde, fauteuil doré, couronne */
  trone(){const g=new T.Group,v=this.velours('#a00d1e');g.add(objet(dome([[0,.16],[1.42,.16],[1.5,.1],[1.5,0]],72),this.velours('#1c2440')));const an=objet(new T.TorusGeometry(1.44,.07,12,80),this.or,0,.16,0);an.rotation.x=T2;g.add(an);
    const L=[[tourne([[.86,.3],[1.04,.34],[1.08,.5],[1,.66],[.9,.68]],64),mat4()]];for(const s of[-1,1]){L.push([new T.CapsuleGeometry(.13,1.1,6,14),mat4(s*1.02,1,.05,T2)],[G_BILLE,mat4(s*1.02,1.02,.72,0,0,0,.2)])}
    /* dossier rembourré : cadre arrondi, fleurons */
    const D=new T.CatmullRomCurve3([[-1.02,.6,-.72],[-1.05,1.15,-.95],[-.75,1.42,-1.18],[0,1.62,-1.3],[.75,1.42,-1.18],[1.05,1.15,-.95],[1.02,.6,-.72]].map(p=>new T.Vector3(...p)));L.push([new T.TubeGeometry(D,60,.12,12),mat4()]);for(let i=0;i<9;i++){const p=D.getPoint(.18+.08*i);L.push([G_BILLE,mat4(p.x,p.y+.12,p.z-.06,0,0,0,i===4?.24:i%2?.1:.15)])}
    g.add(objet(fusion(L),this.or));const a=objet(this.gAssise,v,0,.1,0);a.scale.set(1.04,1.05,1.04);g.add(a,objet(this.gClou,this.or,0,.13,0));
    const d=objet(G_BILLE,v,0,1,-1.06);d.scale.set(.95,.5,.2);d.rotation.x=-.25;g.add(d);
    const co=new T.Group,cl=[[new T.TorusGeometry(.46,.07,10,40),mat4(0,0,0,T2)]];for(let i=0;i<8;i++){const b=i*TAU/8;cl.push([new T.ConeGeometry(.13,.42,10),mat4(Math.cos(b)*.47,.22,Math.sin(b)*.47)],[G_BILLE,mat4(Math.cos(b)*.47,.46,Math.sin(b)*.47,0,0,0,.075)])}
    co.add(objet(fusion(cl),this.or));for(let i=0;i<8;i++){const b=(i+.5)*TAU/8;co.add(objet(G_BILLE,this.gemme(['#c4161c','#1650c8','#14843a'][i%3]),Math.cos(b)*.5,.02,Math.sin(b)*.5));co.children[i+1].scale.setScalar(.075)}
    co.scale.setScalar(.8);co.position.y=1.3;g.add(co);g.userData.couronne=co;return g},
  gemme:parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.05,clearcoat:1,envMapIntensity:2})),
  tombe(s,u,i){const t=this.trappes[i];if(u<=0||u>=1){t.visible=false;return}t.visible=true;t.position.set(s.x,0,s.z);const o=lisse(u/.22)*lisse((1-u)/.16);t.scale.set(o*s.r+.001,1,o*s.r+.001);const q=clamp((u-.26)/.36);if(q>0){const e=1-q*q;s.g.scale.setScalar(Math.max(.001,s.r*e*.98));s.g.position.y=.05;s.g.rotation.z=q*1.1;s.g.rotation.x=-q*.8;s.ombre=0}if(q>=1)s.g.visible=false},
  enleve(s,u){if(!s.n1&&u>.03){s.n1=1;SON.craque();vent(.5,.3,260,0,.8,'lowpass')}if(!s.n2&&u>.26){s.n2=1;son(900,1.1,.16,'sine',0,120);eclats(s.x,s.z,{geo:G_BILLE,mat:this.mPous,n:26,ray:1.3,v:[.6,2],vy:[.4,1.6],t:[.05,.16],g:1.5,vie:1.5,ombre:false})}if(!s.n3&&u>.66){s.n3=1;SON.boum(.6)}this.tombe(s,u,0)},
  casse(s,u,i){if(!s.n2){s.n2=1;SON.craque();son(700,.7,.16,'sine',.1,110)}this.tombe(s,.1+u*.9,1+i%2)},
  image(){}};

/* ================= La piscine ================= */
MONDES.piscine={cle:'piscine',nom:'La piscine',places:['bouée','bouées'],un:'une bouée',incl:13,emo:'🏊',siegeEmo:'🏊',c:'#5fd4ff',
  retrait:['Un aileron approche…','Le requin croque une bouée. Pschitt !'],
  monte(){this.t={value:0};
    this.eau=new T.Mesh(new T.PlaneGeometry(60,40),new T.ShaderMaterial({uniforms:{t:this.t,s:{value:Array.from({length:4},()=>new T.Vector3(0,0,-1))}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;uniform float t;uniform vec3 s[4];float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float H(vec2 p){float v=N(p*.9+vec2(t*.35,t*.2))+.5*N(p*2.1-vec2(t*.5,-t*.3))+.22*N(p*4.6+vec2(-t*.7,t*.6));for(int i=0;i<4;i++){float a=t-s[i].z;if(s[i].z>0.&&a<3.){float d=length(p-s[i].xy);v+=.55*sin((d-a*3.2)*5.)*exp(-abs(d-a*3.2)*1.3)*(1.-a/3.);}}return v;}
        float cau(vec2 p){p=mod(p,TAU)-250.;vec2 i=p;float c=1.;for(int n=0;n<4;n++){float q=t*.55*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}c/=4.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.4);}
        void main(){vec2 p=w.xz;float e=.04,a=H(p),b=H(p+vec2(e,0.)),c=H(p+vec2(0.,e));vec2 g=vec2(a-b,a-c)/e;vec2 q=p+g*.13;
          vec2 k=q/.62,f=fract(k),i=floor(k);float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),m=smoothstep(.02,.07,j),r=h(i);
          vec3 col=mix(vec3(.015,.29,.46),vec3(.05,.45,.60),r);if(r>.93)col=vec3(.35,.68,.74);col=mix(vec3(.30,.58,.66),col,m);col*=.93+.14*N(p*.3);
          col+=vec3(.55,.75,.7)*cau(q*.62)*.5;vec3 n=normalize(vec3(g.x*.35,1.,g.y*.35)),Vv=normalize(cameraPosition-w),L=normalize(vec3(-.45,.8,-.5));
          col+=vec3(1.,.97,.9)*pow(max(dot(reflect(-L,n),Vv),0.),70.)*.75;col+=vec3(.5,.7,.85)*(.02+.4*pow(1.-max(dot(n,Vv),0.),3.));gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`.replace(/TAU/g,'6.28318530718')}));this.eau.rotation.x=-T2;sc.add(this.eau);this.nr=0;
    eclaire({ciel:0xe8f6ff,sol:0x2a7a90,hemi:.5,soleil:0xfff2dc,force:2.5,pos:[-7,14,-7],env:ciel({haut:'#4a93d6',bas:'#d8ecf6',sol:'#2a7f98',dens:.45,soleil:[.3,.22,.08,'#fff4d8']})});
    /* margelle de pierre et plage de bois tout autour */
    const n=512,R=rectangles(n,1,8,4,0),K=nuage(n,30,4,.6,8),F=nuage(n,4,4,.5,2),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=Math.min(1,R.B[i]*14)+K[i]*.12;const pierre=matiere({n,h,force:1.4,col(k,x,y,o){mel([196,184,162],[226,217,198],R.P[R.I[k]][2]*.6+F[k]*.5,o);const v=.72+Math.min(1,R.B[k]*14)*.28+K[k]*.06;for(let i=0;i<3;i++)o[i]*=v},rug:()=>.7});
    this.bords=[0,1,2,3].map(()=>{const m=matStd({map:pierre.map.clone(),normalMap:pierre.normalMap.clone(),roughness:.75},{envMapIntensity:.4});m.map.needsUpdate=m.normalMap.needsUpdate=true;const b=objet(new T.BoxGeometry(1,.35,1),m,0,.1,0);sc.add(b);return b});
    this.plast=parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.22,clearcoat:.7,clearcoatRoughness:.15,envMapIntensity:.8}));this.vPlast=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.22,clearcoat:.7,clearcoatRoughness:.15,envMapIntensity:.8});
    this.fond=parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.2,transparent:true,opacity:.62,clearcoat:.6,envMapIntensity:.9}));
    this.gTore=new T.TorusGeometry(.76,.27,24,112);this.gTore.rotateX(T2);this.gFond=new T.CircleGeometry(.62,48);this.gFond.rotateX(-T2);
    this.raye=parTeinte(c=>{const g=this.gTore.clone(),p=g.attributes.position,C=[],a=new T.Color(c),b=new T.Color('#f4f1ea');for(let i=0;i<p.count;i++){const s=(Math.atan2(p.getZ(i),p.getX(i))/TAU+1)*10%2,k=lisse((Math.abs(s-1)-.46)*14);_c.copy(a).lerp(b,k);C.push(_c.r,_c.g,_c.b)}g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g});
    /* bouée donut : glaçage coulant de couleur et vermicelles */
    this.gGlace=(()=>{const g=new T.TorusGeometry(.76,.285,20,140);g.rotateX(T2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),r=Math.hypot(x,z),a=Math.atan2(z,x),lim=.02+.05*Math.sin(a*7)+.04*Math.sin(a*11+2);if(y<lim){const k=.76/r,q=.7;p.setXYZ(i,lerp(x,x*k,q),lerp(y,0,.8),lerp(z,z*k,q))}}g.computeVertexNormals();return g})();
    this.gVer=fusion(Array.from({length:44},(_,i)=>{const a=rnd(TAU),r=.76+rnd(.17,-.17),y=.285*Math.sqrt(Math.max(0,1-((r-.76)/.285)**2));return[new T.CapsuleGeometry(.016,.06,3,6),mat4(Math.cos(a)*r,y+.008,Math.sin(a)*r,T2,0,rnd(TAU)),['#f7f2e6','#ffd23c','#4aa8e0','#e0483c','#57c26a'][i%5]]}));
    /* flamant : cou en S, tête, bec */
    const cou=new T.CatmullRomCurve3([[0,.1,-.9],[0,.4,-1.1],[0,.72,-1.02],[0,.92,-1.14],[0,.9,-1.4]].map(a=>new T.Vector3(...a)));this.gCou=fusion([[new T.TubeGeometry(cou,40,.13,14),mat4()],[G_BILLE,mat4(0,.92,-1.44,0,0,0,.21,.19,.25)],[G_BILLE,mat4(-.62,.18,.25,0,0,0,.3,.16,.5)],[G_BILLE,mat4(.62,.18,.25,0,0,0,.3,.16,.5)]]);
    this.gBec=fusion([[new T.ConeGeometry(.11,.34,14),mat4(0,.88,-1.76,-T2-.25),'#f1ede2'],[G_BILLE,mat4(0,.82,-1.88,.4,0,0,.07,.07,.12),'#151515'],[G_BILLE,mat4(-.15,1.01,-1.52,0,0,0,.045),'#101010'],[G_BILLE,mat4(.15,1.01,-1.52,0,0,0,.045),'#101010']]);
    this.mOmbre=new T.MeshBasicMaterial({color:0x02202e,transparent:true,opacity:.4,depthWrite:false,map:null,alphaMap:peinte(128,128,(c,w)=>{c.fillStyle='#000';c.fillRect(0,0,w,w);const g=c.createRadialGradient(64,64,20,64,64,62);g.addColorStop(0,'#fff');g.addColorStop(.55,'#ddd');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)})});this.gOmbre=new T.PlaneGeometry(2.7,2.7);this.gOmbre.rotateX(-T2);
    this.creeRequin();this.mGoutte=new T.MeshPhysicalMaterial({color:0xe6f7ff,roughness:.05,transparent:true,opacity:.75,envMapIntensity:1.6});
    /* petites choses qui flottent */
    this.flot=[];const canard=()=>{const g=new T.Group,j=this.plast('#f2b705');const c=objet(G_BILLE,j);c.scale.set(.3,.22,.38);const t=objet(G_BILLE,j,0,.26,-.24);t.scale.setScalar(.2);const b=objet(G_BILLE,this.plast('#e2600c'),0,.24,-.45);b.scale.set(.11,.04,.1);g.add(c,t,b);return g},ballon=()=>{const g=new T.SphereGeometry(.42,40,24),p=g.attributes.position,C=[];for(let i=0;i<p.count;i++){const s=Math.floor((Math.atan2(p.getZ(i),p.getX(i))/TAU+1)*6)%6;_c.set(['#d6221f','#f4f1ea','#1f62c9','#f4f1ea','#f0b90b','#f4f1ea'][s]);C.push(_c.r,_c.g,_c.b)}g.setAttribute('color',new T.Float32BufferAttribute(C,3));return objet(g,this.vPlast)};
    for(const o of[canard(),canard(),ballon()]){sc.add(o);const m=new T.Mesh(this.gOmbre,this.mOmbre);m.scale.setScalar(.35);sc.add(m);this.flot.push({o,m})}},
  creeRequin(){/* corps du museau (z négatif) à la queue, dos gris, flancs clairs */
    const Z=30,A=16,P=[],C=[],I=[],prof=[[0,.03],[.05,.2],[.14,.38],[.3,.52],[.45,.5],[.62,.34],[.8,.16],[.92,.075],[1,.06]],lar=u=>{let i=0;while(i<prof.length-2&&u>prof[i+1][0])i++;const[a,b]=prof[i],[c,d]=prof[i+1];return lerp(b,d,lisse((u-a)/(c-a)))};
    for(let i=0;i<=Z;i++){const u=i/Z,w=lar(u);for(let j=0;j<=A;j++){const a=j/A*TAU;P.push(Math.cos(a)*w,Math.sin(a)*w*.72,-2.6+u*5.2);const k=lisse(Math.sin(a)*1.6+.5);_c.set('#dfe4e6').lerp(new T.Color('#46535e'),k);C.push(_c.r,_c.g,_c.b)}}
    for(let i=0;i<Z;i++)for(let j=0;j<A;j++){const a=i*(A+1)+j,b=a+A+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    const ail=(pts,e=.05)=>{const G=new T.ExtrudeGeometry(forme(pts),{depth:e,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:8});G.translate(0,0,-e/2);return G},gris='#3f4b55';
    const pec=ail([[0,-.35],[.55,-.05],[1.15,.55],[1,.62],[.45,.38],[0,.3]]),dor=ail([[-.5,0],[.05,.75],[.2,.78],[.22,.3],[.38,0]]),que=ail([[-.1,0],[.35,.85],[.55,.95],[.38,.2],[.36,-.1],[.45,-.6],[.3,-.55]]);
    this.gReq=fusion([[g,mat4()],[pec,mat4(.38,-.05,-.75,T2),gris],[pec,mat4(-.38,-.05,-.75,T2,0,0,-1,1,1),gris],[dor,mat4(0,.33,-.1,0,-T2,.12),gris],[ail([[-.1,0],[.25,.28],[.3,.0]]),mat4(0,.12,1.5,0,-T2),gris],[que,mat4(0,0,2.45,0,-T2,.3),gris],[G_BILLE,mat4(.24,.13,-2.05,0,0,0,.045),'#0b0d10'],[G_BILLE,mat4(-.24,.13,-2.05,0,0,0,.045),'#0b0d10']]);
    /* branchies */this.pReq=this.gReq.attributes.position.array.slice();this.requin=objet(this.gReq,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.55,envMapIntensity:.8,side:T.DoubleSide}));this.requin.frustumCulled=false;this.requin.visible=false;sc.add(this.requin)},
  taille(){const X=V.W/2,h=.55,L=[[0,V.zH+.25,V.W+6,h+.8],[0,V.zB-.1,V.W+6,h],[-X+.02,0,h,V.H+6],[X-.02,0,h,V.H+6]];this.bords.forEach((b,i)=>{const[x,z,w,d]=L[i];b.scale.set(w,1,d);b.position.set(x,.1,z);for(const t of[b.material.map,b.material.normalMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.center.set(0,0);if(w>d){t.rotation=T2;t.repeat.set(1,1);t.repeat.set(w/8,1);t.rotation=0;t.repeat.set(1,w/8);t.rotation=T2;t.repeat.set(w/8,1)}else{t.rotation=0;t.repeat.set(1,d/8)}}});
    const c=[[-X+1.1,V.zB-1],[X-1.2,V.zH+1.7],[-X+1.3,V.zH+1.6]];this.flot.forEach((f,i)=>{f.x=c[i][0];f.z=c[i][1]})},
  onde(x,z){this.eau.material.uniforms.s.value[this.nr++%4].set(x,z,this.t.value)},
  siege(t,k){const g=new T.Group,om=new T.Mesh(this.gOmbre,this.mOmbre);om.position.set(.4,-.02,.5);om.userData.om=1;g.add(om);k%=3;const c=new T.Group;c.position.y=.12;g.add(c);g.userData.corps=c;c.add(objet(this.gFond,this.fond(t.c),0,-.02,0));
    if(k===0)c.add(objet(this.raye(t.c),this.vPlast));else if(k===1)c.add(objet(this.gTore,this.plast('#c98a48')),objet(this.gGlace,this.plast(t.c)),objet(this.gVer,this.vPlast));else c.add(objet(this.gTore,this.plast(t.c)),objet(this.gCou,this.plast(t.c)),objet(this.gBec,this.vPlast));g.userData.ph=rnd(TAU);if(k===2)g.userData.dos=1;return g},
  eclate(s){SON.pop(1.3);vent(.8,.5,3000,.02,.6,'bandpass',900);SON.plouf(.9);this.onde(s.x,s.z);eclats(s.x,s.z,{geo:G_PAPIER,mat:this.confetti(s.t.c),n:26,ray:.8,v:[1,4],vy:[2.5,6],t:[.12,.3],g:9,vie:2,plat:1});eclats(s.x,s.z,{geo:G_BILLE,mat:this.mGoutte,n:46,ray:.9,v:[1,4],vy:[2.5,7],t:[.04,.12],eau:1,ombre:false});s.g.visible=false},
  confetti:parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.3,clearcoat:.5,side:T.DoubleSide})),
  enleve(s,u){const r=this.requin;if(!s.dir){s.dir=s.x>0?-1:1;s.an=rnd(.3,-.3);r.visible=true;[0,1,2,3].forEach(i=>{son(i%2?82:77,.24,.42,'sawtooth',i*.42);son(i%2?41:38,.3,.5,'triangle',i*.42)})}
    const a=(u-.5)*26,dx=s.dir*Math.cos(s.an),dz=Math.sin(s.an),pl=lisse(1-Math.abs(u-.5)*9);r.position.set(s.x+dx*a,-.12+pl*.75,s.z+dz*a);r.rotation.set(0,Math.atan2(-dx,-dz),0);r.scale.setScalar(1.25+pl*.2);this.nage(r,u*34);if(Math.floor(u*22)!==s.no){s.no=Math.floor(u*22);this.onde(r.position.x,r.position.z)}
    if(!s.n1&&u>.45){s.n1=1;this.eclate(s)}if(u>=1)r.visible=false},
  nage(r,t){const p=this.gReq.attributes.position,b=this.pReq;for(let i=0;i<p.count;i++){const z=b[i*3+2];p.array[i*3]=b[i*3]+Math.sin(z*1.15-t)*.17*Math.max(.12,(z+2)/2.6)}p.needsUpdate=true},
  casse(s,u){if(!s.n1){s.n1=1;this.eclate(s)}},
  image(dt){this.t.value=G.clock;const t=G.clock;this.flot.forEach((f,i)=>{f.o.position.set(f.x+Math.sin(t*.3+i*2)*.35,.12+Math.sin(t*1.3+i)*.04,f.z+Math.cos(t*.24+i)*.25);f.o.rotation.set(Math.sin(t*1.1+i)*.08,t*.12+i*2,Math.cos(t*.9+i)*.08);f.m.position.set(f.o.position.x+.2,.01,f.o.position.z+.25)})},
  vie(s,t){const c=s.g.userData.corps,p=s.g.userData.ph;c.position.y=.12+Math.sin(t*1.5+p)*.04;c.rotation.x=Math.sin(t*1.2+p)*.05;c.rotation.z=Math.cos(t*1.05+p)*.05}};

/* ================= Le goûter géant ================= */
MONDES.gouter={cle:'gouter',nom:'Le goûter géant',places:['gâteau','gâteaux'],un:'un gâteau',incl:13,emo:'🧁',siegeEmo:'🍩',c:'#ff9cc4',
  retrait:['Quelqu’un a un petit creux…','La fourchette géante emporte un gâteau.'],
  monte(){const n=1024,K=nuage(n,64,3,.7,4),F=nuage(n,5,4,.5,6),h=new Float32Array(n*n);
    /* nappe vichy vert sauge, tissage visible, plis de repassage */
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,pl=Math.exp(-((x-n/2)**2)/40)*1.2+Math.exp(-((y-n/2)**2)/40)*1.2;h[k]=.35*(Math.sin(x*TAU/8)*Math.sin(y*TAU/8))+K[k]*.25+pl+F[k]*1.6}
    const nap=matiere({n,h,force:.7,col(k,x,y,o){const c=n/8,a=(x/c|0)%2,b=(y/c|0)%2,fil=((x>>1)+(y>>1))&1,t=a&&b?1:a||b?(fil?.72:.34):0;mel([236,230,214],[104,142,122],t,o);const v=.95+K[k]*.08+.03*(((x^y)&2)?1:-1);for(let i=0;i<3;i++)o[i]*=v},rug:()=>.95});
    sol(varie(matStd(nap,{envMapIntensity:.25}),.14),7.4,46,30);
    eclaire({ciel:0xfff4e4,sol:0xa08a70,hemi:.5,soleil:0xffedd2,force:1.85,pos:[-7,13,-7],flou:4,env:ciel({haut:'#bcd2e0',bas:'#fff1da',sol:'#b09a7c',dens:.6,nuages:'#fffaf0',soleil:[.3,.24,.11,'#fff4d8']})});
    this.porc=new T.MeshPhysicalMaterial({color:0xdedad0,roughness:.12,clearcoat:.9,envMapIntensity:.75});this.gl=parTeinte(c=>new T.MeshPhysicalMaterial({color:c,roughness:.2,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.7}));this.mat=parTeinte(c=>new T.MeshStandardMaterial({color:c,roughness:.8,envMapIntensity:.4}));this.vc=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.35,clearcoat:.4,envMapIntensity:.6});
    this.inox=new T.MeshStandardMaterial({color:0x9da1a6,metalness:1,roughness:.2,envMapIntensity:1.1});
    this.gAss=tourne([[0,.1],[.78,.1],[.86,.12],[1.08,.2],[1.12,.23],[1.1,.24],[.86,.16],[.7,.05],[0,.05]],80);this.gLis=new T.TorusGeometry(1.0,.032,8,90);this.gLis.rotateX(T2);
    /* pâte dorée, alvéolée */
    const m=512,A=nuage(m,20,5,.65,21),B=nuage(m,4,4,.5,22);this.pate=matStd(matiere({n:m,h:A,force:2,col(k,x,y,o){mel([176,104,44],[222,160,88],A[k]*.5+.5+B[k]*.25,o)},rug:()=>.85}),{envMapIntensity:.35});
    const gt=new T.TorusGeometry(.56,.33,28,96);gt.rotateX(T2);gt.scale(1,.86,1);this.gDonut=gt;
    this.gIcing=(()=>{const g=new T.TorusGeometry(.56,.35,24,160);g.rotateX(T2);g.scale(1,.86,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),l=.04+.055*Math.sin(a*6+1)+.04*Math.sin(a*13);if(y<l){const k=.56/r;p.setXYZ(i,lerp(x,x*k,.75),lerp(y,0,.8),lerp(z,z*k,.75))}}g.computeVertexNormals();return g})();
    this.gSuc=fusion(Array.from({length:64},(_,i)=>{const a=i*2.4,r=.56+rnd(.2,-.2),y=.3*Math.sqrt(Math.max(0,1-((r-.56)/.35)**2));return[new T.CapsuleGeometry(.018,.07,3,6),mat4(Math.cos(a)*r,y+.015,Math.sin(a)*r,T2,0,rnd(TAU)),['#f7f2e6','#ffd23c','#4aa8e0','#e0483c','#57c26a','#f7a6c8'][i%6]]}));
    /* tarte : bord cannelé, crème, couronne de fruits brillants */
    this.gCroute=(()=>{const g=dome([[0,.06],[.74,.06],[.86,.42],[.93,.44],[.97,.4],[.84,0],[0,0]],120),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);if(r>.7){const k=1+.035*Math.cos(Math.atan2(z,x)*30);p.setX(i,x*k);p.setZ(i,z*k)}}g.computeVertexNormals();return g})();this.gCreme=dome([[0,.36],[.8,.34],[.84,.3]],60);
    this.gFruits=fusion([[0,1],[.29,6],[.58,13]].flatMap(([r,q])=>Array.from({length:q},(_,i)=>{const a=i/q*TAU+r;return[new T.SphereGeometry(.155,18,14),mat4(Math.cos(a)*r,.42,Math.sin(a)*r,rnd(.5),rnd(6),0,1,.86,1)]})));this.gMenthe=fusion([0,1,2].map(i=>[G_BILLE,mat4(Math.cos(i*2.1)*.13,.6,Math.sin(i*2.1)*.13,0,-i*2.1,.3,.15,.02,.07)]));
    /* macaron et gâteau à la crème */
    const cq=dome([[0,.95],[.45,.93],[.72,.84],[.87,.68],[.9,.58]],80);this.gMac=cq;this.gCol=(()=>{const g=new T.TorusGeometry(.86,.09,10,120);g.rotateX(T2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+rnd(.035,-.035);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return g})();this.gGan=new T.CylinderGeometry(.84,.84,.2,60);
    this.gBisc=dome([[0,.62],[.8,.62],[.86,.56],[.87,.5],[.87,0]],80);this.gCoul=(()=>{const g=dome([[0,.68],[.76,.68],[.86,.64],[.9,.55],[.9,.3],[.87,.29]],120),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.5){const a=Math.atan2(p.getZ(i),p.getX(i));p.setY(i,p.getY(i)+.1*Math.sin(a*9)+.06*Math.sin(a*5+1))}g.computeVertexNormals();return g})();
    const puff=[];for(let i=0;i<9;i++){const a=i/9*TAU;for(let j=0;j<4;j++)for(let q=0;q<6;q++){const b=q/6*TAU+j*.5,r=.1*(1-j/4);puff.push([new T.SphereGeometry(.07*(1-j*.18),8,6),mat4(Math.cos(a)*.66+Math.cos(b)*r,.72+j*.065,Math.sin(a)*.66+Math.sin(b)*r)])}}this.gPuff=fusion(puff);this.gCer=fusion([[G_BILLE,mat4(0,.84,0,0,0,0,.2)]]);
    /* fourchette géante : pointe des dents à l'origine, manche vers +x */
    const s=new T.Shape;s.moveTo(2.2,-.62);for(let i=0;i<4;i++){const z=-.62+i*.36;s.lineTo(1.6,z);s.lineTo(.12,z+.05);s.quadraticCurveTo(0,z+.09,.12,z+.13);s.lineTo(1.6,z+.17);if(i<3)s.quadraticCurveTo(1.78,z+.265,1.6,z+.36)}s.lineTo(2.2,.62);s.bezierCurveTo(3,.6,3,.16,3.8,.13);s.lineTo(9,.3);s.quadraticCurveTo(9.5,0,9,-.3);s.lineTo(3.8,-.13);s.bezierCurveTo(3,-.16,3,-.6,2.2,-.62);
    const gf=new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,curveSegments:14});gf.rotateX(T2);{const p=gf.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,p.getY(i)+(x<3?.55*Math.sin(clamp(x/3)*Math.PI)*-.5+x*.18:.54+(x-3)*.16))}gf.computeVertexNormals()}
    this.fourche=objet(gf,this.inox);this.fourche.visible=false;sc.add(this.fourche);this.mMie=new T.MeshStandardMaterial({color:0xd9a45c,roughness:.95});
    /* autour : tasse de thé, sucres, cuillère, miettes */
    this.deco=new T.Group;sc.add(this.deco);const tasse=new T.Group;tasse.add(objet(this.gAss,this.porc),objet(tourne([[.3,.12],[.62,.5],[.74,1],[.7,1],[.58,.5],[.28,.2],[0,.2]],64),this.porc),objet(new T.CylinderGeometry(.66,.66,.02,48),new T.MeshPhysicalMaterial({color:0x7a3208,roughness:.03,clearcoat:1,envMapIntensity:1}),0,.84,0));const an=objet(new T.TorusGeometry(.24,.06,10,28),this.porc,.86,.62,0);tasse.add(an);tasse.scale.setScalar(1.15);
    const cuil=objet(fusion([[G_BILLE,mat4(0,.12,0,0,0,0,.3,.07,.42)],[new T.CapsuleGeometry(.05,2.1,4,10),mat4(0,.12,1.45,T2)]]),this.inox),su=new T.Group;for(const[x,z,r]of[[0,0,.3],[.4,.16,1],[.12,.42,.1]]){const c=objet(G_CUBE,this.mat('#f2ece0'),x,.15,z);c.scale.setScalar(.3);c.rotation.y=r;su.add(c)}
    this.obj=[tasse,cuil,su];this.deco.add(...this.obj);const mi=new T.InstancedMesh(new T.DodecahedronGeometry(1),this.mMie,130);mi.castShadow=true;for(let i=0;i<130;i++)mi.setMatrixAt(i,mat4(rnd(11,-11),.03,rnd(6,-6),rnd(3),rnd(3),0,rnd(.06,.02)));mi.frustumCulled=false;sc.add(mi)},
  taille(){const X=V.W/2;this.obj[0].position.set(X-.7,0,V.zH+1.5);this.obj[1].position.set(-X+.2,0,V.zB-3);this.obj[1].rotation.y=.25;this.obj[2].position.set(-X+.6,0,V.zH+2.3)},
  siege(t,k){const g=new T.Group,c=new T.Group;c.position.y=.12;c.scale.setScalar(.92);g.add(objet(this.gAss,this.porc),objet(this.gLis,this.gl(t.c),0,.215,0),c);k%=4;
    if(k===0){c.add(objet(this.gDonut,this.pate,0,.3,0),objet(this.gIcing,this.gl(t.c),0,.3,0),objet(this.gSuc,this.vc,0,.32,0))}
    else if(k===1)c.add(objet(this.gCroute,this.pate),objet(this.gCreme,this.mat('#efdca6')),objet(this.gFruits,this.gl(t.c)),objet(this.gMenthe,this.mat('#2f7a35')));
    else if(k===2)c.add(objet(this.gGan,this.mat('#f3e6cf'),0,.46,0),objet(this.gMac,this.mat(t.c)),objet(this.gCol,this.mat(t.c),0,.58,0),objet(this.gCol,this.mat(t.c),0,.3,0));
    else c.add(objet(this.gBisc,this.pate),objet(this.gCoul,this.gl(t.c)),objet(this.gPuff,this.mat('#f6f0e4')),objet(this.gCer,this.gl(t.nom==='rouge'?'#f0ac08':'#b50d16')));return g},
  miettes(s,n=50){eclats(s.x,s.z,{geo:new T.DodecahedronGeometry(1),mat:this.mMie,n,ray:.8,v:[.8,3.4],vy:[1.5,4.5],t:[.03,.11],rebond:.3,vie:2.6});eclats(s.x,s.z,{geo:G_BILLE,mat:this.gl(s.t.c),n:n>>1,ray:.7,v:[.8,3],vy:[1.5,4],t:[.03,.09],rebond:.2,vie:2.4})},
  enleve(s,u){const f=this.fourche;if(!s.a){s.a=Math.atan2(s.z||.01,s.x||.01);if(Math.abs(Math.sin(s.a))>.55)s.a=Math.atan2(Math.sign(s.z||1)*.5,Math.sign(s.x||1));f.visible=true;son(1400,.9,.05,'sine',0,2300)}
    const vient=lisse(u/.34),pique=lisse((u-.38)/.07),part=Math.pow(clamp((u-.6)/.4),1.8),d=(1-vient)*13+part*20,y=lerp(2.1,.35,pique)+part*2.4,c=Math.cos(s.a),z=Math.sin(s.a),tr=u>.45&&u<.6?Math.sin(u*160)*.05:0;f.position.set(s.x+c*(d-.55)+tr,y,s.z+z*(d-.55));f.rotation.set(0,-s.a,lerp(.12,.02,pique));f.scale.setScalar(1.15);
    if(!s.n1&&pique>.9){s.n1=1;vent(.18,.6,600,0,1,'lowpass',160);son(2100,.7,.12,'triangle',0,1900);G.choc=.5;this.miettes(s)}if(pique>.9){s.g.position.set(s.x+c*part*20+tr,part*2.2,s.z+z*part*20)}if(u>=1){f.visible=false;s.g.visible=false}},
  casse(s,u){if(!s.n1){s.n1=1;SON.jus(1);SON.craque();this.miettes(s,80)}s.g.scale.set(s.r*(1+u*.2),s.r*Math.max(.001,1-u*2.5),s.r*(1+u*.2));if(u>.4)s.g.visible=false},
  image(){}};

/* ================= La Lune ================= */
MONDES.lune={cle:'lune',nom:'La Lune',places:['base','bases'],un:'une base',incl:13,emo:'👨‍🚀',siegeEmo:'🎯',c:'#a9c8ff',
  retrait:['Une soucoupe est en approche…','Les extraterrestres aspirent une base.'],
  monte(){const n=1024,F=nuage(n,4,7,.56,31),K=nuage(n,80,3,.7,33),h=new Float32Array(n*n),om=new Float32Array(n*n),r=graine(77);for(let i=0;i<h.length;i++)h[i]=F[i]*7+K[i]*.5;
    /* cratères de toutes tailles, raccordables */
    for(let c=0;c<190;c++){const R=c<5?n*(.05+r()*.05):4+Math.pow(r(),3)*46,cx=r()*n,cy=r()*n,m=Math.ceil(R*1.7);for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){const d=Math.hypot(i,j)/R;if(d>1.7)continue;const k=(Math.floor(cy+j)+n)%n*n+(Math.floor(cx+i)+n)%n,p=d<1?(d*d-1)*.9+.22*Math.pow(d,6):.22*Math.pow(1-(d-1)/.7,2);h[k]+=p*R*.34;if(d<1)om[k]+=(1-d)*.25}}
    const reg=matiere({n,h,force:.75,col(k,x,y,o){const v=clamp(.52+F[k]*.12+K[k]*.05-om[k]*.35+(h[k]>9?.04:0),.1,.9);o[0]=v*190;o[1]=v*188;o[2]=v*186},rug:()=>1});sol(varie(matStd(reg,{envMapIntensity:.1}),.3,.21),13,46,30);
    eclaire({ciel:0x9ab4e0,sol:0x3a3a40,hemi:.16,soleil:0xfff6e8,force:3.1,pos:[-11,10,-6],flou:1.5,env:(()=>{const c=ciel({haut:'#04060c',bas:'#0c1220',sol:'#6a6a6e',dens:0}),x=c.getContext('2d');for(let i=0;i<500;i++){x.fillStyle='rgba(255,255,255,'+rnd()+')';x.fillRect(rnd(1024),rnd(250),1.5,1.5)}let g=x.createRadialGradient(330,110,0,330,110,60);g.addColorStop(0,'#fff');g.addColorStop(.4,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(260,40,140,140);x.fillStyle='#4f8fd8';x.beginPath();x.arc(740,120,52,0,TAU);x.fill();return c})()});
    this.metal=new T.MeshStandardMaterial({color:0xb9bec6,metalness:.9,roughness:.32,envMapIntensity:1.6});this.noir=new T.MeshStandardMaterial({color:0x24272c,metalness:.5,roughness:.5});
    /* base d'atterrissage : plateau de métal peint, anneau de couleur, chevrons, feux */
    this.dessus=parTeinte(c=>{const t=peinte(1024,1024,(x,w)=>{const m=w/2;x.fillStyle='#8d939b';x.fillRect(0,0,w,w);x.translate(m,m);x.fillStyle=c;x.beginPath();x.arc(0,0,m*.9,0,TAU);x.arc(0,0,m*.62,0,TAU,true);x.fill();x.fillStyle='#e9e6dc';for(let i=0;i<8;i++){x.save();x.rotate(i*TAU/8);x.beginPath();x.moveTo(-34,-m*.68);x.lineTo(0,-m*.84);x.lineTo(34,-m*.68);x.lineTo(34,-m*.735);x.lineTo(0,-m*.895+m*.0);x.lineTo(-34,-m*.735);x.fill();x.restore()}
        x.strokeStyle='#e9e6dc';x.lineWidth=14;x.beginPath();x.arc(0,0,m*.6,0,TAU);x.stroke();x.fillStyle=c;for(let i=0;i<4;i++){x.save();x.rotate(i*T2);x.fillRect(-13,-m*.46,26,m*.34);x.restore()}x.strokeStyle='rgba(20,22,26,.55)';x.lineWidth=4;for(let i=0;i<8;i++){x.save();x.rotate((i+.5)*TAU/8);x.beginPath();x.moveTo(0,-m*.2);x.lineTo(0,-m);x.stroke();x.restore()}x.beginPath();x.arc(0,0,m*.2,0,TAU);x.stroke();
        x.setTransform(1,0,0,1,0,0);for(let i=0;i<900;i++){x.globalAlpha=rnd(.22);x.strokeStyle=Math.random()<.5?'#222':'#fff';x.lineWidth=rnd(2,.5);const a=rnd(w),b=rnd(w),g=rnd(TAU),l=rnd(40);x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(g)*l,b+Math.sin(g)*l);x.stroke()}for(let i=0;i<60;i++){const a=rnd(w),b=rnd(w),R=rnd(90,20),g=x.createRadialGradient(a,b,0,a,b,R);g.addColorStop(0,'rgba(150,146,140,.35)');g.addColorStop(1,'rgba(150,146,140,0)');x.globalAlpha=1;x.fillStyle=g;x.fillRect(a-R,b-R,2*R,2*R)}});return new T.MeshStandardMaterial({map:t,metalness:.25,roughness:.55,envMapIntensity:.7})});
    this.gPlat=new T.CircleGeometry(.97,72);this.gPlat.rotateX(-T2);this.gSocle=tourne([[1.12,0],[1.12,.1],[1.02,.27],[.96,.28]],8*9);const P=[];for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;P.push([G_CUBE,mat4(Math.cos(a)*1.12,.07,Math.sin(a)*1.12,0,-a,0,.24,.14,.2)])}this.gPieds=fusion(P);this.gFeux=fusion(Array.from({length:8},(_,i)=>{const a=(i+.5)*TAU/8;return[G_BILLE,mat4(Math.cos(a)*1.17,.17,Math.sin(a)*1.17,0,0,0,.06)]}));
    this.feu=parTeinte(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.1,roughness:.3}));
    /* rochers, traces de bottes, petit drapeau */
    const ro=new T.InstancedMesh(bossele(new T.IcosahedronGeometry(1,3),.2,1.7,3),new T.MeshStandardMaterial({color:0x77757a,roughness:1,envMapIntensity:.1}),46);ro.castShadow=ro.receiveShadow=true;ro.frustumCulled=false;for(let i=0;i<46;i++){const s=i<7?rnd(.4,.22):rnd(.13,.04);ro.setMatrixAt(i,mat4(rnd(11,-11),s*.3,i%2?rnd(-3.4,-6):rnd(6,4.1),rnd(3),rnd(3),0,s,s*.7,s))}sc.add(ro);
    const bt=peinte(64,128,(x,w,H)=>{x.fillStyle='rgba(28,27,30,.75)';x.beginPath();x.ellipse(32,40,24,36,0,0,TAU);x.fill();x.beginPath();x.ellipse(32,100,18,22,0,0,TAU);x.fill();x.fillStyle='rgba(170,168,166,.8)';for(let i=0;i<11;i++)if(i!==6)x.fillRect(12,8+i*10.5,40,3.4)}),mb=new T.MeshStandardMaterial({map:bt,transparent:true,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),pb=new T.InstancedMesh(new T.PlaneGeometry(.26,.52),mb,32);pb.receiveShadow=true;pb.frustumCulled=false;for(let i=0;i<32;i++){const L=i>>4,j=i&15,a=[.35,-.6,2.2,3.7][L],x=[-7,3,7,-2][L]+Math.sin(a)*j*.62,z=[3.5,4,-2,-3.5][L]-Math.cos(a)*j*.62;pb.setMatrixAt(i,new T.Matrix4().makeTranslation(x+(j%2?.17:-.17)*Math.cos(a),.012,z+(j%2?.17:-.17)*Math.sin(a)).multiply(new T.Matrix4().makeRotationY(-a)).multiply(new T.Matrix4().makeRotationX(-T2)))}sc.add(pb);
    /* la soucoupe et son rayon */
    const v=this.ovni=new T.Group;v.add(objet(tourne([[0,-.3],[.6,-.3],[1.2,-.12],[1.5,0],[1.46,.08],[1,.26],[.72,.34],[.66,.32]],80),this.metal));const an=objet(new T.TorusGeometry(.71,.06,10,60),this.noir,0,.34,0);an.rotation.x=T2;v.add(an);
    const vert=new T.MeshPhysicalMaterial({color:0x3f9a2c,roughness:.35,clearcoat:.5}),oe=new T.MeshPhysicalMaterial({color:0x050608,roughness:.04,clearcoat:1,envMapIntensity:2});for(const[x,z,s]of[[-.24,.06,1],[.25,-.02,.85]]){const e=new T.Group;const t=objet(G_BILLE,vert);t.scale.set(.2,.2,.23);e.add(t);for(const k of[-1,1]){const o=objet(G_BILLE,oe,k*.09,.1,.13);o.scale.set(.065,.06,.09);o.rotation.y=k*.5;const an=objet(new T.CylinderGeometry(.012,.012,.22,6),vert,k*.09,.24,-.06),b=objet(G_BILLE,vert,k*.12,.35,-.08);an.rotation.z=-k*.3;b.scale.setScalar(.04);e.add(o,an,b)}e.position.set(x,.38,z);e.scale.setScalar(s);v.add(e)}
    v.add(objet(new T.SphereGeometry(.68,40,20,0,TAU,0,T2),new T.MeshPhysicalMaterial({color:0xbfe6ff,transparent:true,opacity:.24,roughness:.02,clearcoat:1,envMapIntensity:2.4,depthWrite:false}),0,.32,0,0));this.lampes=Array.from({length:12},(_,i)=>{const a=i/12*TAU,m=new T.MeshStandardMaterial({color:0x332211,emissive:i%2?0xffb02a:0x58d0ff,emissiveIntensity:1}),l=objet(G_BILLE,m,Math.cos(a)*1.24,.17,Math.sin(a)*1.24,0);l.scale.setScalar(.085);v.add(l);return m});v.visible=false;sc.add(v);
    this.rayon=new T.Mesh(new T.CylinderGeometry(.6,2,4.6,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},a:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,a;void main(){float b=.6+.4*sin(u.y*26.+t*9.);gl_FragColor=vec4(vec3(.45,.85,1.)*b*.3*a*(.4+.6*u.y),1.);}'}));this.rayon.position.y=2.3;this.rayon.visible=false;sc.add(this.rayon);
    this.halo=new T.PointLight(0x8fdcff,0,9,1.5);sc.add(this.halo);this.mPous=new T.MeshStandardMaterial({color:0x9a9895,roughness:1})},
  taille(){},
  siege(t){const g=new T.Group;g.add(objet(this.gSocle,this.metal),objet(this.gPlat,this.dessus(t.c),0,.285,0),objet(this.gPieds,this.noir),objet(this.gFeux,this.feu(t.vif)));return g},
  poussiere(s,n=60){eclats(s.x,s.z,{geo:G_BILLE,mat:this.mPous,n,ray:1.1,v:[1,3.4],vy:[1,3.4],t:[.02,.08],g:3,vie:2.6,ombre:false})},
  enleve(s,u){const v=this.ovni,R=this.rayon;if(!s.dir){s.dir=s.x>0?1:-1;v.visible=true;for(let i=0;i<4;i++)son(420+i*60,1,.06,'sine',i*.35,620-i*30)}
    const vient=lisse(u/.3),part=Math.pow(clamp((u-.78)/.22),2),y=4.6;v.position.set(s.x+s.dir*((1-vient)*16-part*24),y+Math.sin(u*30)*.1+part*3,s.z-(1-vient)*3-part*5);v.rotation.set(0,u*9,0);v.rotation.z=s.dir*((1-vient)*-.3+part*.35);this.lampes.forEach((m,i)=>m.emissiveIntensity=((i+Math.floor(u*60))%3)?.25:2.2);
    const f=lisse((u-.3)/.07)*lisse((.8-u)/.05);R.visible=f>.01;R.material.uniforms.a.value=f;R.material.uniforms.t.value=u*20;R.position.set(s.x,2.3,s.z);this.halo.position.set(s.x,2,s.z);this.halo.intensity=f*5;if(!s.n1&&u>.3){s.n1=1;son(160,2,.22,'sawtooth',0,900);son(320,2,.12,'sine',0,1800);this.poussiere(s)}
    const m=lisse((u-.4)/.36);if(m>0){s.g.position.y=m*4;s.g.rotation.y+=.06;s.g.scale.setScalar(Math.max(.001,s.r*(1-m*.96)))}if(m>=1)s.g.visible=false;if(u>=1)v.visible=R.visible=false,this.halo.intensity=0},
  casse(s,u){if(!s.n1){s.n1=1;SON.boum(.8);SON.craque();this.poussiere(s,110);G.choc=.35}const q=lisse(u*1.6);s.g.position.y=-q*.75;s.g.rotation.x=q*.5;s.g.rotation.z=q*.3;if(u>.75)s.g.visible=false},
  image(){}};
