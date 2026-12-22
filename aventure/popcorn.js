/* Pop-corn géant : tout le monde est un grain de maïs dans une poêle en cuivre.
   On saute quand ça éclate, on se réfugie sur le beurre, on suit la poêle qu'on secoue, on attend sous le couvercle. */
'use strict';
jeu('popcorn',{nom:'Pop-corn géant',mot:'Vous êtes les grains de maïs dans une poêle brûlante : sautez quand ça éclate, réfugiez-vous sur le beurre, attendez sous le couvercle…',
  regles:['Tout le monde entre dans la poêle, où il veut. Le grand anneau se remplit : quand il est plein, on agit.','Ça éclate : saute à chaque POP. Beurre : va vite sur une plaquette avant que la poêle ne brûle.','On secoue la poêle : un pas à gauche, un pas à droite. Couvercle : accroche-toi, ça peut sauter à tout moment.','Cinq niveaux, environ quatre minutes, puis une nouvelle partie repart toute seule.'],
  bpm:92,pas:0,incl:8,zP:0,sansVoyants:1,sansReg:['couloirs'],fin:'À table !',compteur:null,finTxt:()=>'La poêle est pleine et tout le monde est bien grillé. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Saute quand ça éclate !',txt:'Le grand anneau se remplit, puis POP : saute à chaque éclat.',picto:'saute',n:7},
    {titre:'Vite, sur le beurre !',txt:'La poêle va brûler : mets-toi sur une plaquette, même à plusieurs.',picto:'refuge',n:8},
    {titre:'On secoue la poêle !',txt:'Fais un grand pas du côté de la flèche, à chaque coup.',picto:'droite',n:8},
    {titre:'Sous le couvercle !',txt:'Plus personne ne bouge… et dès que ça explose, saute !',picto:'statue',n:8},
    {titre:'Feu à fond !',txt:'Ça éclate, ça brûle et ça secoue sans arrêt.',picto:'saute',n:11}],
  monte(){const n=1024;this.temps={value:0};this.feu={value:0};
    /* fond de poêle : cuivre brossé en rond, martelé, taché par la cuisson */
    const g=nuage(n,5,6,.6,3),f=nuage(n,60,3,.7,5),h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,r=Math.hypot(x-n/2,y-n/2);h[k]=Math.sin(r*.95+g[k]*1.2)*.5+f[k]*.3+g[k]*2.4}
    const fond=matiere({n,h,force:.8,col(k,x,y,o){const r=Math.hypot(x-n/2,y-n/2)/(n/2);mel([148,74,40],[206,124,74],g[k]*.5+.5+f[k]*.15,o);const t=lisse((g[(k+9999)%(n*n)]-.1)*2)*.42+lisse((r-.72)*3)*.4;for(let j=0;j<3;j++)o[j]*=1-t*(.62+j*.12)},rug:k=>.3+g[k]*.16+f[k]*.07});
    for(const t of Object.values(fond))t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
    this.mFond=matStd(fond,{metalness:.55,envMapIntensity:.9});this.beurres={value:Array.from({length:6},()=>new T.Vector3(99,0,0))};
    /* chaleur : le cuivre rougeoie, sauf autour du beurre ; huile qui frémit */
    this.mFond.onBeforeCompile=s=>{Object.assign(s.uniforms,{tps:this.temps,feu:this.feu,be:this.beurres});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;').replace('#include <project_vertex>','#include <project_vertex>\nvMo=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMo;uniform float tps,feu;uniform vec3 be[6];float hq(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float Nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{float m0=1.;for(int i=0;i<6;i++)m0*=smoothstep(be[i].y*.95,be[i].y*1.25,length(vMo.xz-be[i].xz));diffuseColor.rgb*=1.-.93*clamp(feu*1.7,0.,1.)*m0;}`).replace('#include <emissivemap_fragment>',`{float q=Nq(vMo.xz*.9+tps*.25)*.6+Nq(vMo.xz*2.3-tps*.4)*.4;float m=1.;for(int i=0;i<6;i++)m*=smoothstep(be[i].y*.95,be[i].y*1.25,length(vMo.xz-be[i].xz));
 totalEmissiveRadiance+=mix(vec3(.42,.004,.0),vec3(.95,.045,.0),smoothstep(.5,.85,q))*feu*(.4+q)*m;}`)};
    this.poele=new T.Group();sc.add(this.poele);
    this.mCuivre=new T.MeshStandardMaterial({color:0xc97a48,metalness:.9,roughness:.24,envMapIntensity:1.1});this.mInox=new T.MeshStandardMaterial({color:0xd8dbdd,metalness:.95,roughness:.2,side:T.DoubleSide});
    /* cuisinière : pierre noire tachetée et grille de fonte */
    {const m=512,a=nuage(m,40,3,.7,8),b=nuage(m,5,4,.5,9);this.plan=sol(matStd(matiere({n:m,h:a,force:.15,col(k,x,y,o){const v=a[k]>.42?92:a[k]<-.5?16:34+b[k]*9;o[0]=v;o[1]=v+1;o[2]=v+4},rug:k=>.22}),{envMapIntensity:.7}),6,60,34,-.9);this.mFonte=new T.MeshStandardMaterial({color:0x17181a,roughness:.55,metalness:.4})}
    this.sol=eclaire({ciel:0xfff0dc,sol:0x7a4a2c,hemi:.5,soleil:0xffecd0,force:2.1,pos:[-7,14,-6],env:ciel({haut:'#cfd6dc',bas:'#fff1da',sol:'#5a4434',dens:.7,nuages:'#fff8ea',soleil:[.3,.24,.12,'#fff4d8']})});
    this.dessous=new T.PointLight(0xff5a1a,0,16,1.6);this.dessous.position.set(0,1.5,0);sc.add(this.dessous);
    /* pop-corn : plusieurs lobes gonflés, cœur doré, et grains crus */
    this.gPop=[1,2,3].map(s=>{const r=graine(s*31),L=[];const N=9;for(let i=0;i<N;i++){const y=1-(i+.5)/N*1.7,a=i*2.4+r(),q=Math.sqrt(Math.max(0,1-y*y)),z=.34+r()*.2,b=bossele(new T.IcosahedronGeometry(1,1),.2,2.4,s*7+i*3);const col=new Float32Array(b.attributes.position.count*3),p=b.attributes.position;for(let k=0;k<p.count;k++){const l=Math.hypot(p.getX(k),p.getY(k),p.getZ(k)),t=clamp((1.02-l)*3.2);_c.setRGB(lerp(.93,.86,t),lerp(.86,.56,t),lerp(.7,.18,t));_c.toArray(col,k*3)}b.setAttribute('color',new T.BufferAttribute(col,3));L.push([b,mat4(Math.cos(a)*q*.5,y*.42,Math.sin(a)*q*.5,r()*6,r()*6,0,z)])}L.push([new T.IcosahedronGeometry(.4,1),mat4(0,-.35,0),0xa85a12]);return fusion(L)});
    this.mPop=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,envMapIntensity:.55});
    this.gGrain=(()=>{const g=new T.SphereGeometry(1,16,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i)*(.82+.28*y),y*1.1,p.getZ(i)*(.6+.14*y))}g.computeVertexNormals();return g})();this.mGrain=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.25,clearcoat:.8,envMapIntensity:.7});this.cGrain=[0xe08a12,0xd2750a,0xeda32a,0xc06408];
    /* grains au fond, et pop-corn qui s'accumule au bord */
    const NG=230;this.grains=new T.InstancedMesh(this.gGrain,this.mGrain,NG);this.grains.castShadow=this.grains.receiveShadow=true;this.grains.frustumCulled=false;this.pg=Array.from({length:NG},(_,i)=>{const a=rnd(TAU),r=Math.sqrt(rnd())*.93;this.grains.setColorAt(i,_c.set(un(this.cGrain)));return{x:Math.cos(a)*r,z:Math.sin(a)*r,r:rnd(TAU),v:0,y:0,vx:0,vz:0}});this.poele.add(this.grains);
    this.tas=this.gPop.map((g,i)=>{const m=new T.InstancedMesh(g,this.mPop,120);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.poele.add(m);return m});this.pt=Array.from({length:360},(_,i)=>{const a=rnd(TAU),k=i/360;return[a,.93-rnd(.05)-.17*k*rnd(1.1,.5),rnd(TAU),rnd(TAU),rnd(.5,.34),rnd(.25)]});
    /* bulles d'huile */
    this.bu=new T.InstancedMesh(new T.SphereGeometry(1,14,8,0,TAU,0,Math.PI/2),new T.MeshPhysicalMaterial({color:0xffe2a0,transparent:true,opacity:.38,roughness:.04,envMapIntensity:2,depthWrite:false}),150);this.bu.frustumCulled=false;this.pb=Array.from({length:150},()=>[rnd(TAU),Math.sqrt(rnd())*.94,rnd(),rnd(1.6,.5)]);this.poele.add(this.bu);
    this.mBeurre=new T.MeshPhysicalMaterial({color:0xe9b638,roughness:.3,clearcoat:.5,envMapIntensity:.6});this.mFondu=new T.MeshPhysicalMaterial({color:0xe9a820,roughness:.05,transparent:true,opacity:.62,clearcoat:1,depthWrite:false});
    /* grand anneau de compte à rebours sur le rebord */
    this.mAn=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},a:{value:0},c:{value:new T.Color}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 u;uniform float k,a;uniform vec3 c;void main(){float r=length(u),w=fwidth(r)*1.2,an=atan(u.x,u.y)/6.2832;an=an<0.?an+1.:an;float g=smoothstep(.935-w,.935,r)*(1.-smoothstep(.985-w,.985,r)),f=smoothstep(.922-w,.922,r)*(1.-smoothstep(1.-w,1.,r)),p=step(an,k);gl_FragColor=vec4(mix(vec3(.03,.02,.02),mix(vec3(1.),c,.95),g*p+g*(1.-p)*.25),f*a*.9);
        #include <encodings_fragment>
        }`});
    this.couv=null;this.cote=0;this.nuit=0},
  debut(){this.dec0();this.cote=this.cx=0;this.feu.value=0;this.fCible=0;this.couvY=1;this.plein=0;for(const v of this.beurres.value)v.set(99,0,0);for(const b of this.be||[]){this.poele.remove(b);libere(b)}this.be=[]},taille(){this.dec0()},
  /* la poêle remplit l'image carrée ; elle est entière si l'image est large */
  dec0(){for(const o of this.fixe||[]){this.poele.remove(o);sc.remove(o);libere(o)}this.fixe=[];const R=this.R=5.35*Math.min(1,V.W/10)+.0,add=(g,m,x,y,z,p=this.poele)=>{const o=objet(g,m,x,y,z);o.userData.propre=1;p.add(o);this.fixe.push(o);return o};
    const c=new T.Mesh(new T.CircleGeometry(R,96),this.mFond);c.rotation.x=-Math.PI/2;c.receiveShadow=true;c.userData.propre=1;this.poele.add(c);this.fixe.push(c);const P=[[0,0],[.1,.02],[.24,.14],[.36,.5],[.42,.9],[.5,.96],[.58,.9],[.5,.4],[.36,-.1],[-.6,-.25]].map(([x,y])=>new T.Vector2(R+x,y));const b=add(new T.LatheGeometry(P,128),this.mCuivre2=this.mCuivre2||Object.assign(this.mCuivre.clone(),{side:T.DoubleSide}),0,0,0);
    if(V.W>12){const m=add(new T.BoxGeometry(7,.3,.95),this.mFonte,R+4,.75,-1.2);m.rotation.y=.18;for(const z of[-.2,.2]){const r=add(new T.SphereGeometry(.13,16,12),this.mInox,R+1.05,.93,-1.2+z-.05);r.scale.y=.5}for(const a of[0,1,2,3])for(const s of[-1,1]){const g=add(new T.BoxGeometry(.3,.35,16),this.mFonte,s*(R*.55+a*2),-.62,0,sc)}
      const f=this.gGrain;for(let i=0;i<34;i++){const o=objet(f,this.mGrainS=this.mGrainS||new T.MeshPhysicalMaterial({color:0xdf8a14,roughness:.25,clearcoat:.8}),-R-1.2-rnd(2.2),-.75,rnd(3.6,-1));o.rotation.set(Math.PI/2,rnd(TAU),rnd(TAU));o.scale.setScalar(.2);sc.add(o);this.fixe.push(o)}}
    const a=new T.Mesh(new T.PlaneGeometry(2,2),this.mAn);a.rotation.x=-Math.PI/2;a.position.y=.06;a.scale.setScalar(R*.93);a.renderOrder=4;a.userData.propre=1;this.poele.add(a);this.fixe.push(a);
    /* couvercle de verre cerclé d'inox */
    const k=this.couv=new T.Group();const v=new T.Mesh(new T.SphereGeometry(R*1.9,64,16,0,TAU,0,.56),this.mVerre=this.mVerre||new T.MeshPhysicalMaterial({color:0x9fb4bd,transparent:true,opacity:.3,roughness:.04,envMapIntensity:1.6,depthWrite:false}));v.position.y=-R*1.9*Math.cos(.56);v.userData.propre=1;const an=objet(new T.TorusGeometry(R*1.9*Math.sin(.56),.17,14,110),this.mInox);an.rotation.x=Math.PI/2;an.userData.propre=1;const bo=objet(new T.CylinderGeometry(.5,.38,.5,36),this.mCuivre,0,R*1.9*(1-Math.cos(.56))+.2,0);bo.userData.propre=1;k.add(v,an,bo);k.children.forEach(o=>o.renderOrder=6);sc.add(k);this.fixe.push(k)},
  motifs:[
    {niv:1,p:2,f(b,lv){J.pops(b,lv>1?[0,1,2,3]:[0,2]);return lv>1?6:5}},
    {niv:1,p:1.2,f(b,lv){J.pops(b,[0,1,2]);return 5}},
    {niv:2,p:2.2,f(b){J.beurre(b+3);return 10}},
    {niv:3,p:2,f(b,lv){const s=un([-1,1]);[s,-s,s,lv>4?s:-s].forEach((c,i)=>J.secoue(b+i*2,c,i));return 9}},
    {niv:4,p:1.8,f(b){J.sousCouvercle(b);return 14}},
    {niv:5,p:1.5,f(b){J.pops(b,[0,1,2,3,4,5,6,7]);return 10}}],
  pops(b,L){L.forEach((q,i)=>ev({b:b+q,picto:'saute',an:i?L[i]-L[i-1]:4,verbe:i?'':'POP ! Saute !',sous:i?'':L.length+' fois de suite',tient:i?0:L[L.length-1]+.35,action(){J.eclate(26,1)}}))},
  eclate(n,k){for(let i=0;i<Math.min(6,Math.ceil(n/5));i++)son(rnd(560,360),.07,.3*k,'sine',i*.022,rnd(1200,800));SON.pop(k);G.choc=.7*k;this.feuB=.5;this.plein=Math.min(1,this.plein+.0035*n/10);
    for(let i=0;i<3;i++)gerbe({geo:this.gPop[i],mat:this.mPop,n:Math.ceil(n/3),ray:this.R*.75,v:[.3,2.4],vy:[5,9.5],t:[.24,.44],vie:2,rebond:.32,y0:.2,g:17,d:G.D+V.zP,init:p=>{const l=Math.hypot(p.x,p.z);if(l>.1){p.vx=p.x/l*rnd(2.6,.4);p.vz=p.z/l*rnd(2.6,.4)}}});
    for(const p of this.pg)if(Math.random()<.7){p.v=rnd(5.5,2);p.vx=rnd(.25,-.25);p.vz=rnd(.25,-.25)}},
  beurre(b){ev({b,tard:5,picto:'refuge',an:4,verbe:'Sur le beurre !',sous:'La poêle va brûler !',annonce:5.4,tient:3.4,reste:7,
      cree(e){const N=G.lvP>4?3:4,r=Math.min(1.35,this_R()*.27),a0=rnd(TAU);e.L=[];for(let i=0;i<N;i++){const a=a0+i/N*TAU+rnd(.3,-.3),q=J.R*rnd(.6,.5),x=Math.cos(a)*q,z=Math.sin(a)*q,g=new T.Group();const c=r*.86,s=new T.Shape(),w=c,k=.18;s.moveTo(-w+k,-w*.72);s.lineTo(w-k,-w*.72);s.quadraticCurveTo(w,-w*.72,w,-w*.72+k);s.lineTo(w,w*.72-k);s.quadraticCurveTo(w,w*.72,w-k,w*.72);s.lineTo(-w+k,w*.72);s.quadraticCurveTo(-w,w*.72,-w,w*.72-k);s.lineTo(-w,-w*.72+k);s.quadraticCurveTo(-w,-w*.72,-w+k,-w*.72);
          const m=objet(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.09,bevelThickness:.08,bevelSegments:4}),J.mBeurre,0,.1,0);m.rotation.x=-Math.PI/2;m.userData.propre=1;const f=new T.Mesh(new T.ShapeGeometry(forme(contour(60,.12),r*1.28,r*1.12)),J.mFondu);f.rotation.x=-Math.PI/2;f.position.y=.03;f.userData.propre=1;f.renderOrder=1;g.add(f,m);g.position.set(x,0,z);g.rotation.y=rnd(.5,-.5);g.userData.r=r;J.poele.add(g);J.be.push(g);e.L.push(g);J.beurres.value[i].set(x,r*1.1,z)}},
      maj(e){const t=G.beat-b;if(!e.L)return;const k=lisse((t+5)*1.3)*(1-lisse((t-3.6)*1.2));for(const g of e.L){g.scale.setScalar(Math.max(.001,k));g.children[0].scale.setScalar(1+.12*clamp((t+3)/6))}if(t>-3.4&&t<3.5)J.fCible=t<0?.22+.3*(t+3.4)/3.4:1.15;if(t>4.6&&!e.f){e.f=1;for(const g of e.L){J.poele.remove(g);libere(g)}J.be=J.be.filter(g=>!e.L.includes(g));for(const v of J.beurres.value)v.set(99,0,0)}},
      action(){vent(3.2,.42,4200,0,.5,'highpass',null,.15);SON.boum(.5);G.choc=.6}})},
  secoue(b,s,i){ev({b,picto:s<0?'gauche':'droite',coul:'#53c6ff',an:i?2:4,verbe:s<0?'Un pas à gauche !':'Un pas à droite !',annonce:i?1.7:5,action(){J.cote=s;vent(.5,.4,900,0,.8,'bandpass',300,.08);for(let k=0;k<12;k++)vent(.03,.14,rnd(5000,2500),rnd(.3),2);for(const p of J.pg){p.vx=s*rnd(1.1,.5);p.v=rnd(2)}}})},
  sousCouvercle(b){const l=un([5,6,7,8]);ev({b,picto:'statue',an:4,verbe:'Plus un geste…',sous:'Le couvercle peut sauter à tout moment',tient:l-.1,reste:l+3,maj(e){const t=G.beat-b;if(t>-2&&t<l)J.couvCible=0;if(t>0&&t<l&&Math.random()<.02*t){SON.pop(.35);G.choc=.12;for(const p of J.pg)if(Math.random()<.05)p.v=2.5}},action(){son(1250,1.2,.12,'triangle');son(1870,.9,.08,'sine');vent(.2,.3,2500)}});
    ev({b:b+l,picto:'saute',coul:'#ffb12e',verbe:'POP ! Saute !',annonce:.01,tient:3.4,action(){SON.boum(.8);J.eclate(110,1.2);G.choc=2.2}});for(const q of[1,2,3])ev({b:b+l+q,an:1,picto:'saute',verbe:'',action(){J.eclate(26,.9)}})},
  bravo(){this.eclate(150,1)},
  image(dt){this.temps.value+=dt;this.fCible=this.fCible||0;this.feuB=(this.feuB||0)*Math.exp(-dt*5);this.feu.value+=(this.fCible+.03+this.feuB*.12-this.feu.value)*Math.min(1,dt*(this.fCible>.5?9:2.6));this.fCible*=Math.exp(-dt*6);this.dessous.intensity=this.feu.value*2.2;
    this.cx+=(this.cote*Math.min(.75,V.W*.06)-this.cx)*Math.min(1,dt*7);this.cote*=Math.exp(-dt*1.1);this.poele.position.x=this.cx;this.poele.rotation.y=-this.cx*.05;
    const cc=this.couvCible==null?1:0;this.couvCible=null;this.couvY+=(cc-this.couvY)*Math.min(1,dt*(cc?9:5));const y=this.couvY;this.couv.visible=y<.97;this.couv.position.set(this.cx+y*y*13,.8+y*6,-y*5);this.sol.intensity=2.1*(1-.62*(1-y));this.couv.rotation.z=y*-.5;if(y<.1&&G.choc>.05)this.couv.position.y+=G.choc*.2;
    const R=this.R;this.pg.forEach((p,i)=>{if(p.v||p.y>0){p.y+=p.v*dt;p.v-=17*dt;if(p.y<=0){p.y=0;p.v=0}}p.x+=p.vx*dt;p.z+=p.vz*dt;const k=Math.exp(-dt*(p.y>0?.5:3.5));p.vx*=k;p.vz*=k;const l=Math.hypot(p.x,p.z);if(l>.94){p.x*=.94/l;p.z*=.94/l}if(p.y>0)p.r+=dt*7;_e.set(Math.PI/2+p.y*2,p.r,p.r*.7);this.grains.setMatrixAt(i,_m.compose(_p.set(p.x*R,.13+p.y,p.z*R),_q.setFromEuler(_e),_s.setScalar(.2)))});this.grains.instanceMatrix.needsUpdate=true;
    const pl=Math.max(this.plein,G.ph==='demo'?.5:.12)*360;this.pt.forEach((p,i)=>{const s=p[4]*lisse(pl-i);_e.set(p[2],p[3],0);this.tas[i%3].setMatrixAt(i/3|0,_m.compose(_p.set(Math.cos(p[0])*p[1]*R,.2+p[5],Math.sin(p[0])*p[1]*R),_q.setFromEuler(_e),_s.setScalar(Math.max(.0001,s))))});for(const t of this.tas)t.instanceMatrix.needsUpdate=true;
    this.pb.forEach((p,i)=>{p[2]+=dt*p[3]*(1+this.feu.value*2);if(p[2]>1){p[2]=0;p[0]=rnd(TAU);p[1]=Math.sqrt(rnd())*.94}const s=(p[2]<.92?Math.sqrt(p[2]):0)*.11*p[3];this.bu.setMatrixAt(i,_m.compose(_p.set(Math.cos(p[0])*p[1]*R,.02,Math.sin(p[0])*p[1]*R),_q.identity(),_s.setScalar(s)))});this.bu.instanceMatrix.needsUpdate=true;
    const e=G.ev.find(e=>e.an&&(!e.passe||e.tient&&G.beat<e.b+Math.min(e.tient,.35))&&e.b-G.beat<e.an+.05),U=this.mAn.uniforms;if(e&&G.ph==='jeu'){U.c.value.set(e.coul||COUL[e.picto]);U.k.value=clamp(1-(e.b-G.beat)/e.an);U.a.value+=(1-U.a.value)*.3}else U.a.value*=.85},
  /* cuisine funk : basse ronde, cocottes, claquements */
  musique(s,m,a,d,lv){const A=[[41,60,63,68],[41,60,63,68],[46,62,65,68],[39,58,63,67]][m&3],B=[0,,,0,,,12,,0,,10,,7,,5,][s];if(B!=null)INS.basse(a,A[0]+B-(B===12?0:0),d*1.5,.5);if(s%4===0)INS.pied(a,s?.75:.9);if(s===4||s===12)INS.caisse(a,.36);INS.char(a,s%4===2?.12:.045,s%4===2?.07:.03);
    if([3,6,11,14].includes(s))for(const n of A.slice(1))osc(mus,a,HZ(n+12),.09,.06,'square',null,1);const R=[80,,77,75,,72,,,75,,77,,80,,,][s];if((m&7)>3&&R)INS.bois(a,R+(m&1?-3:0),.17)}});
const this_R=()=>J.R;
