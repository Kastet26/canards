/* La balle magique : ce que partagent les écrans et les téléphones.
   - OBJETS : les balles (balle magique, bille de verre, ping-pong, boule à facettes) et leur caractère (rebond, accroche, poids).
   - Boite : la physique d'un appareil. Chaque appareil calcule lui-même la balle tant qu'elle est chez lui : elle répond au doigt sans attendre.
   - le plan des écrans : qui est à gauche, à droite, au-dessus de qui, et par où la balle entre chez le voisin.
   L'unité de longueur est le diamètre d'une balle ; x va vers la droite, y vers le bas de l'image. */
window.BALLE=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],lis=k=>k<=0?0:k>=1?1:k*k*(3-2*k);

/* e : rebond (1 = rend tout) ; et : accroche du caoutchouc (l'effet repart dans l'autre sens) ; mu : frottement au choc ; air : freinage dans l'air ;
   roule : résistance au roulement ; r : rayon ; pal : jeux de trois couleurs ; lum : force de sa flaque de lumière */
const OBJETS=[
  {k:'magique',n:'Balle magique',r:.5,e:.86,et:.55,mu:.9,air:.03,roule:.045,lum:1,
    pal:[[[.93,.10,.20],[1,.76,.08],[.10,.36,.95]],[[.08,.62,.95],[1,.25,.55],[1,.95,.55]],[[.25,.85,.35],[.55,.20,.90],[1,.9,.2]],[[1,.42,.08],[.10,.75,.80],[1,1,1]]]},
  {k:'verre',n:'Bille de verre',r:.5,e:.58,et:.05,mu:.25,air:.02,roule:.03,lum:1.05,
    pal:[[[.10,.55,1],[1,.30,.50],[1,.95,.60]],[[.15,.85,.45],[1,.85,.15],[1,.35,.10]],[[.95,.15,.30],[1,1,1],[.20,.45,1]]]},
  {k:'ping',n:'Balle de ping-pong',r:.46,e:.9,et:.25,mu:.5,air:.42,roule:.09,lum:1.05,
    pal:[[[1,.50,.07],[.12,.10,.10],[1,1,1]],[[.96,.96,.93],[.80,.10,.12],[1,1,1]]]},
  {k:'disco',n:'Boule à facettes',r:.56,e:.5,et:.05,mu:.4,air:.03,roule:.07,lum:.8,
    pal:[[[.86,.90,1],[1,1,1],[1,1,1]]]}];

/* Les tailles d'écran : l, h en mètres (appareil couché) ; u : nombre de balles qui tiennent dans son petit côté (la balle paraît donc plus ou
   moins grosse) ; G : pesanteur dans l'image, en diamètres par seconde carrée (les grands écrans jouent un peu au ralenti : on suit mieux la balle) */
const TAILLES={
  tel:{n:'Téléphone',l:.15,h:.07,u:3.5,G:105},
  tab:{n:'Tablette',l:.22,h:.14,u:4.6,G:60},
  pc:{n:'Écran d’ordinateur',l:.53,h:.30,u:6.2,G:36},
  large:{n:'Grand écran (34 pouces)',l:.80,h:.34,u:5.6,G:36},
  tv:{n:'Télé',l:1.43,h:.80,u:8.6,G:36},
  sol:{n:'Image au sol',l:2.5,h:1.4,u:9.5,G:36}};
/* la couleur de chaque écran : son liseré sur les bords ouverts des voisins, sa porte en haut des téléphones */
const TEINTES=[['Bleu','#4da3ff'],['Orange','#ffab3d'],['Vert','#63d67c'],['Rose','#f07ad0'],['Violet','#a78bff'],['Corail','#ff7b66']];
const rvb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

/* ---------- les rotations (quaternions [x,y,z,w], repère de l'œil : x à droite, y vers le haut, z vers nous) ---------- */
function tourne(q,w,dt){const x=w[0]*dt*.5,y=w[1]*dt*.5,z=w[2]*dt*.5,a=q[0],b=q[1],c=q[2],d=q[3];
  let nx=a+(x*d+y*c-z*b),ny=b+(y*d+z*a-x*c),nz=c+(z*d+x*b-y*a),nw=d-(x*a+y*b+z*c);const n=Math.hypot(nx,ny,nz,nw)||1;q[0]=nx/n;q[1]=ny/n;q[2]=nz/n;q[3]=nw/n}
