/* Matières procédurales raccordables : bruit, cellules, relief, ciel peint. Rien n'est téléchargé. */
'use strict';
const graine=s=>{let a=s>>>0||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/* bruit de gradient fractal, périodique sur le carré n × n ; valeurs environ -1..1 */
function nuage(n,per,oct=5,gain=.5,s=1){const F=new Float32Array(n*n);let amp=1,som=0;
  for(let o=0;o<oct&&per<=n/2;o++,per*=2,amp*=gain){som+=amp;const r=graine(s*97+o*13+7),gx=new Float32Array(per*per),gy=new Float32Array(per*per);for(let i=0;i<per*per;i++){const a=r()*TAU;gx[i]=Math.cos(a);gy[i]=Math.sin(a)}
    const k=per/n;for(let y=0;y<n;y++){const fy=y*k,y0=fy|0,v=fy-y0,y1=(y0+1)%per,sv=v*v*v*(v*(v*6-15)+10);
      for(let x=0;x<n;x++){const fx=x*k,x0=fx|0,u=fx-x0,x1=(x0+1)%per,su=u*u*u*(u*(u*6-15)+10),a=y0*per+x0,b=y0*per+x1,c=y1*per+x0,d=y1*per+x1;
        const p=gx[a]*u+gy[a]*v,q=gx[b]*(u-1)+gy[b]*v,w=gx[c]*u+gy[c]*(v-1),z=gx[d]*(u-1)+gy[d]*(v-1),e=p+su*(q-p);F[y*n+x]+=amp*1.5*(e+sv*(w+su*(z-w)-e))}}}
  for(let i=0;i<F.length;i++)F[i]/=som*.8;return F}
/* cellules : distance au bord entre cellules et numéro de cellule. decal = une rangée sur deux décalée (pavés) */
function cellules(n,cx,cy,jeuX,jeuY,s=1,decal=0,warp=null,wa=0){const r=graine(s),P=[];for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)P.push([(i+.5+(decal&&j%2?.5:0)+(r()-.5)*jeuX)/cx,(j+.5+(r()-.5)*jeuY)/cy,r(),r()]);
  const B=new Float32Array(n*n),I=new Uint16Array(n*n),as=cx/cy;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x;let u=x/n,v=y/n;if(warp){u+=warp[k]*wa;v+=warp[(k+n*(n>>1)+77)%(n*n)]*wa}const ci=Math.floor(u*cx),cj=Math.floor(v*cy);let d1=9,d2=9,id=0;
    for(let j=-1;j<=1;j++)for(let i=-2;i<=1;i++){const jj=((cj+j)%cy+cy)%cy,ii=((ci+i)%cx+cx)%cx,p=P[jj*cx+ii];const dx=(p[0]+(ci+i-ii)/cx-u)*cx,dy=(p[1]+(cj+j-jj)/cy-v)*cy;
      const d=decal?Math.pow(Math.abs(dx)**4+Math.abs(dy)**4,.25):Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;id=jj*cx+ii}else if(d<d2)d2=d}
    B[k]=d2-d1;I[k]=id}
  return{B,I,P}}
