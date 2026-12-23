/* Tempête à bord : le pont d'un grand voilier dans la tempête. Rien ne défile : c'est la mer qui bouscule tout.
   Mât qui roule (et qui revient), tonneaux, déferlantes par la gauche ou la droite, coups de roulis, tentacules. */
'use strict';
jeu('tempete',{nom:'Tempête à bord',mot:'Le bateau tangue sous l’orage : saute le mât qui roule, fuis les déferlantes, tiens bon sur un pied, et gare aux tentacules.',
  regles:['Tout le monde est sur le pont, chacun dans sa case en pointillé, face au haut de l’image.','Le mât roule vers vous, puis revient dans l’autre sens : saute deux fois.','Déferlante : cours du côté vert avant que la vague ne balaie le côté rouge. Tentacule : quitte le couloir rouge.','Coup de roulis : tiens sur un pied jusqu’au bout. Cinq niveaux, environ quatre minutes, puis tout repart seul.'],
  bpm:82,pas:0,incl:15,LVmax:3.9,fin:'Arrivés à bon port !',compteur:null,finTxt:()=>'Le bateau a tenu, l’équipage aussi. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Saute le mât !',txt:'Il roule vers toi, puis il revient de l’autre côté : saute deux fois.',picto:'saute',n:6},
    {titre:'Fuis la déferlante !',txt:'Une vague balaie la moitié rouge du pont : cours du côté vert.',picto:'droite',n:8},
    {titre:'Tiens bon !',txt:'Le bateau se couche sur le côté : tiens sur un pied jusqu’au bout.',picto:'pied',n:8},
    {titre:'Le monstre attaque !',txt:'Un tentacule va s’abattre : quitte vite le couloir rouge.',picto:'bouge',n:9},
    {titre:'Le cœur de la tempête !',txt:'Mât, vagues, roulis et tentacules : tout arrive à la suite.',picto:'saute',n:11}],
  monte(){const n=1024;this.temps={value:0};
    {/* pont de teck mouillé, joints de goudron, clous */const C=rectangles(n,2,14,3,.37),g=nuage(n,5,5,.6,2),f=nuage(n,90,3,.7,4),h=new Float32Array(n*n),v=new Float32Array(n*n);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,i=C.I[k];v[k]=Math.sin(y*.35+g[k]*7+i*5)*.4+f[((y*3+i*57)%n)*n+(x>>4)]*.9;h[k]=lisse(C.B[k]*42)*5+v[k]*.7}
      this.pont=varie(matStd(matiere({n,h,force:.9,col(k,x,y,o){const p=C.P[C.I[k]];mel([64,42,26],[122,86,55],v[k]*.3+.3+p[2]*.45,o);const b=lisse(C.B[k]*46);for(let j=0;j<3;j++)o[j]=o[j]*(.12+.88*b)},rug:(k)=>clamp(.34+g[k]*.35+v[k]*.08,.1,.75)}),{envMapIntensity:.85}),.35,.21)}
    this.mBois=matStd({map:this.pont.map,normalMap:this.pont.normalMap},{roughness:.55,color:0xb99872,envMapIntensity:.5});
    this.mMat=new T.MeshStandardMaterial({map:peinte(256,1024,(c,w,h)=>{c.fillStyle='#8a5e34';c.fillRect(0,0,w,h);for(let i=0;i<700;i++){c.globalAlpha=rnd(.3,.05);c.fillStyle=un(['#4a2c14','#c29058','#6a4222']);c.fillRect(rnd(w),rnd(h),rnd(3,1),rnd(420,40))}c.globalAlpha=1}),roughness:.4,envMapIntensity:.6});
    this.mFer=new T.MeshStandardMaterial({color:0x3a3d42,metalness:.8,roughness:.4});this.mCorde=new T.MeshStandardMaterial({color:0xb08d58,roughness:.9});this.mRouge=new T.MeshStandardMaterial({color:0xb5231d,roughness:.4});this.mBlanc=new T.MeshStandardMaterial({color:0xe9e4d6,roughness:.6});
    this.soleil=eclaire({ciel:0x9db8d6,sol:0x2a2c30,hemi:.62,soleil:0xcfe0f6,force:1.55,pos:[-7,13,-7],env:ciel({haut:'#39485c',bas:'#93a3b0',sol:'#1b2a33',nuages:'#aebac6',dens:.62,soleil:[.3,.3,.1,'#cfdbe6']})});
    this.mer=new T.Mesh(new T.PlaneGeometry(60,40),ocean(this.temps,'#04161f','#10424d'));this.mer.rotation.x=-Math.PI/2;this.mer.position.y=-2.4;sc.add(this.mer);
    /* une lanterne chaude à chaque bord */
    this.lampes=[-1,1].map(s=>{const l=new T.PointLight(0xffa24a,14,9,2);l.position.set(s*4,1.6,-3);sc.add(l);return l});
    /* cases des joueurs : des points de corde cousus dans le pont */
    this.cases={relief:new T.CapsuleGeometry(.05,.3,6,14).rotateZ(Math.PI/2),matiere:this.mCorde};
    this.bateau=new T.Group();sc.add(this.bateau);
    /* zones au sol : hachures rouges, bord vert */
    this.mZone=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.temps,a:{value:0},x0:{value:0},s:{value:1},l:{value:4},lar:{value:2},mode:{value:0}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;uniform float t,a,x0,s,l,lar,mode;void main(){float x=(w.x-x0)*s,d=mode>.5?lar-abs(w.x-x0):x;float h=smoothstep(.46,.5,abs(fract((w.x+w.z)*.62-t*.35)-.5)+.23);vec4 c=vec4(0.);if(d>0.)c=vec4(.86,.05,.03,mix(.3,.66,h)+.3*(1.-smoothstep(.08,.14,d)));else if(mode<.5&&d>-l&&d<-.12)c=vec4(.05,.75,.28,.17+.75*(1.-smoothstep(.1,.16,min(-d-.12,min(l+d,1e3)))));gl_FragColor=vec4(c.rgb,c.a*a);
      #include <encodings_fragment>
      }`});this.zone=new T.Mesh(new T.PlaneGeometry(30,30),this.mZone);this.zone.rotation.x=-Math.PI/2;this.zone.position.y=.05;this.zone.renderOrder=2;sc.add(this.zone);
    /* déferlante : nappe d'eau dont le front avance puis se retire */
    this.mVague=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.temps,f:{value:-20},s:{value:1},e:{value:0}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;uniform float t,f,s,e;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
       float F(vec2 p){float r=0.,a=.5;for(int i=0;i<5;i++){r+=a*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}
       void main(){float x=w.x*s;vec2 p=vec2(x-f*.7,w.z);float bord=f+(F(vec2(w.z*.7,t*.6))-.5)*2.2+(F(vec2(w.z*2.6,x*.4+t))-.5)*.7,d=x-bord;if(d<0.)discard;
        vec2 q=p*vec2(.55,1.1)+vec2(F(p*.8+t*.3),F(p*.7-t*.25))*1.6;float r=F(q*1.5),fil=1.-smoothstep(.0,.16,abs(r-.47));float ec=smoothstep(1.7,.1,d)*(.45+.85*F(p*4.))+fil*.62*smoothstep(9.,1.,d)+smoothstep(.55,.8,F(p*2.2+t*.2))*.5;ec=clamp(ec,0.,1.);
        float g=F(q+vec2(.06,0.))-F(q-vec2(.06,0.)),k=F(q+vec2(0.,.06))-F(q-vec2(0.,.06));vec3 c=mix(vec3(.01,.09,.11),vec3(.05,.27,.29),r*1.3)+max(0.,g*1.7+k)*vec3(.5,.62,.66);c=mix(c,vec3(.86,.92,.94),ec);gl_FragColor=vec4(c,smoothstep(0.,.12,d)*mix(.88,.97,ec)*e);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`});this.vague=new T.Mesh(new T.PlaneGeometry(40,34),this.mVague);this.vague.rotation.x=-Math.PI/2;this.vague.position.y=.5;this.vague.renderOrder=3;sc.add(this.vague);
    this.gGoutte=new T.SphereGeometry(1,8,6);this.mGoutte=new T.MeshStandardMaterial({color:0xdfeaf0,roughness:.1,transparent:true,opacity:.8,envMapIntensity:1.4});
    this.gBois=new T.BoxGeometry(1,.16,.22);
    /* pluie : traits fins et ronds d'impact sur le pont */
    {const N=420,g=new T.CylinderGeometry(.008,.008,1.1,4);this.pluie=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xb9cad8,transparent:true,opacity:.34,depthWrite:false}),N);this.pluie.frustumCulled=false;this.pl=Array.from({length:N},()=>[rnd(1),rnd(1),rnd(1)]);sc.add(this.pluie);
      this.ronds=new T.InstancedMesh(new T.RingGeometry(.82,1,18).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xcfdde6,transparent:true,opacity:.3,depthWrite:false}),170);this.ronds.frustumCulled=false;this.rp=Array.from({length:170},()=>[rnd(),rnd(),rnd()]);sc.add(this.ronds)}
    /* tentacule : tube effilé, dessus moucheté violet sombre, ventouses claires dessous */
    {const mt=peinte(256,1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#5a1f33');g.addColorStop(.25,'#8a3346');g.addColorStop(.5,'#5a1f33');g.addColorStop(.75,'#d9a596');g.addColorStop(1,'#5a1f33');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const x=rnd(w*.6,-w*.1);c.globalAlpha=rnd(.5,.1);c.fillStyle=un(['#2c0c1c','#b8596a','#3d1226','#d98a86']);c.beginPath();c.ellipse((x+w)%w,rnd(h),rnd(7,1),rnd(7,1),0,0,TAU);c.fill()}},1);
      this.mTent=new T.MeshPhysicalMaterial({map:mt,roughness:.22,clearcoat:.8,clearcoatRoughness:.2,envMapIntensity:.8});this.mVent=new T.MeshPhysicalMaterial({color:0xe7bfae,roughness:.3,clearcoat:.6})}},
  /* le pont, ses bords et ses accessoires fixes */
  debut(){this.roulis=0;this.rv=0;this.eclair=0;this.mZone.uniforms.a.value=0;this.mVague.uniforms.e.value=0;this.pont0()},taille(){this.pont0()},
  pont0(){const B=this.bateau;while(B.children.length){const c=B.children[0];B.remove(c);libere(c)}const L=this.L=Math.max(V.W*.5-.35,V.n*V.LV/2+.15),add=(g,m,x,y,z)=>{const o=objet(g,m,x,y,z);o.userData.propre=1;B.add(o);return o};
    const p=new T.Mesh(new T.PlaneGeometry(2*L,32),this.pont);p.rotation.x=-Math.PI/2;p.receiveShadow=true;p.userData.propre=1;const u=p.geometry.attributes.uv,q=p.geometry.attributes.position;/* lames dans la longueur du bateau */for(let i=0;i<u.count;i++)u.setXY(i,q.getY(i)/7,q.getX(i)/7);B.add(p);
    for(const s of[-1,1]){add(new T.BoxGeometry(.34,.16,32),this.mMat,s*(L+.05),.75,0);add(new T.BoxGeometry(.16,1.6,32),this.mBois,s*(L+.05),-.1,0);for(let z=-10;z<9;z+=1.5)add(new T.CylinderGeometry(.07,.1,.7,12),this.mMat,s*(L-.08),.35,z);
      /* glènes de cordage, bouée, lanterne */
      const cx=s*(L-.75);if(V.W/2-V.n*V.LV/2>1){for(let k=0;k<4;k++){const c=add(new T.TorusGeometry(.5-k*.1,.055,10,40),this.mCorde,cx,.06+k*.012,s*1.5-1);c.rotation.x=-Math.PI/2}
        for(let k=0;k<8;k++){const b=add(new T.TorusGeometry(.42,.13,14,10,TAU/8),k%2?this.mBlanc:this.mRouge,cx,.16,-3.4*s-.6);b.rotation.set(-Math.PI/2,0,k*TAU/8)}
        const c=add(new T.BoxGeometry(1,.8,1.2),this.mBois,cx,.4,s>0?-3.6:3.1);c.rotation.y=.12*s;for(const z of[-.45,.45]){const e=add(new T.BoxGeometry(1.04,.84,.09),this.mFer,cx,.41,(s>0?-3.6:3.1)+z);e.rotation.y=.12*s}}
      const la=add(new T.SphereGeometry(.17,18,14),this.mLampe=this.mLampe||new T.MeshBasicMaterial({color:0xffd9a0}),s*(L+.05),1.15,-2.9);add(new T.CylinderGeometry(.1,.2,.12,16),this.mLaiton=this.mLaiton||new T.MeshStandardMaterial({color:0xc9983f,metalness:.9,roughness:.3}),s*(L+.05),1.36,-2.9);this.lampes[s<0?0:1].position.set(s*(L-.2),1.5,-2.9)}},
  motifs:[
    {niv:1,p:2,f(b,lv){J.mat(b);return lv>2?6:7}},
    {niv:1,p:1.4,min:2,f(b,lv){J.tonneau(b,ent(V.n));return 4}},
    {niv:2,p:2.1,f(b,lv){J.deferle(b+2,un([-1,1]));return 7}},
    {niv:3,p:1.4,f(b){J.roule(b+1);return 9}},
    {niv:4,p:2,min:2,f(b,lv){J.tentacule(b+1,ent(V.n));return 5}},
    {niv:5,p:1.4,min:2,f(b){const s=un([-1,1]);J.deferle(b+2,s);J.deferle(b+7,-s);return 11}}],
  /* le mât : passe sous les pieds au temps b vers le bas, puis revient au temps b+4 */
  mat(b){const g=new T.Group(),r=.4,c=objet(new T.CylinderGeometry(r,r,1,36),this.mMat);
    const vit=2.1,z=B=>{const t=B-b;return t<2?V.zP+t*vit*(t<1.2?1:1):V.zP+(4-t)*vit};
    ev({b,tard:6,picto:'saute',verbe:'Saute le mât !',voies:tous('saute'),reste:12,cree(e){c.scale.y=2*J.L-.9;c.rotation.z=Math.PI/2;c.userData.propre=1;const p=new T.Group();p.add(c);for(const s of[-1,1])for(const k of[.32,.44]){const a=objet(new T.TorusGeometry(r+.02,.05,8,36),J.mCorde,s*(2*J.L-.9)*k,0,0);a.rotation.y=Math.PI/2;a.userData.propre=1;p.add(a)}p.position.y=r;g.add(p);e.o=pose(g,0,0);e.p=p},
      maj(e){if(!e.o||e.o.fini)return;const zz=z(G.beat);e.o.d=V.zP-zz+G.D;g.position.z=zz;e.p.rotation.x=zz/r;J.penche=clamp((b+2-G.beat)*.35,-1,1)*.02;if(G.beat>b+4&&zz<V.zH-2)jette(e.o)},action(){SON.saut();vent(1.2,.3,140,0,.8,'lowpass')}});
    ev({b:b+4,picto:'saute',verbe:'Il revient, saute !',annonce:3.6,voies:tous('saute'),action(){SON.saut();vent(1.2,.3,140,0,.8,'lowpass')}})},
  tonneau(b,i){const g=new T.Group(),p=new T.Group();ev({b,tard:6,picto:'bouge',verbe:'Change de côté !',sous:'Tonneau !',voies:tous('ok').map((a,k)=>k===i?'bouge':a),reste:6,
      cree(e){const R=Math.min(V.LV*.3,.85),P=[];for(let k=0;k<=12;k++){const y=k/12*2-1;P.push(new T.Vector2(R*(1-.2*y*y),y*R*1.2))}const f=objet(new T.LatheGeometry(P,40),J.mTon=J.mTon||new T.MeshStandardMaterial({map:peinte(1024,256,(c,w,h)=>{for(let k=0;k<20;k++){c.fillStyle=`hsl(${24+rnd(8)},${38+rnd(12)}%,${24+rnd(13)}%)`;c.fillRect(k*w/20,0,w/20,h);c.fillStyle='rgba(10,5,2,.8)';c.fillRect(k*w/20,0,3,h)}},1),roughness:.5}));f.userData.propre=1;p.add(f);
        for(const y of[-.78,-.32,.32,.78]){const a=objet(new T.TorusGeometry(R*(1-.2*y*y)+.01,.045,8,40),J.mFer,0,y*R*1.2,0);a.rotation.x=Math.PI/2;a.scale.z=2;a.userData.propre=1;p.add(a)}for(const s of[-1,1]){const d=objet(new T.CircleGeometry(R*.8,30),J.mBois,0,s*R*1.17,0);d.rotation.x=-s*Math.PI/2;d.userData.propre=1;p.add(d)}
        const t=new T.Group();t.rotation.z=Math.PI/2;t.add(p);const w=new T.Group();w.add(t);w.position.y=R;g.add(w);e.w=w;e.R=R;e.o=pose(g,0,voie(i))},
      maj(e){if(!e.o||e.o.fini)return;const z=V.zP+(G.beat-b)*2.3;e.o.d=V.zP-z+G.D;g.position.z=z;e.w.rotation.x=z/e.R;g.position.x=voie(i)+Math.sin(G.beat*1.3)*.12;if(z>V.zB+2)jette(e.o)},action(){vent(1,.35,170,0,.8,'lowpass')}})},
  /* s = côté balayé : -1 gauche, 1 droite */
  deferle(b,s){const m=s>0?'gauche':'droite';ev({b,picto:m,coul:'#ff6a5a',verbe:s>0?'Tous à gauche !':'Tous à droite !',sous:'Une déferlante arrive !',annonce:5.5,tient:2,reste:6,
      maj(e){const t=G.beat-b,U=J.mZone.uniforms,W=J.mVague.uniforms;if(t<-5||t>4.4)return;U.mode.value=0;U.x0.value=0;U.s.value=s;U.l.value=J.L;U.a.value=t<.4?lisse((t+5)*2):lisse(1-(t-.4)*3);J.penche=s*.07*Math.sin(clamp((t+3)/7)*Math.PI);
        W.s.value=s;const f=t<0?lerp(J.L+3,.5,lisse((t+1.2)/1.2)):lerp(.5,J.L+3.5,lisse((t-1.1)/2.6));W.f.value=f;W.e.value=t>-1.3&&t<4?1:0;if(t>-1.2&&!e.s){e.s=1;vent(3,.75,300,0,.5,'lowpass',1600,.8);vent(2.6,.3,3200,.7,.5,'bandpass',900,.4)}},
      action(){G.choc=1.4;SON.boum(.7);for(let k=0;k<3;k++)gerbe({geo:J.gGoutte,mat:J.mGoutte,n:120,x:s*J.L*(.25+k*.25),lz:4.5,ray:1.4,v:[1,4],vy:[2.5,8],t:[.02,.075],eau:1,vie:1.5,ombre:false,d:G.D-2+k})}})},
  roule(b){const s=un([-1,1]);ev({b,picto:'pied',verbe:'Sur un pied !',sous:'Tiens jusqu’au bout du roulis',voies:tous('pied'),tient:5.4,reste:7,maj(e){const t=G.beat-b;if(t>-1&&t<6)J.penche=s*.15*Math.sin(clamp((t+1)/7)*Math.PI)*Math.cos(t*.55)},action(){J.foudre();vent(4,.25,240,0,.6,'lowpass',90,.6);for(let i=0;i<5;i++)son(rnd(190,120),.5,.07,'sawtooth',i*.75,rnd(240,150))}});
    ev({b:b+6,picto:'bravo',verbe:'Pose le pied !',annonce:.5,action(){SON.gong()}})},
  tentacule(b,i){const g=new T.Group();ev({b,tard:4.6,picto:'bouge',verbe:'Quitte le rouge !',sous:'Un tentacule va s’abattre !',annonce:4.6,voies:tous('ok').map((a,k)=>k===i?'bouge':a),reste:6,
      cree(e){/* anneaux successifs, recalculés à chaque image pour onduler puis claquer */const N=46,M=18,geo=new T.BufferGeometry(),n=(N+1)*(M+1),ix=[],uv=[];for(let a=0;a<=N;a++)for(let c=0;c<=M;c++){uv.push(c/M,a/N*3);if(a<N&&c<M){const k=a*(M+1)+c;ix.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1)}}
        geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);const m=objet(geo,J.mTent);m.frustumCulled=false;m.userData.propre=1;g.add(m);const v=new T.InstancedMesh(new T.TorusGeometry(.6,.3,8,18),J.mVent,48);v.castShadow=true;v.frustumCulled=false;v.geometry.userData={};g.add(v);e.g=[m,v,N,M];e.o=pose(g,G.D,0);son(70,1.6,.35,'sawtooth',0,46)},
      maj(e){const t=G.beat-b,U=J.mZone.uniforms;if(t<-4.6||t>5)return;U.mode.value=1;U.x0.value=voie(i);U.lar.value=V.LV*.47;U.a.value=t<.3?lisse((t+4.6)*2):lisse(1-(t-.3)*3);if(!e.o||e.o.fini)return;e.o.d=G.D+V.zP;g.position.z=0;
        /* levée : dressé vers le ciel (0) → plaqué au pont (1) → se retire (2) */
        const f=t<-.35?0:t<0?Math.pow((t+.35)/.35,2.2):1,ret=lisse((t-1.6)/1.8),so=lisse((t+4.4)/1.6)*(1-ret),[m,v,N,M]=e.g,L=(V.zB-V.zH)*1.12,P=[];const x0=voie(i),R0=Math.min(.98,V.LV*.29);
        for(let a=0;a<=N;a++){const k=a/N,l=k*L*so,on=Math.sin(k*7-G.clock*3.2)*k*(f<1?.55:.14)+Math.sin(k*4+1)*.25*k,an=lerp(1.02-.35*k,0,f),bo=f>=1?Math.max(0,Math.sin(k*9+t*9))*.35*Math.exp(-t*3.5)*k:0;P.push([x0+on,.12+R0*(1-k*.86)+Math.sin(an)*l*.36+bo+(1-so)*0,V.zH-1+Math.cos(an)*l*(f<1?lerp(.62,1,f):1)])}
        const po=m.geometry.attributes.position,A=new T.Vector3,X=new T.Vector3,Y=new T.Vector3,o=new T.Vector3;let q=0;for(let a=0;a<=N;a++){const p=P[a],p1=P[Math.min(N,a+1)],p0=P[Math.max(0,a-1)],k=a/N,r=R0*(1-k*.8)*Math.sqrt(Math.max(.02,1-Math.pow(k,14)));A.set(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]).normalize();X.set(1,0,0).addScaledVector(A,-A.x).normalize();Y.crossVectors(A,X);
          for(let c=0;c<=M;c++){const w=c/M*TAU-Math.PI/2;po.setXYZ(a*(M+1)+c,p[0]+X.x*Math.cos(w)*r-Y.x*Math.sin(w)*r,p[1]+X.y*Math.cos(w)*r-Y.y*Math.sin(w)*r,p[2]+X.z*Math.cos(w)*r-Y.z*Math.sin(w)*r)}
          if(a>1&&a%2===0&&q<48)for(const s of[-1,1]){const w=s*.62;o.set(p[0]+X.x*Math.sin(w)*r*1.02+Y.x*Math.cos(w)*r*0,p[1]-Math.cos(w)*r*0+r*.1,p[2]);o.addScaledVector(X,s*r*.36);_q.setFromUnitVectors(_e2z,X.clone().multiplyScalar(s).add(_bas).normalize());v.setMatrixAt(q++,_m.compose(o,_q,_s.setScalar(r*.36)))}}
        while(q<48)v.setMatrixAt(q++,_m.makeScale(0,0,0));v.instanceMatrix.needsUpdate=true;po.needsUpdate=true;m.geometry.computeVertexNormals();if(t>3.6)jette(e.o)},
      action(){G.choc=2.4;SON.boum();vent(.25,.6,900,0,.8,'lowpass',200);for(const z of[-3,0,2.6]){gerbe({geo:J.gBois,mat:J.mBois,n:12,x:voie(i),ray:.7,v:[1.5,4],vy:[3,7],t:[.25,.75],vie:2.2,rebond:.3,d:G.D+V.zP-z});gerbe({geo:J.gGoutte,mat:J.mGoutte,n:60,x:voie(i),ray:.8,lz:2,v:[1.5,5],vy:[2,6],t:[.02,.06],eau:1,vie:1.3,ombre:false,d:G.D+V.zP-z})}}})},
  foudre(){this.eclair=1;SON.tonnerre()},
  image(dt){this.temps.value+=dt;this.eclair*=Math.exp(-dt*3.2);const fl=this.eclair*(Math.sin(G.clock*60)>-.3?1:.35);this.soleil.intensity=1.55+fl*5.5;for(const l of this.lampes)l.intensity=13+Math.sin(G.clock*7+l.position.x)*1.4;if(Math.random()<dt/14&&G.ph==='jeu')this.foudre();
    const occ=G.ev.some(e=>e.maj&&!e.picto?.startsWith('x')&&G.beat>e.b-5&&G.beat<e.b+5);if(!occ){this.mZone.uniforms.a.value*=.9;this.mVague.uniforms.e.value=0}
    const cible=(this.penche||0)+Math.sin(G.clock*.7)*.022;this.penche=(this.penche||0)*Math.exp(-dt*2.5);this.roulis+=(cible-this.roulis)*Math.min(1,dt*3);
    const W=V.WH+2,H=V.H+4;this.pl.forEach((p,i)=>{p[1]-=dt*1.9;if(p[1]<0){p[0]=rnd();p[2]=rnd();p[1]+=1}_p.set((p[0]-.5)*W*.8-p[1]*1.4,p[1]*9,(p[2]-.5)*H*.8);_e.set(0,0,.15);this.pluie.setMatrixAt(i,_m.compose(_p,_q.setFromEuler(_e),_s.setScalar(1)))});this.pluie.instanceMatrix.needsUpdate=true;
    this.rp.forEach((p,i)=>{p[2]+=dt*2.6;if(p[2]>1){p[0]=rnd();p[1]=rnd();p[2]=0}_p.set((p[0]-.5)*2*this.L,.04,(p[1]-.5)*H);this.ronds.setMatrixAt(i,_m.compose(_p,_q.identity(),_s.setScalar(.02+p[2]*.15*(p[2]<.85?1:0))))});this.ronds.instanceMatrix.needsUpdate=true},
  /* le roulis incline la vue autour de l'axe du bateau, le pont reste centré */
  camera(){const a=this.roulis,p=CAM.position,x=p.x*Math.cos(a)+p.y*Math.sin(a),y=p.y*Math.cos(a)-p.x*Math.sin(a);p.set(x,y,p.z);CAM.up.set(Math.sin(a)*.5,0,-1);CAM.lookAt(0,0,0)},
  /* gigue de marins : violon, tambour, accordéon grave */
  musique(s,m,a,d,lv){const A=[[38,57,62,65],[36,55,60,64],[34,53,58,62],[33,57,61,64]][m&3],R=[[74,,74,77,81,,77,,79,77,76,74,72,,74,],[72,,72,76,79,,76,,77,76,74,72,71,,72,],[70,,74,,77,,82,81,79,,77,,74,,77,],[76,,73,,69,,73,76,79,,77,,76,,73,]][m&3];
    if(s%8===0){INS.basse(a,A[0],d*4,.55);osc(mus,a,75,.3,.8,'sine',38)}if(s===6||s===14)osc(mus,a,95,.16,.4,'sine',50);if(s%4===2)for(const n of A.slice(1))osc(mus,a,HZ(n),.16,.045,'sawtooth',null,1);if(s===4||s===12)INS.caisse(a,.26);
    if((m&7)>1&&R[s]){osc(mus,a,HZ(R[s]),d*1.7,.085,'sawtooth',null,1);osc(mus,a,HZ(R[s])*1.007,d*1.7,.05,'triangle',null,1)}if(lv>3&&s%2)INS.char(a,.05)}});
const _e2z=new T.Vector3(0,0,1),_bas=new T.Vector3(0,-.6,0);