const quatHasard=()=>{const u=Math.random(),v=Math.random()*6.2832,w=Math.random()*6.2832,a=Math.sqrt(1-u),b=Math.sqrt(u);return[a*Math.sin(v),a*Math.cos(v),b*Math.sin(w),b*Math.cos(w)]};

/* =====================================================================================================================
   LA BOÎTE : un appareil, ses bords, la pesanteur qu'il ressent, les balles qu'il tient
   ===================================================================================================================== */
const VMAX=75,PLONGE=.40,SAUT=.46;
class Boite{
  /* vue : 'mur' (on regarde la balle de côté, elle tombe vers le bas de l'image) ou 'sol' (on la regarde de dessus, elle roule) */
  constructor(o){Object.assign(this,{L:8,H:5,vue:'mur',G:36,g:[0,36],appui:0,balles:[],ouvert:{g:0,d:0,h:0,b:0},seuilHaut:0,t:0,chocs:[],points:[],
    surChoc(){},surSortie(){},surRoule(){}},o)}
  regle(L,H){this.L=L;this.H=H;for(const b of this.balles)if(!b.entre&&b.etat==='libre'){b.x=clamp(b.x,b.r,L-b.r);b.y=clamp(b.y,b.r,H-b.r)}}
  /* la pesanteur ressentie : (gx, gy) dans l'image, et l'appui sur le fond (0 debout, 1 à plat) */
  pese(gx,gy,appui){this.g[0]=gx;this.g[1]=gy;this.appui=appui}
  balle(id){return this.balles.find(b=>b.id===id)}
  cree(id,type,pal){const o=OBJETS[type]||OBJETS[0];return{id,type:OBJETS.indexOf(o),o,r:o.r,c:o.pal[(pal|0)%o.pal.length],pal:pal|0,x:this.L/2,y:this.H/2,vx:0,vy:0,z:0,vz:0,q:quatHasard(),w:[0,0,0],etat:'libre',tE:this.t,k:1,a:1,chaud:0,repos:0,entre:'',trace:[],nee:this.t}}
  /* une balle arrive. e : {genre:'bord', bord:'g|d|h|b', p:0..1, vx, vy} par un bord ; {genre:'face', x:0..1, y:0..1, vx, vy} lancée depuis la pièce
     (sur une image au sol : elle tombe d'en haut) ; w : sa rotation. */
  entre(b,e){const{L,H}=this,r=b.r;b.vx=clamp(e.vx||0,-VMAX,VMAX);b.vy=clamp(e.vy||0,-VMAX,VMAX);b.z=0;b.vz=0;b.k=1;b.a=1;b.etat='libre';b.tE=this.t;b.repos=0;b.entre='';b.trace.length=0;if(e.w)b.w=e.w.slice(0,3);
    if(e.genre==='bord'){const p=clamp(e.p==null?.5:e.p,0,1),d=r*.98;b.entre=e.bord;
      if(e.bord==='g'){b.x=-d;b.y=r+p*(H-2*r);b.vx=Math.max(b.vx,2.5)}else if(e.bord==='d'){b.x=L+d;b.y=r+p*(H-2*r);b.vx=Math.min(b.vx,-2.5)}
      else if(e.bord==='h'){b.y=-d;b.x=r+p*(L-2*r);b.vy=Math.max(b.vy,2.5)}else{b.y=H+d;b.x=r+p*(L-2*r);b.vy=Math.min(b.vy,-2.5)}}
    else{b.x=r+clamp(e.x==null?.5:e.x,0,1)*(L-2*r);b.y=r+clamp(e.y==null?.5:e.y,0,1)*(H-2*r);
      if(this.vue==='sol'){b.z=4.2;b.vz=-5;b.etat='libre'}else{b.etat='plonge'}}
    if(!this.balles.includes(b))this.balles.push(b);return b}
  retire(id){const i=this.balles.findIndex(b=>b.id===id);if(i>=0)this.balles.splice(i,1)}
  /* elle saute vers nous et quitte l'image (vers un téléphone, ou du sol vers un mur) */
  saute(b){if(b.etat==='saute')return;b.etat='saute';b.tE=this.t;b.entre='';if(this.vue==='sol'){b.vz=Math.sqrt(2*this.G*5.2);b.z=Math.max(b.z,.01)}else{b.vy=-Math.sqrt(2*this.G*.9)*(this.appui>.6?0:1);b.vx*=.3}}
  /* un coup de pouce : la balle repart toute seule (v en diamètres par seconde) */
  pousse(b,vx,vy){b.vx=clamp(vx,-VMAX,VMAX);b.vy=clamp(vy,-VMAX,VMAX);b.repos=0;b.etat='libre';b.tE=this.t}
  aPlat(){return this.vue==='sol'||this.appui>.72}