/* dalles rectangulaires en quinconce : B = distance au joint (0..0.5), I = numéro, P[i][2] = tirage */
function rectangles(n,cx,cy,s=1,dec=.5){const r=graine(s),P=Array.from({length:cx*cy},()=>[0,0,r(),r()]),B=new Float32Array(n*n),I=new Uint16Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=y/n*cy,j=v|0,u=x/n*cx+(j%2?dec:0),i=Math.floor(u),fu=u-i,fv=v-j;B[y*n+x]=Math.min(Math.min(fu,1-fu)/cx,Math.min(fv,1-fv)/cy)*Math.min(cx,cy);I[y*n+x]=j*cx+i%cx}return{B,I,P}}
const pal=(...c)=>c.map(h=>{const v=parseInt(h.slice(1),16);return[v>>16,v>>8&255,v&255]});
const mel=(a,b,t,o)=>{t=clamp(t);o[0]=a[0]+(b[0]-a[0])*t;o[1]=a[1]+(b[1]-a[1])*t;o[2]=a[2]+(b[2]-a[2])*t;return o};
/* image + relief + rugosité à partir d'un champ de hauteur. col(k,x,y,sortie) remplit [r,v,b], rug(k) → 0..1 */
function matiere({n,h,col,rug,force=2,alpha}){const mk=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c},A=mk(),N=mk(),Q=rug?mk():null,ca=A.getContext('2d'),cn=N.getContext('2d'),ia=ca.createImageData(n,n),ino=cn.createImageData(n,n),iq=Q&&Q.getContext('2d').createImageData(n,n),o=[0,0,0];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,p=k*4;col(k,x,y,o);ia.data[p]=o[0];ia.data[p+1]=o[1];ia.data[p+2]=o[2];ia.data[p+3]=alpha?alpha(k,x,y)*255:255;
    if(h){const dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*force,dy=(h[((y+n-1)%n)*n+x]-h[((y+1)%n)*n+x])*force,l=1/Math.hypot(dx,dy,1);ino.data[p]=(-dx*l*.5+.5)*255;ino.data[p+1]=(-dy*l*.5+.5)*255;ino.data[p+2]=(l*.5+.5)*255;ino.data[p+3]=255}
    if(iq){iq.data[p]=iq.data[p+1]=iq.data[p+2]=clamp(rug(k,x,y))*255;iq.data[p+3]=255}}
  ca.putImageData(ia,0,0);cn.putImageData(ino,0,0);if(iq)Q.getContext('2d').putImageData(iq,0,0);
  const t=(c,srgb)=>{const e=new T.CanvasTexture(c);e.wrapS=e.wrapT=T.RepeatWrapping;e.anisotropy=8;if(srgb)e.encoding=T.sRGBEncoding;return e};
  const r={map:t(A,1)};if(h)r.normalMap=t(N);if(Q)r.roughnessMap=t(Q);return r}