  pas(dt){this.t+=dt;const{L,H,g}=this,sol=this.vue==='sol',plat=this.aPlat(),ap=sol?1:this.appui;
    for(const b of this.balles){const o=b.o,r=b.r,age=this.t-b.tE;
      if(b.etat==='tenu'){tourne(b.q,b.w,dt);continue}
      if(b.etat==='saute'){
        if(sol){b.vz-=this.G*dt;b.z+=b.vz*dt;b.x+=b.vx*dt*.3;b.y+=b.vy*dt*.3;b.k=1+b.z*.24;b.a=1-lis((b.z-2.6)/2);if(b.z>4.6||b.vz<0){b.a=0;b.etat='parti'}}
        else{const k=clamp(age/SAUT,0,1);b.vy+=this.G*.25*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.k=1+2.4*k*k;b.a=1-lis((k-.55)/.45);if(k>=1){b.a=0;b.etat='parti'}}
        tourne(b.q,b.w,dt);continue}
      if(b.etat==='parti')continue;
      if(b.etat==='plonge'){const k=clamp(age/PLONGE,0,1);b.k=1+2.2*(1-k)*(1-k);b.a=lis(k*3.2);if(k>=1){b.etat='libre';b.k=1;b.a=1}}
      /* la hauteur, sur une image vue de dessus : elle tombe, rebondit, puis roule */
      let pose=!sol;if(sol){if(b.z>0||b.vz!==0){b.vz-=this.G*dt;b.z+=b.vz*dt;if(b.z<=0){b.z=0;const v=-b.vz;if(v>2.2){b.vz=v*o.e*.8;this.choc(b,v,'f',b.x,b.y)}else b.vz=0}}pose=b.z<=0;b.k=1+b.z*.24}
      /* la pesanteur dans l'image, l'air */
      const fr=Math.exp(-o.air*dt);b.vx=(b.vx+g[0]*dt)*fr;b.vy=(b.vy+g[1]*dt)*fr;
      /* posée sur le fond : elle roule, et la résistance au roulement finit par l'arrêter */
      if(ap>.05&&pose){const v=Math.hypot(b.vx,b.vy),dec=o.roule*ap*105*dt+v*.25*ap*dt;
        if(v<=dec){if(Math.hypot(g[0],g[1])<o.roule*ap*105*1.15){b.vx=0;b.vy=0}}else{b.vx-=b.vx/v*dec;b.vy-=b.vy/v*dec}
        const k=1-Math.exp(-dt*14*ap);b.w[0]+=(b.vy/r-b.w[0])*k;b.w[1]+=(b.vx/r-b.w[1])*k;b.w[2]*=Math.exp(-dt*2*ap)}
      const v=Math.hypot(b.vx,b.vy);if(v>VMAX){b.vx*=VMAX/v;b.vy*=VMAX/v}
      b.x+=b.vx*dt;b.y+=b.vy*dt;tourne(b.q,b.w,dt);
      /* les bords : fermés, elle rebondit ; ouverts, elle passe chez le voisin */
      if(b.entre){const e=b.entre;if((e==='g'&&(b.x>r||b.x<-r*1.3&&b.vx<0))||(e==='d'&&(b.x<L-r||b.x>L+r*1.3&&b.vx>0))||(e==='h'&&(b.y>r||b.y<-r*1.3&&b.vy<0))||(e==='b'&&(b.y<H-r||b.y>H+r*1.3&&b.vy>0)))b.entre=''}
      if(b.etat==='parti')continue;
      const O=this.ouvert;
      if(b.x<r&&b.entre!=='g'){if(O.g){if(b.x<0&&b.vx<0){this.sort(b,'g',(b.y-r)/(H-2*r));continue}}else if(b.vx<0||b.x<r-.3)this.rebond(b,1,0,r-b.x)}
      if(b.x>L-r&&b.entre!=='d'){if(O.d){if(b.x>L&&b.vx>0){this.sort(b,'d',(b.y-r)/(H-2*r));continue}}else if(b.vx>0||b.x>L-r+.3)this.rebond(b,-1,0,b.x-(L-r))}
      if(b.y<r&&b.entre!=='h'){const ouv=O.h&&-b.vy>=this.seuilHaut;if(ouv){if(b.y<0&&b.vy<0){this.sort(b,'h',(b.x-r)/(L-2*r));continue}}else if(!O.h||b.y<r){if(b.vy<0||b.y<r-.3)this.rebond(b,0,1,r-b.y)}}
      if(b.y>H-r&&b.entre!=='b'){if(O.b){if(b.y>H&&b.vy>0){this.sort(b,'b',(b.x-r)/(L-2*r));continue}}else if(b.vy>0||b.y>H-r+.3)this.rebond(b,0,-1,b.y-(H-r))}
      /* immobile ? (on compte depuis combien de temps) */
      const calme=Math.hypot(b.vx,b.vy)<.35+this.G*.011&&pose&&b.etat==='libre'&&(plat||this.touche(b));b.repos=calme?b.repos+dt:0;
      if(sol||plat)this.surRoule(b,pose?Math.hypot(b.vx,b.vy):0)}
    /* les balles entre elles */
    const B=this.balles;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a.etat!=='libre'&&a.etat!=='tenu'||b.etat!=='libre'&&b.etat!=='tenu'||Math.abs(a.z-b.z)>.8)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r;if(d>=m||d<1e-6)continue;const nx=dx/d,ny=dy/d,rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny,pen=(m-d)/2;
      const ta=a.etat==='tenu',tb=b.etat==='tenu';if(!ta){a.x-=nx*pen*(tb?2:1);a.y-=ny*pen*(tb?2:1)}if(!tb){b.x+=nx*pen*(ta?2:1);b.y+=ny*pen*(ta?2:1)}
      if(rel<0){const jn=-(1+.88)*rel/2;if(!ta){a.vx-=jn*nx*(tb?2:1);a.vy-=jn*ny*(tb?2:1)}if(!tb){b.vx+=jn*nx*(ta?2:1);b.vy+=jn*ny*(ta?2:1)}this.choc(a,-rel,'x',(a.x+b.x)/2,(a.y+b.y)/2,b)}}
    for(let i=B.length-1;i>=0;i--)if(B[i].etat==='parti')B.splice(i,1);
    for(const c of this.chocs)c.age+=dt;while(this.chocs.length&&this.chocs[0].age>.6)this.chocs.shift();
    for(const p of this.points){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx+=g[0]*dt*.5;p.vy+=g[1]*dt*.5;p.vie-=dt;p.a=Math.max(0,p.vie/p.d)*p.f}for(let i=this.points.length-1;i>=0;i--)if(this.points[i].vie<=0)this.points.splice(i,1)}
  /* touche-t-elle un bord fermé du côté où la pesanteur la pousse ? (pour savoir si elle est au repos) */
  touche(b){const{L,H,g}=this,r=b.r,e=.06;return(g[1]>3&&b.y>=H-r-e)||(g[1]<-3&&b.y<=r+e)||(g[0]>3&&b.x>=L-r-e)||(g[0]<-3&&b.x<=r+e)}
  /* rebond sur un bord fermé, de normale (nx, ny) tournée vers l'intérieur. Le frottement au contact échange vitesse et rotation : c'est ce qui fait
     repartir une balle magique dans l'autre sens quand elle a de l'effet. Calculé dans le repère de l'œil (y vers le haut). */
  rebond(b,nx,ny,pen){const o=b.o,r=b.r;b.x+=nx*pen;b.y+=ny*pen;const vn=-(b.vx*nx+b.vy*ny);if(vn<=0)return;
    const N=[nx,-ny,0],V=[b.vx,-b.vy,0],w=b.w,wn=[w[1]*N[2]-w[2]*N[1],w[2]*N[0]-w[0]*N[2],w[0]*N[1]-w[1]*N[0]],
      vt=[V[0]+vn*N[0],V[1]+vn*N[1],0],u=[vt[0]-r*wn[0],vt[1]-r*wn[1],-r*wn[2]],un=Math.hypot(u[0],u[1],u[2]);
    const mou=vn<.5+this.G*.03,e=mou?o.e*.45:o.e;
    if(un>1e-5){const dv=Math.min(2/7*(1+o.et)*un,o.mu*(1+e)*vn),k=dv/un,d=[-u[0]*k,-u[1]*k,-u[2]*k];
      V[0]+=d[0];V[1]+=d[1];const f=-2.5/r;w[0]+=f*(N[1]*d[2]-N[2]*d[1]);w[1]+=f*(N[2]*d[0]-N[0]*d[2]);w[2]+=f*(N[0]*d[1]-N[1]*d[0])}
    V[0]+=(1+e)*vn*N[0];V[1]+=(1+e)*vn*N[1];
    /* posée contre le bord : elle roule dessus et finit par s'arrêter */
    if(mou){const f=1-.013*(1+b.o.roule*8);if(nx){V[1]*=f;if(Math.abs(V[1])<.12)V[1]=0}else{V[0]*=f;if(Math.abs(V[0])<.12)V[0]=0}}
    b.vx=V[0];b.vy=-V[1];
    if(vn>.6+this.G*.021)this.choc(b,vn,nx>0?'g':nx<0?'d':ny>0?'h':'b',b.x-nx*r,b.y-ny*r)}
  choc(b,v,bord,x,y,autre){const f=clamp(v/26,0,1);this.chocs.push({x,y,age:0,f:.18+.6*f,c:b.c[0].map(c=>.55+.45*c)});if(this.chocs.length>6)this.chocs.shift();
    if(v>9&&this.points.length<60){const n=Math.min(9,2+v/5|0);for(let i=0;i<n;i++){const a=Math.random()*6.283,s=rnd(2,7)*(.5+f);this.points.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:rnd(.05,.11),c:[1,.9,.7],d:.45,vie:rnd(.2,.45),f:.8,a:.8})}}
    this.surChoc(b,v,bord,x,y,autre)}
  sort(b,bord,p){b.etat='parti';this.surSortie(b,{genre:'bord',bord,p:clamp(p,0,1),vx:b.vx,vy:b.vy,w:b.w.slice()})}

  /* le doigt (ou la souris) : on attrape la balle, elle suit, on la lâche avec son élan */
  attrape(x,y){let best=null,bd=1e9;for(const b of this.balles){if(b.etat!=='libre'&&b.etat!=='plonge')continue;const d=Math.hypot(b.x-x,b.y-y)/(b.r*b.k);if(d<1.7&&d<bd){bd=d;best=b}}
    if(best){best.etat='tenu';best.tE=this.t;best.k=1;best.a=1;best.z=0;best.vz=0;best.entre='';best.dx=best.x-x;best.dy=best.y-y;best.pts=[[this.t,x,y]];best.vx=best.vy=0;best.repos=0}return best}
  tient(b,x,y){if(b.etat!=='tenu')return;const r=b.r,nx=clamp(x+b.dx,r,this.L-r),ny=clamp(y+b.dy,r*.3,this.H-r),ax=nx-b.x,ay=ny-b.y;b.x=nx;b.y=ny;b.dx*=.9;b.dy*=.9;
    b.w[0]=b.w[0]*.6+(ay/r)*24;b.w[1]=b.w[1]*.6+(ax/r)*24;b.pts.push([this.t,x,y]);while(b.pts.length>2&&this.t-b.pts[0][0]>.09)b.pts.shift()}
  lache(b,x,y){if(b.etat!=='tenu')return;b.etat='libre';b.tE=this.t;const P=b.pts,a=P[0],z=P[P.length-1],dt=Math.max(.016,z[0]-a[0]);
    let vx=(z[1]-a[1])/dt,vy=(z[2]-a[2])/dt;if(P.length<2||this.t-z[0]>.12){vx=0;vy=0}b.vx=clamp(vx,-VMAX,VMAX);b.vy=clamp(vy,-VMAX,VMAX);b.w[0]=b.vy/b.r*.6;b.w[1]=b.vx/b.r*.6;b.w[2]=rnd(-6,6);b.repos=0}

  /* La balle repart toute seule vers un bord ouvert (ou saute sur place) : rend la vitesse à lui donner. vers : 'g', 'd', 'h' ou ''. */
  elan(b,vers){const{L,H,G}=this,r=b.r;
    if(this.aPlat()){const a=vers==='g'?Math.PI:vers==='d'?0:vers==='h'?-Math.PI/2:vers==='b'?Math.PI/2:rnd(0,6.283),s=vers?Math.sqrt(2*b.o.roule*105*(Math.max(L,H)))*1.25+6:rnd(7,13),da=vers?rnd(-.35,.35):0;return[Math.cos(a+da)*s,Math.sin(a+da)*s]}
    const haut=clamp(b.y-r,0,H);
    if(vers==='h'){const vy=Math.sqrt(2*G*(b.y+r*1.2))*rnd(1.12,1.3);return[rnd(-2.5,2.5),-vy]}
    if(vers==='g'||vers==='d'){const h=clamp(rnd(.28,.62)*H,r,Math.max(r,haut)),vy=Math.sqrt(2*G*h),T=2*vy/G,dist=vers==='d'?L+r*.5-b.x:b.x+r*.5,t=rnd(.42,.82)*T;return[(vers==='d'?1:-1)*Math.max(dist/t,2.2),-vy]}
    const h=clamp(rnd(.3,.7)*H,r,Math.max(r,haut)),vy=Math.sqrt(2*G*h);return[rnd(-.5,.5)*L*G/(2.2*vy),-vy]}

  /* ce que le dessin attend (rendu.js) */
  scene(extra){const balles=this.balles.filter(b=>b.etat!=='parti').map(b=>{const v=Math.hypot(b.vx,b.vy),flou=[];
      if(v>16&&b.etat!=='tenu'&&b.trace.length){let i=0;for(const p of b.trace){flou.push([p[0],p[1],.10+.10*i]);i++}}
      return{x:b.x+(b.tremble||0),y:b.y,d:.55+(this.vue==='sol'?b.z:0),r:b.r,k:b.k,q:b.q,type:b.type,c:b.c,chaud:b.chaud,a:b.a,lum:b.o.lum,flou}});
    return Object.assign({t:this.t,L:this.L,H:this.H,balles,chocs:this.chocs,points:this.points},extra)}
  /* à appeler une fois par image, après les pas : garde la traînée de vitesse */
  trace(){for(const b of this.balles){b.trace.push([b.x,b.y]);if(b.trace.length>2)b.trace.shift()}}
}

/* =====================================================================================================================
   LE PLAN DES ÉCRANS : où ils sont accrochés (en mètres, vus depuis le milieu de la pièce), et par où la balle passe de l'un à l'autre
   E : [{id, ty:'mur'|'sol', l, h (mètres), x, y (centre), L, H (diamètres de balle), G}]
   ===================================================================================================================== */
/* les voisins d'un écran, bord par bord. Un bord sans voisin est fermé : la balle y rebondit. */
function voisins(E,id){const A=E.find(e=>e.id===id),V={g:[],d:[],h:[],b:[]};if(!A)return V;
  if(A.ty==='sol'){return V}
  for(const B of E){if(B===A||B.ty==='sol')continue;const dx=B.x-A.x,dy=B.y-A.y,gx=Math.abs(dx)-(A.l+B.l)/2,gy=Math.abs(dy)-(A.h+B.h)/2;
    if(gx>=0||gx>=gy)V[dx>0?'d':'g'].push(B.id);if(gy>=0&&(gx<0||gy>gx*.6)||gy>gx&&gx<0)V[dy>0?'b':'h'].push(B.id)}
  const sol=E.find(e=>e.ty==='sol');if(sol&&!V.b.length)V.b.push(sol.id);return V}
/* La balle sort de A par un bord : chez qui arrive-t-elle, par où, à quelle vitesse, et après combien de temps de vol ?
   s : {bord, p, vx, vy} chez A. Rend {a:id, e:{genre, bord|x,y, p, vx, vy}, vol} ou null. */