const matStd=(m,o={})=>new T.MeshStandardMaterial({...m,...o});
/* image peinte à la main (canvas) → texture */
function peinte(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
/* grande variation douce, pour qu'on ne voie pas la répétition d'une matière */
let _macro=null;
function varie(mat,amp=.35,ech=.13){_macro=_macro||(()=>{const f=nuage(256,3,4,.55,42),t=new T.DataTexture(Uint8Array.from({length:65536*4},(_,i)=>i%4===3?255:clamp(f[(i>>2)]*.5+.5)*255),256,256);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  mat.onBeforeCompile=s=>{s.uniforms.macro={value:_macro};s.fragmentShader=s.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\nuniform sampler2D macro;').replace('#include <map_fragment>',`#include <map_fragment>\n{float q=texture2D(macro,vUv*${ech.toFixed(3)}).r*.65+texture2D(macro,vUv*${(ech*2.7).toFixed(3)}+.37).r*.35;diffuseColor.rgb*=1.+(q-.5)*${(amp*2).toFixed(3)};}`)};mat.customProgramCacheKey=()=>'v'+amp+ech;return mat}
/* grand sol qui défile : tu = taille d'une répétition en unités */
function sol(mat,tu,l=44,p=30,y=0){const m=new T.Mesh(new T.PlaneGeometry(l,p),mat);m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;const uv=m.geometry.attributes.uv,po=m.geometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,po.getX(i)/tu,po.getY(i)/tu);sc.add(m);
  m.defile=()=>{mat.map.offset.y=(G.D-V.zP)/tu};return m}
/* ciel peint en panorama, pour les reflets : dégradé, nuages, soleil */
function ciel({haut,bas,sol,nuages='#ffffff',dens=.5,soleil}){const w=1024,h=512,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,haut);g.addColorStop(.49,bas);g.addColorStop(.51,sol);g.addColorStop(1,sol);x.fillStyle=g;x.fillRect(0,0,w,h);
  const n=512,F=nuage(n,4,6,.55,5),d=x.getImageData(0,0,w,h/2),[N]=pal(nuages);for(let y=0;y<h/2;y++)for(let i=0;i<w;i++){const k=(y*2%n)*n+(i%n),a=lisse((F[k]*.5+.5-(1-dens))*3.2),p=(y*w+i)*4;for(let j=0;j<3;j++)d.data[p+j]=lerp(d.data[p+j],N[j]*(.82+.18*a),a)}x.putImageData(d,0,0);
  if(soleil){const[u,v,r,col]=soleil,q=x.createRadialGradient(u*w,v*h,0,u*w,v*h,r*w);q.addColorStop(0,'#fff');q.addColorStop(.25,col);q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,h/2)}return c}
/* contour fermé irrégulier (rayon moyen 1) */
function contour(n=48,amp=.18,s=ent(1e6)){const r=graine(s),A=[2,3,4,5,7].map(k=>[k,r()*TAU,(r()*.6+.4)*amp/Math.sqrt(k)]);return Array.from({length:n},(_,i)=>{const a=i/n*TAU;let q=1;for(const[k,p,m]of A)q+=Math.sin(a*k+p)*m;return[Math.cos(a)*q,Math.sin(a)*q]})}
const forme=(P,sx=1,sy=sx,F=T.Shape)=>{const s=new F;P.forEach(([x,y],i)=>i?s.lineTo(x*sx,y*sy):s.moveTo(x*sx,y*sy));s.closePath();return s};
const objet=(geo,mat,x=0,y=0,z=0,ombre=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!ombre;m.receiveShadow=true;return m};
/* géométrie bosselée : déplace chaque sommet selon un bruit lisse (sommets confondus déplacés ensemble) */
function bossele(geo,amp,ech=1.6,s=1){const p=geo.attributes.position,v=new T.Vector3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const l=v.length()||1,q=Math.sin(v.x*ech*2.1+s)*Math.cos(v.z*ech*1.7-s*2)+.6*Math.sin(v.y*ech*3.3+v.x*ech*2.3+s*3)+.4*Math.sin(v.z*ech*5.1-v.y*ech*4.2+s);v.multiplyScalar(1+q*amp/l);p.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();return geo}
/* océan vu de dessus : houle, reflet du ciel, éclats de soleil ; uniforme d = défilement */
const ocean=(temps,c0='#0e3040',c1='#1d5f6c')=>new T.ShaderMaterial({uniforms:{t:temps,d:{value:0},c0:{value:new T.Color(c0)},c1:{value:new T.Color(c1)}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;uniform float t,d;uniform vec3 c0,c1;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
       float F(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*N(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}
       void main(){vec2 p=vec2(w.x,w.z-d);float e=.05;vec2 q=p*1.1+vec2(t*.22,t*.13);float a=F(q)+.5*F(p*2.3-vec2(t*.3,0.)),b=F(q+vec2(e,0.))+.5*F((p+vec2(e/1.1,0.))*2.3-vec2(t*.3,0.)),c=F(q+vec2(0.,e))+.5*F((p+vec2(0.,e/1.1))*2.3-vec2(t*.3,0.));
        vec3 n=normalize(vec3((a-b)/e*.3,1.,(a-c)/e*.3)),V=normalize(cameraPosition-w),L=normalize(vec3(-.6,.62,-.5));float fr=.03+.5*pow(1.-max(dot(n,V),0.),3.);
        vec3 col=mix(c0,c1,smoothstep(.45,1.05,a));col+=fr*vec3(.6,.74,.86);col+=vec3(1.,.9,.75)*pow(max(dot(reflect(-L,n),V),0.),38.)*.38;gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`});
/* plusieurs géométries en une seule (positions, normales, couleurs par sommet) : L = [[géométrie, matrice, couleur], …] */
function fusion(L){const P=[],N=[],C=[],c=new T.Color;for(const[g0,m,h]of L){const g=(g0.index?g0.toNonIndexed():g0.clone()).applyMatrix4(m||new T.Matrix4);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);c.set(h==null?0xffffff:h);const q=g.attributes.color;for(let i=0;i<g.attributes.position.count;i++)q?C.push(q.getX(i),q.getY(i),q.getZ(i)):C.push(c.r,c.g,c.b)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g}
const mat4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
/* beaucoup d'objets fixes identiques → un seul dessin par modèle et par matière */
function regroupe(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),M=new Map;g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){const k=o.geometry.uuid+o.material.uuid;M.has(k)||M.set(k,[]);M.get(k).push(o)}});
  for(const L of M.values())if(L.length>2){const a=L[0],i=new T.InstancedMesh(a.geometry,a.material,L.length);i.castShadow=a.castShadow;i.receiveShadow=a.receiveShadow;i.frustumCulled=false;L.forEach((o,k)=>{i.setMatrixAt(k,inv.clone().multiply(o.matrixWorld));o.parent.remove(o)});g.add(i)}}