function trajet(E,id,s){const A=E.find(e=>e.id===id);if(!A)return null;const C=voisins(E,id)[s.bord]||[];if(!C.length)return null;
  const lat=s.bord==='g'||s.bord==='d',px=lat?A.x+(s.bord==='d'?A.l/2:-A.l/2):A.x-A.l/2+s.p*A.l,py=lat?A.y-A.h/2+s.p*A.h:A.y+(s.bord==='b'?A.h/2:-A.h/2);
  let B=null,best=1e9;for(const c of C){const X=E.find(e=>e.id===c);if(!X)continue;let sc;
    if(X.ty==='sol')sc=50;else if(lat)sc=Math.abs(X.y-py)/(X.h+.01)+Math.abs(X.x-px)*.25+(X.y+X.h/2<py&&s.vy>=0?2:0);else sc=Math.abs(X.x-px)/(X.l+.01)+Math.abs(X.y-py)*.25;
    if(sc<best){best=sc;B=X}}
  if(!B)return null;const kv=Math.sqrt(B.G/A.G);let vx=s.vx*kv,vy=s.vy*kv,e,qx,qy;
  if(B.ty==='sol'){const xs=E.filter(e=>e.ty!=='sol'),x0=Math.min(...xs.map(e=>e.x-e.l/2)),x1=Math.max(...xs.map(e=>e.x+e.l/2));
    e={genre:'face',x:x1>x0?.15+.7*(px-x0)/(x1-x0):.5,y:.3,vx:vx*.7,vy:Math.abs(vy)*.3+2};return{a:B.id,e,vol:.5}}
  const haut=B.y-B.h/2,bas=B.y+B.h/2,gau=B.x-B.l/2,dro=B.x+B.l/2,m=.12;
  if(lat){const d=s.bord==='d'?1:-1;qx=d>0?gau:dro;const chute=.05*Math.abs(qx-px);
    if(py+chute<haut-.02){/* le voisin est plus bas : elle lui tombe dedans par le haut, près du coin */
      e={genre:'bord',bord:'h',p:d>0?.16:.84,vx,vy:Math.max(vy,0)+Math.abs(vx)*.35+3};qx=d>0?gau+B.l*.16:dro-B.l*.16;qy=haut}
    else if(py>bas+.02){/* le voisin est plus haut : elle y entre par le côté, en montant */
      e={genre:'bord',bord:d>0?'g':'d',p:.86,vx,vy:-Math.max(Math.abs(vy),Math.sqrt(2*B.G*B.H*.35))};qy=bas-B.h*.14}
    else{qy=clamp(py+chute,haut+B.h*m,bas-B.h*m);e={genre:'bord',bord:d>0?'g':'d',p:(qy-haut)/B.h,vx,vy}}}
  else if(s.bord==='h'){qy=bas;qx=px>=gau&&px<=dro?clamp(px,gau+B.l*m,dro-B.l*m):B.x>A.x?gau+B.l*.2:dro-B.l*.2;
    e={genre:'bord',bord:'b',p:(qx-gau)/B.l,vx,vy:-Math.max(Math.abs(vy)*.85,Math.sqrt(2*B.G*B.H*.45))}}
  else{qy=haut;qx=px>=gau&&px<=dro?clamp(px,gau+B.l*m,dro-B.l*m):B.x>A.x?gau+B.l*.2:dro-B.l*.2;e={genre:'bord',bord:'h',p:(qx-gau)/B.l,vx,vy:Math.abs(vy)+3}}
  return{a:B.id,e,vol:clamp(.24+.17*Math.hypot(qx-px,qy-py),.28,.8)}}
/* un plan par défaut pour un écran qui arrive : à droite des autres, à hauteur des yeux ; l'image au sol en bas */
function place(E,e){if(e.ty==='sol')return{x:0,y:2.4};const M=E.filter(x=>x.ty!=='sol'&&x.id!==e.id&&x.x!=null);if(!M.length)return{x:0,y:1.2};
  const d=Math.max(...M.map(x=>x.x+x.l/2));return{x:+(d+.45+e.l/2).toFixed(2),y:1.2}}
/* la taille d'un écran d'après sa classe et la forme de son image */
function mesure(sz,lpx,hpx){const T=TAILLES[sz]||TAILLES.pc,couche=lpx>=hpx,pt=T.h,gd=pt*Math.max(lpx,hpx)/Math.max(1,Math.min(lpx,hpx)),L=T.u*(couche?lpx/hpx:1),H=T.u*(couche?1:hpx/lpx);
  return{l:+(couche?gd:pt).toFixed(3),h:+(couche?pt:gd).toFixed(3),L:+L.toFixed(3),H:+H.toFixed(3),G:T.G}}

/* ---------- la patate chaude : les gages ([émoji, texte], {n} = le prénom) ---------- */
const GAGES=[
  ['🔥','{n} souffle sur ses doigts et fait le tour de la pièce en criant « Chaud devant ! ».'],
  ['🥔','{n} imite une patate qui roule, par terre ou sur le canapé, pendant dix secondes.'],
  ['🧯','{n} joue le pompier : sirène à la bouche, il ou elle « éteint » trois invités.'],
  ['🎤','{n} chante le refrain d’une chanson qui parle de feu, de soleil ou de chaleur.'],
  ['🕺','{n} danse comme si le sol brûlait, jusqu’à la prochaine explosion.'],
  ['🧊','{n} va chercher un glaçon et le garde dans la main jusqu’à ce qu’il fonde… ou jusqu’à la prochaine manche.'],
  ['🤹','{n} jongle avec trois objets imaginaires et salue sous les applaudissements.'],
  ['🍟','{n} énumère dix façons de cuisiner la pomme de terre, sans reprendre son souffle.'],
  ['🌋','{n} mime un volcan qui entre en éruption, bruitages compris.'],
  ['🧤','{n} fait un compliment brûlant à la personne à sa gauche.'],
  ['📣','{n} commente en direct, façon match de foot, tout le début de la manche suivante.'],
  ['🥵','{n} s’évente avec ce qui lui tombe sous la main et réclame de l’air, façon tragédie.'],
  ['🎩','{n} fait un tour de magie avec ce qu’il ou elle a dans les poches. Raté ou réussi, on applaudit.'],
  ['🐉','{n} crache du feu comme un dragon sur trois invités, qui doivent s’écrouler.'],
  ['🏓','{n} mime un échange de ping-pong au ralenti avec la personne en face.'],
  ['🚒','{n} sert un verre d’eau à la personne de son choix, en courant, sans en renverser.'],
  ['💃','{n} fait la boule à facettes : il ou elle tourne sur place, bras levés, pendant que tout le monde chante.'],
  ['🫠','{n} fond sur place, très lentement, jusqu’au sol.']];

return{OBJETS,TAILLES,TEINTES,GAGES,rvb,Boite,voisins,trajet,place,mesure,clamp,rnd,hasard,lis,quatHasard,VMAX,PLONGE,SAUT};
})();
