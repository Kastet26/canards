/* Le tueur de la ville : Brumont, la ville vue du ciel, de nuit. Ce fichier contient le plan (toujours le même) et son dessin.
   Le plan est écrit en fractions de l'image (u de gauche à droite, v de haut en bas). Les distances se mesurent en « pas » :
   la carte fait 100 pas de haut et 100 × asp de large (asp = forme de l'image, entre 1,33 et 1,9), un pas vaut 20 m. */
const VILLE=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2;
/* le fleuve (la Brume), d'ouest en est, et sa demi-largeur en pas */
const RIV=[[-.06,.5],[.1,.522],[.25,.55],[.4,.53],[.55,.555],[.7,.58],[.85,.57],[1.06,.588]];
const interp=(P,u)=>{if(u<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(u<=P[i][0]){const a=P[i-1],b=P[i],k=(u-a[0])/(b[0]-a[0]),s=k*k*(3-2*k);return mix(a[1],b[1],s)}return P.at(-1)[1]};
const rivV=u=>interp(RIV,u),rivL=u=>mix(2.3,4.6,clamp((u-.3)/.7,0,1)**1.4);
/* les six quartiers : trois au nord du fleuve, trois au sud */
const BORD={n:[.335,.675],s:[.355,.665]};
const quartier=(u,v)=>v<rivV(u)?(u<BORD.n[0]?'G':u<BORD.n[1]?'C':'P'):(u<BORD.s[0]?'U':u<BORD.s[1]?'S':'H');
const BATS=[[.065,.235],[.275,.215],[.085,.42],[.385,.2],[.625,.22],[.415,.43],[.775,.285],[.905,.25],[.745,.435],[.075,.68],[.3,.66],[.3,.9],[.445,.665],[.61,.905],[.715,.69],[.935,.885]];
const ANT=[[.52,.16],[.965,.385],[.56,.955],[.03,.6]];
/* les deux grandes avenues (nord et sud) coupent les limites de quartiers : c'est là que sont quatre des caméras, les trois autres sont sur les ponts */
const AVN=[[-.05,.355],[.2,.346],[.335,.35],[.5,.356],[.675,.35],[.85,.342],[1.05,.35]],AVS=[[-.05,.75],[.2,.76],[.355,.755],[.5,.748],[.665,.755],[.85,.758],[1.05,.75]];
const PONTS=[.105,.5,.83];
const CAM=[[BORD.n[0],1],[BORD.n[1],1],[BORD.s[0],2],[BORD.s[1],2],[PONTS[0],0],[PONTS[1],0],[PONTS[2],0]].map(([u,k])=>[u,k===1?interp(AVN,u):k===2?interp(AVS,u):rivV(u)]);
const RAIL=[[.165,-.02],[.17,.2],[.18,.36],[.205,.53],[.235,.72],[.245,1.02]];
const LIEUX={cathedrale:[.505,.265],commissariat:[.585,.44],gare:[.172,.255],port:[.9,.47],phare:[.972,.55],usine:[.105,.865],stade:[.455,.86],foire:[.575,.685],parc:[.82,.855],hopital:[.915,.675],chapelle:[.715,.935]};
/* d'où viennent les bruits de fond, et jusqu'où on les entend (en pas) */
const SOURCES={cloches:[LIEUX.cathedrale,LIEUX.chapelle],corne:[LIEUX.port],manege:[LIEUX.foire],sirene:[LIEUX.hopital],usine:[LIEUX.usine]},PORTEE={cloches:40,train:30,corne:44,manege:38,sirene:40,usine:40};
const monde=(p,asp)=>[p[0]*asp*100,p[1]*100],dist=(a,b,asp)=>Math.hypot((a[0]-b[0])*asp*100,(a[1]-b[1])*100);
function dSeg(p,a,b,asp){const[px,py]=monde(p,asp),[ax,ay]=monde(a,asp),[bx,by]=monde(b,asp),dx=bx-ax,dy=by-ay,t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(px-ax-dx*t,py-ay-dy*t)}
const dRail=(p,asp)=>Math.min(...RAIL.slice(1).map((b,i)=>dSeg(p,RAIL[i],b,asp)));
const entendDe=(p,asp)=>Object.keys(PORTEE).filter(k=>k==='train'?dRail(p,asp)<=PORTEE.train:SOURCES[k].some(s=>dist(p,s,asp)<=PORTEE[k]));
const V={RIV,rivV,rivL,quartier,BATS,ANT,CAM,RAIL,LIEUX,SOURCES,PORTEE,monde,dist,dRail,BORD,
  forme:(w,h)=>clamp(w/h,1.33,1.9),qBat:BATS.map(b=>quartier(b[0],b[1])),
  dAnt:(b,a,asp)=>dist(BATS[b],ANT[a],asp),entend:(b,asp)=>entendDe(BATS[b],asp)};

/* ================= le dessin : une fois pour toutes dans une image, puis la vie par-dessus à chaque instant ================= */
function alea(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rvb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),ton=(h,k)=>'rgb('+rvb(h).map(v=>Math.round(clamp(v*k,0,255))).join()+')';
function lueur(r,g,b){const o=document.createElement('canvas');o.width=o.height=64;const x=o.getContext('2d'),G=x.createRadialGradient(32,32,0,32,32,32);
  G.addColorStop(0,`rgba(${r},${g},${b},1)`);G.addColorStop(.1,`rgba(${r},${g},${b},.8)`);G.addColorStop(.3,`rgba(${r},${g},${b},.26)`);G.addColorStop(.6,`rgba(${r},${g},${b},.07)`);G.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=G;x.fillRect(0,0,64,64);return o}
let LUEURS=null;
const STYLES={G:{th:.05,cw:10.4,ch:8.2,rue:1.5,t:'ilot',toits:['#27313f','#2c3645','#222b38','#313c4b','#2a2f3a']},
  C:{th:-.2,cw:7.8,ch:6.8,rue:1.2,t:'ilot',toits:['#3d2b27','#46312a','#34272a','#4b362c','#2f2b31','#3a2e2b']},
  P:{th:.13,cw:9.2,ch:6.6,rue:1.3,t:'ilot',toits:['#2a3039','#3b302a','#26313b','#41352b','#2d3540']},
  U:{th:-.04,cw:13,ch:9.6,rue:1.8,t:'hangar',toits:['#2d333b','#343a42','#272c33','#30363d']},
  S:{th:.09,cw:9.8,ch:7.4,rue:1.5,t:'barre',toits:['#2c3038','#31363f','#363c46','#2a2e35']},
  H:{th:-.13,cw:8.6,ch:7.6,rue:1.4,t:'villa',toits:['#3c2d28','#2f3238','#42312a','#352a2c','#2d3136']}};

V.peint=function(larg,haut,asp){
  LUEURS=LUEURS||{chaud:lueur(255,178,96),froid:lueur(206,226,255),blanc:lueur(255,246,225),rouge:lueur(255,60,50),bleu:lueur(70,130,255),vert:lueur(80,255,150),or:lueur(255,214,120),rose:lueur(255,90,170),cyan:lueur(80,230,255)};
  const cv=document.createElement('canvas');cv.width=Math.round(larg);cv.height=Math.round(haut);
  const c=cv.getContext('2d',{willReadFrequently:true}),s=cv.height/100,WP=asp*100,rnd=alea(2612),R=(a,b)=>a+(b-a)*rnd(),pick=a=>a[rnd()*a.length|0],e=mix(.86,1.04,clamp((asp-1.33)/.57,0,1));
  c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  const W=p=>[p[0]*WP,p[1]*100],yR=x=>rivV(x/WP)*100,lR=x=>rivL(x/WP),L={};for(const k in LIEUX)L[k]=W(LIEUX[k]);
  const rail=RAIL.map(W),lin=(P,y)=>{if(y<=P[0][1])return P[0][0];for(let n=1;n<P.length;n++)if(y<=P[n][1]){const a=P[n-1],b=P[n];return mix(a[0],b[0],(y-a[1])/(b[1]-a[1]))}return P.at(-1)[0]};
  const xRail=y=>lin(rail,y),yAvN=x=>interp(AVN,x/WP)*100,yAvS=x=>interp(AVS,x/WP)*100,bats=BATS.map(W),ants=ANT.map(W);
  const lampes=[],lampe=(x,y,k='chaud',r=2.3,a=.6)=>lampes.push([x,y,k,r,a]);
  /* où l'on ne construit pas : le fleuve et ses quais, les boulevards, la voie ferrée, les monuments, les bâtiments suspects */
  const Z=[],zone=(p,r)=>Z.push([p[0],p[1],r]);
  zone(L.cathedrale,8.8*e);zone([L.cathedrale[0]-8*e,L.cathedrale[1]],4.5*e);zone(L.commissariat,4.6*e);for(const y of[19,23.5,28,32])zone([xRail(y)+2.2*e,y],5*e);
  zone(L.usine,9.6*e);zone([L.usine[0]+6*e,L.usine[1]+3*e],6*e);zone(L.stade,10.2*e);zone([L.stade[0]-4*e,L.stade[1]],8*e);zone([L.stade[0]+4*e,L.stade[1]],8*e);zone(L.foire,7.4*e);zone([L.foire[0]-3*e,L.foire[1]],5.5*e);zone([L.foire[0]+3*e,L.foire[1]],5.5*e);
  zone(L.parc,10.6*e);zone([L.parc[0]-4*e,L.parc[1]+1],8.5*e);zone([L.parc[0]+4*e,L.parc[1]-1],8.5*e);zone(L.hopital,6.6*e);zone(L.chapelle,5.6*e);
  for(const b of bats)zone(b,4.1);for(const a of ants)zone(a,2.7);
  const quaiPort=x=>x>.775*WP?5.4:0;
  const libre=(x,y)=>{const yr=yR(x),nord=y<yr;if(Math.abs(y-yr)<lR(x)+2.7+(nord?quaiPort(x):0))return false;for(const b of nord?BORD.n:BORD.s)if(Math.abs(x-b*WP)<1.8)return false;
    if(Math.abs(y-(nord?yAvN(x):yAvS(x)))<1.75)return false;if(Math.abs(x-xRail(y))<2.5)return false;for(const z of Z)if(Math.hypot(x-z[0],y-z[1])<z[2])return false;return true};

  /* ---------- le sol ---------- */
  c.fillStyle='#0c0f15';c.fillRect(0,0,WP,100);
  for(let i=0;i<900;i++){c.fillStyle=`rgba(${rnd()<.5?'255,255,255':'0,0,0'},${R(.01,.035)})`;const r=R(.6,3);c.fillRect(R(0,WP),R(0,100),r,r*R(.5,1.6))}

  /* ---------- outils de dessin ---------- */
  const ecl=(nx,ny,th)=>1+.24*(-(nx*Math.cos(th)-ny*Math.sin(th))*.707-(nx*Math.sin(th)+ny*Math.cos(th))*.707);
  function pans(x,y,w,h,col,th,enX){/* toit à deux pans : la pente tournée vers la lune (nord-ouest) est plus claire */
    if(enX){c.fillStyle=ton(col,ecl(0,-1,th));c.fillRect(x,y,w,h/2+.02);c.fillStyle=ton(col,ecl(0,1,th));c.fillRect(x,y+h/2,w,h/2)}
    else{c.fillStyle=ton(col,ecl(-1,0,th));c.fillRect(x,y,w/2+.02,h);c.fillStyle=ton(col,ecl(1,0,th));c.fillRect(x+w/2,y,w/2,h)}
    c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=.07;c.strokeRect(x,y,w,h);c.strokeStyle='rgba(255,255,255,.07)';c.beginPath();if(enX){c.moveTo(x,y+h/2);c.lineTo(x+w,y+h/2)}else{c.moveTo(x+w/2,y);c.lineTo(x+w/2,y+h)}c.stroke();
    if(rnd()<.3){c.fillStyle='#15181d';const a=R(.15,.85);c.fillRect(enX?x+w*a:x+w*.3,enX?y+h*.3:y+h*a,.26,.26)}}
  function croupe(x,y,w,h,col,th){const cx=x+w/2,cy=y+h/2,F=[[x,y,x+w,y,0,-1],[x+w,y,x+w,y+h,1,0],[x+w,y+h,x,y+h,0,1],[x,y+h,x,y,-1,0]];for(const[a,b,d,f,nx,ny]of F){c.fillStyle=ton(col,ecl(nx,ny,th));c.beginPath();c.moveTo(a,b);c.lineTo(d,f);c.lineTo(cx,cy);c.fill()}c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.06;c.strokeRect(x,y,w,h)}
  function plat(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=.08;c.strokeRect(x,y,w,h);c.strokeStyle='rgba(255,255,255,.08)';c.lineWidth=.06;c.strokeRect(x+.18,y+.18,w-.36,h-.36);
    for(let i=0;i<w*h/5;i++){c.fillStyle=rnd()<.5?'#474d57':'#1a1d22';c.fillRect(x+R(.3,w-.7),y+R(.3,h-.7),R(.2,.5),R(.2,.4))}}
  function scie(x,y,w,h,col,th){const enX=w>=h,n=Math.max(2,Math.round((enX?w:h)/1.05)),p=(enX?w:h)/n;for(let i=0;i<n;i++){c.fillStyle=ton(col,.82);enX?c.fillRect(x+i*p,y,p,h):c.fillRect(x,y+i*p,w,p);c.fillStyle=ton(col,1.42);enX?c.fillRect(x+i*p,y,p*.34,h):c.fillRect(x,y+i*p,w,p*.34)}c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=.09;c.strokeRect(x,y,w,h)}
  function arbre(x,y,r,k=1){c.fillStyle='rgba(0,0,0,.42)';c.beginPath();c.arc(x+r*.35,y+r*.45,r,0,TAU);c.fill();c.fillStyle=ton(pick(['#10271a','#0f2418','#13291c','#0d2016']),k);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle=ton('#1c3d28',k);c.beginPath();c.arc(x-r*.28,y-r*.28,r*.55,0,TAU);c.fill();c.fillStyle=ton('#27503a',k);c.beginPath();c.arc(x-r*.4,y-r*.4,r*.22,0,TAU);c.fill()}
  const ombre=(th,d=.5)=>[Math.cos(-th)*d*.62-Math.sin(-th)*d*.78,Math.sin(-th)*d*.62+Math.cos(-th)*d*.78];
  const poly=(P,col)=>{c.fillStyle=col;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()};
  const trait=(P,col,l)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()};

  /* ---------- un pâté de maisons ---------- */
  const pates=[];
  function pate(cx,cy,w,h,st){const th=st.th;pates.push([cx,cy,Math.hypot(w,h)/2]);c.save();c.translate(cx,cy);c.rotate(th);const[ox,oy]=ombre(th),B=[];
    c.fillStyle=st.t==='villa'?'#0d1612':st.t==='barre'?'#12151b':'#0a0c11';c.fillRect(-w/2,-h/2,w,h);
    if(st.t==='ilot'&&Math.min(w,h)<4.6){/* trop petit pour une cour : une seule rangée de maisons */
      if(w>=h){let x=-w/2;while(x<w/2-.3){let l=R(1.5,3.2);if(w/2-x-l<1.3)l=w/2-x;B.push([x,-h/2,l,h,h>2.6&&l<h?0:1]);x+=l}}else{let y=-h/2;while(y<h/2-.3){let l=R(1.5,3.2);if(h/2-y-l<1.3)l=h/2-y;B.push([-w/2,y,w,l,w>2.6&&l<w?1:0]);y+=l}}}
    else if(st.t==='ilot'){const d=clamp(Math.min(w,h)*R(.27,.33),1.4,2.5),rang=(x0,x1,f)=>{let x=x0;while(x<x1-.3){let l=R(1.5,3.6);if(x1-x-l<1.3)l=x1-x;if(rnd()>.04)f(x,l,d*R(.86,1.12));x+=l}};
      rang(-w/2,w/2,(x,l,p)=>B.push([x,-h/2,l,p,1]));rang(-w/2,w/2,(x,l,p)=>B.push([x,h/2-p,l,p,1]));rang(-h/2+d,h/2-d,(y,l,p)=>B.push([-w/2,y,p,l,0]));rang(-h/2+d,h/2-d,(y,l,p)=>B.push([w/2-p,y,p,l,0]));
      if(rnd()<.22)B.push([-R(.5,1),-R(.4,.8),R(1.2,2),R(1,1.6),1])}
    else if(st.t==='hangar'){const n=w>11&&rnd()<.7?2:1,g=1.3,lw=(w-.9-(n-1)*g)/n;for(let i=0;i<n;i++){const hh=Math.max(2,h-.9-(h>6&&rnd()<.4?R(1.5,3):0));B.push([-w/2+.45+i*(lw+g),-h/2+.45,lw,hh,2])}}
    else if(st.t==='barre'){const n=h<5?1:rnd()<.5?2:3;if(w<5)B.push([-w/2+.5,-h/2+.5,w-1,Math.min(h-1,2.2),3]);else if(h>4&&w>8&&rnd()<.3){for(let i=0;i<3;i++)B.push([-w/2+.9+i*(w-2.6)/2.4,-h/2+R(.7,1.4),2.3,2.3,3])}else for(let i=0;i<n;i++)B.push([-w/2+.7,n>1?-h/2+.7+i*(h-1.4-1.7)/(n-1):-.85,w*R(.62,.8),1.7,3]);
      if(w>5)for(let i=0;i<16;i++){c.fillStyle=pick(['#2a2f38','#3a3f48','#4a2a28','#283848','#1d2026']);c.fillRect(w/2-R(1.1,2.3),-h/2+.7+i*(h-1.6)/16,.72,.3)}}
    else{const nx=Math.max(1,Math.floor(w/2.5)),ny=Math.max(1,Math.floor(h/2.5));for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=-w/2+(i+.5)*w/nx,y=-h/2+(j+.5)*h/ny;if(rnd()<.9)B.push([x-R(.7,.9),y-R(.6,.8),R(1.3,1.7),R(1.1,1.5),4]);}}
    c.fillStyle='rgba(0,0,0,.5)';for(const b of B)c.fillRect(b[0]+ox*(b[4]===3?1.9:1),b[1]+oy*(b[4]===3?1.9:1),b[2],b[3]);
    for(const b of B){const col=pick(st.toits);if(b[4]===2)scie(b[0],b[1],b[2],b[3],col,th);else if(b[4]===3)plat(b[0],b[1],b[2],b[3],col);else if(b[4]===4)croupe(b[0],b[1],b[2],b[3],col,th);else pans(b[0],b[1],b[2],b[3],col,th,b[4]===1)}
    if(st.t==='villa'){for(let i=0;i<w*h/7;i++)arbre(R(-w/2+.4,w/2-.4),R(-h/2+.4,h/2-.4),R(.32,.55))}
    else if(st.t==='ilot'&&rnd()<.35)arbre(R(-.6,.6),R(-.5,.5),R(.4,.6));else if(st.t==='barre')for(let i=0;i<4;i++)arbre(R(-w/2+.6,w/2-2.6),R(-h/2+.6,h/2-.6),R(.35,.55));
    c.restore();
    /* les réverbères : au milieu des rues qui longent le pâté */
    const co=Math.cos(th),si=Math.sin(th),m=st.rue/2,pose=(a,b)=>{const x=cx+a*co-b*si,y=cy+a*si+b*co;if(rnd()<.93)lampe(x,y,rnd()<.82?'chaud':'or',R(2,2.7),R(.42,.7))};
    for(let a=-w/2+R(0,1.4);a<w/2;a+=5.4){pose(a,-h/2-m);pose(a+2.7,h/2+m)}for(let b=-h/2+R(0,1.4);b<h/2;b+=5.4){pose(-w/2-m,b);pose(w/2+m,b+2.7)}
    /* quelques fenêtres de toit et enseignes allumées */
    for(const b of B){if(rnd()<.13){const a=b[0]+R(.2,b[2]-.2),d=b[1]+R(.2,b[3]-.2);lampe(cx+a*co-d*si,cy+a*si+d*co,pick(['blanc','or','chaud']),R(.55,.9),R(.5,.9))}}
    if(st===STYLES.C||st===STYLES.P){if(rnd()<.22)lampe(cx+R(-w/2,w/2),cy+R(-h/2,h/2),pick(['rose','cyan','vert']),R(1,1.5),.5)}}
  for(const k in STYLES){const st=STYLES[k],co=Math.cos(st.th),si=Math.sin(st.th),ox=WP/2,oy=50,PTS=[[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]];
    /* un pâté entier s'il tient ; sinon on le coupe en deux, puis encore en deux, pour épouser les monuments et les boulevards */
    const place=(a,b,w,h,n)=>{const x=ox+a*co-b*si,y=oy+a*si+b*co;if(x<-8||x>WP+8||y<4||y>108)return;
      if(PTS.every(([p,q])=>{const X=x+(p*w/2)*co-(q*h/2)*si,Y=y+(p*w/2)*si+(q*h/2)*co;return quartier(clamp(X/WP,0,1),Y/100)===k&&libre(X,Y)}))return pate(x,y,w,h,st);
      if(n>=2)return;const g=st.rue*.75;if(w>=h){const w2=(w-g)/2;if(w2<2.2)return;place(a-(w2+g)/2,b,w2,h,n+1);place(a+(w2+g)/2,b,w2,h,n+1)}else{const h2=(h-g)/2;if(h2<2.2)return;place(a,b-(h2+g)/2,w,h2,n+1);place(a,b+(h2+g)/2,w,h2,n+1)}};
    for(let i=-34;i<=34;i++)for(let j=-24;j<=24;j++)place(i*st.cw+(j%2?st.cw*.18:0),j*st.ch,st.cw-st.rue,st.ch-st.rue,0)}
  /* la verdure dans les coins restés vides */
  for(let i=0;i<2600;i++){const x=R(0,WP),y=R(13,100);if(!libre(x,y)||pates.some(p=>Math.hypot(x-p[0],y-p[1])<p[2]+.6))continue;arbre(x,y,R(.35,.75))}

  /* ---------- le fleuve ---------- */
  const haut_=[],bas_=[];for(let x=-2;x<=WP+2;x+=1){haut_.push([x,yR(x)-lR(x)]);bas_.push([x,yR(x)+lR(x)])}
  const eau=new Path2D();haut_.forEach((p,i)=>i?eau.lineTo(p[0],p[1]):eau.moveTo(p[0],p[1]));for(let i=bas_.length-1;i>=0;i--)eau.lineTo(bas_[i][0],bas_[i][1]);eau.closePath();
  /* les quais : une bande de pierre claire, puis l'eau */
  c.strokeStyle='#1b1f27';c.lineWidth=3.4;c.stroke(eau);c.strokeStyle='#333844';c.lineWidth=.7;c.stroke(eau);
  /* le terre-plein du port, au nord-est */
  {const P=[];for(let x=.775*WP;x<=WP+2;x+=1)P.push([x,yR(x)-lR(x)-quaiPort(x)-1.2]);for(let x=WP+2;x>=.775*WP;x-=1)P.push([x,yR(x)-lR(x)+.2]);poly(P,'#1b1f26');c.strokeStyle='rgba(214,170,60,.35)';c.lineWidth=.12;c.setLineDash([.8,.8]);c.beginPath();for(let x=.785*WP;x<=WP;x+=1)c.lineTo(x,yR(x)-lR(x)-.8);c.stroke();c.setLineDash([])}
  {const g=c.createLinearGradient(0,45,0,65);g.addColorStop(0,'#06202b');g.addColorStop(.5,'#082a38');g.addColorStop(1,'#061c27');c.fillStyle=g;c.fill(eau)}
  c.save();c.clip(eau);for(let i=0;i<520;i++){const x=R(0,WP),y=yR(x)+R(-1,1)*lR(x),l=R(.6,2.4);c.strokeStyle=`rgba(140,200,220,${R(.03,.1)})`;c.lineWidth=R(.05,.12);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y+R(-.18,.18),x+l,y);c.stroke()}
  /* le reflet de la lune */
  {const x=.62*WP,y=yR(x),g=c.createRadialGradient(x,y,0,x,y,9);g.addColorStop(0,'rgba(190,220,240,.2)');g.addColorStop(1,'rgba(190,220,240,0)');c.fillStyle=g;c.fillRect(x-10,y-6,20,12)}c.restore();

  /* ---------- boulevards, quais et ponts ---------- */
  const routes=[];
  function boulevard(P,l=2.3,k='froid',pas=3.1){trait(P,'#07090d',l+.5);trait(P,'#1a1e27',l);c.setLineDash([.9,1.1]);trait(P,'rgba(210,215,225,.2)',.1);c.setLineDash([]);routes.push(P);
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d;for(let t=R(0,pas);t<d;t+=pas){const x=a[0]+(b[0]-a[0])*t/d,y=a[1]+(b[1]-a[1])*t/d,cote=Math.round(t/pas)%2?1:-1;lampe(x+nx*cote*(l/2+.25),y+ny*cote*(l/2+.25),k,2.3,.5)}}}
  const courbe=f=>{const P=[];for(let x=-2;x<=WP+2;x+=2)P.push([x,f(x)]);return P};
  boulevard(courbe(yAvN));boulevard(courbe(yAvS));
  boulevard(courbe(x=>yR(x)-lR(x)-1.45-quaiPort(x)),1.9,'chaud',2.9);boulevard(courbe(x=>yR(x)+lR(x)+1.45),1.9,'chaud',2.9);
  for(const b of BORD.n){const x=b*WP;boulevard([[x+1.2,10],[x+.4,22],[x,yAvN(x)],[x-.5,yR(x)-lR(x)-1.4]])}
  for(const b of BORD.s){const x=b*WP;boulevard([[x-.4,yR(x)+lR(x)+1.4],[x,yAvS(x)],[x+.6,88],[x+1.2,102]])}
  /* les trois ponts : de fer (poutrelles), vieux (pierre, piles arrondies), des docks (béton clair) */
  PONTS.forEach((u,i)=>{const x=u*WP,y0=yR(x)-lR(x)-1.3,y1=yR(x)+lR(x)+1.3,l=i===1?2.7:2.2;
    c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x-l/2+.5,y0+.6,l,y1-y0);
    if(i===1){for(let y=y0+1.7;y<y1-1;y+=2.2){c.fillStyle='#2b2e36';c.beginPath();c.ellipse(x,y,l/2+.55,.5,0,0,TAU);c.fill()}}
    c.fillStyle=['#232a33','#3a3632','#353a42'][i];c.fillRect(x-l/2,y0,l,y1-y0);c.fillStyle='#161a21';c.fillRect(x-l/2+.32,y0,l-.64,y1-y0);
    if(i===0){c.strokeStyle='#3d4753';c.lineWidth=.1;for(let y=y0;y<y1-.8;y+=1.1){c.beginPath();c.moveTo(x-l/2,y);c.lineTo(x+l/2,y+1.1);c.moveTo(x+l/2,y);c.lineTo(x-l/2,y+1.1);c.stroke()}}
    c.setLineDash([.6,.7]);trait([[x,y0],[x,y1]],'rgba(210,215,225,.22)',.08);c.setLineDash([]);routes.push([[x,y0-1],[x,y1+1]]);
    for(let y=y0+.6;y<y1;y+=1.9){lampe(x-l/2,y,i?'chaud':'froid',1.9,.6);lampe(x+l/2,y+.95,i?'chaud':'froid',1.9,.6)}});

  /* ---------- la voie ferrée et la gare ---------- */
  trait(rail,'#08090c',3.3);trait(rail,'#1b1c20',2.7);
  for(const d of[-.82,0,.82])for(const o of[-.13,.13])trait(rail.map(p=>[p[0]+d+o,p[1]]),'rgba(150,158,170,.5)',.06);
  {const y0=yR(xRail(53))-lR(xRail(53))-.6,y1=yR(xRail(53))+lR(xRail(53))+.6;c.strokeStyle='#39424d';c.lineWidth=.14;for(let y=y0;y<y1;y+=.9){const x=xRail(y);c.beginPath();c.moveTo(x-1.5,y);c.lineTo(x+1.5,y+.9);c.moveTo(x+1.5,y);c.lineTo(x-1.5,y+.9);c.stroke()}trait([[xRail(y0)-1.5,y0],[xRail(y1)-1.5,y1]],'#46505c',.16);trait([[xRail(y0)+1.5,y0],[xRail(y1)+1.5,y1]],'#46505c',.16)}
  for(let y=12;y<100;y+=R(7,13)){lampe(xRail(y)+1.25,y,rnd()<.5?'rouge':'vert',.8,.75)}
  {/* la grande halle vitrée, éclairée de l'intérieur */
    const y0=18.5,y1=32.5,l=5.2*e,th=Math.atan2(xRail(y1)-xRail(y0),y1-y0),cx=xRail((y0+y1)/2),cy=(y0+y1)/2,h=y1-y0;c.save();c.translate(cx,cy);c.rotate(-th);
    c.fillStyle='rgba(0,0,0,.55)';c.fillRect(-l/2+.6,-h/2+.7,l,h);
    const g=c.createLinearGradient(-l/2,0,l/2,0);g.addColorStop(0,'#1e3338');g.addColorStop(.5,'#5d7466');g.addColorStop(1,'#223a3e');c.fillStyle=g;c.fillRect(-l/2,-h/2,l,h);
    c.strokeStyle='rgba(8,14,16,.8)';c.lineWidth=.1;for(let y=-h/2;y<=h/2+.01;y+=.7){c.beginPath();c.moveTo(-l/2,y);c.lineTo(l/2,y);c.stroke()}for(const x of[-l/2,-l/4,0,l/4,l/2]){c.lineWidth=x===0?.2:.12;c.beginPath();c.moveTo(x,-h/2);c.lineTo(x,h/2);c.stroke()}
    /* le bâtiment des voyageurs et son horloge */
    const bx=l/2,bw=2.9*e;c.fillStyle='rgba(0,0,0,.5)';c.fillRect(bx+.5,-h/2+1.6,bw,h-2);pans(bx,-h/2+1,bw,h-2,'#2f3a48',-th,false);c.fillStyle='#3a4656';c.fillRect(bx+bw*.15,-1.3,bw*.9,2.6);c.fillStyle='#e9e2c8';c.beginPath();c.arc(bx+bw*.6,0,.62,0,TAU);c.fill();c.strokeStyle='#20242b';c.lineWidth=.09;c.beginPath();c.moveTo(bx+bw*.6,0);c.lineTo(bx+bw*.6,-.42);c.moveTo(bx+bw*.6,0);c.lineTo(bx+bw*.6+.3,.12);c.stroke();
    c.restore();const X=cx+(l/2+bw+2.6)*Math.cos(th),Y=cy;c.fillStyle='#1b1f27';c.fillRect(X-2.2,Y-5.5,5,11);for(let i=0;i<5;i++){c.fillStyle=i%2?'#c9a13a':'#2a2f38';c.fillRect(X-1.4,Y-4+i*1.7,1.25,.6)}
    for(let y=-5;y<=5;y+=2.5){lampe(X+3.2,Y+y,'blanc',2.2,.55);lampe(cx,cy+y*1.1,'or',3.4,.5)}}

  /* ---------- la cathédrale ---------- */
  {const[x,y]=L.cathedrale,k=e;c.save();c.translate(x,y);c.scale(k,k);
    c.fillStyle='#1c1f27';c.beginPath();c.roundRect(-13.5,-5,7.5,10,.6);c.fill();c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=.06;for(let i=-13;i<-6;i+=1){c.beginPath();c.moveTo(i,-5);c.lineTo(i,5);c.stroke()}
    c.fillStyle='rgba(0,0,0,.6)';c.fillRect(-6.5+.9,-1.8+1.1,13,3.6);c.fillRect(.2+.9,-4.3+1.1,3.4,8.6);
    for(let i=-5.6;i<6;i+=1.3){if(i>-.2&&i<4)continue;trait([[i,-2.9],[i,2.9]],'#39434a',.2)}
    pans(-6.5,-1.8,13,3.6,'#3f5252',0,true);pans(.2,-4.3,3.4,8.6,'#3f5252',0,false);c.fillStyle='#374848';c.beginPath();c.arc(6.5,0,1.8,-Math.PI/2,Math.PI/2);c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.08;c.stroke();
    for(const s of[-1,1]){c.fillStyle='rgba(0,0,0,.6)';c.fillRect(-7.4+1.3,s*1.75-1.1+1.6,2.2,2.2);croupe(-7.4,s*1.75-1.1,2.2,2.2,'#56605f',0)}
    c.fillStyle='rgba(0,0,0,.6)';c.beginPath();c.moveTo(1.9,0);c.lineTo(5.6,4.2);c.lineTo(3.1,1.2);c.fill();croupe(.75,-1.15,2.3,2.3,'#6d7c78',0);c.fillStyle='#d9c78a';c.beginPath();c.arc(1.9,0,.16,0,TAU);c.fill();
    /* le sapin de Noël du parvis */
    c.fillStyle='#143522';c.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?.55:1.15;c.lineTo(-10+Math.cos(a)*r,Math.sin(a)*r)}c.fill();c.restore();
    for(let i=0;i<9;i++){const a=i/9*TAU;lampe(x+(-10+Math.cos(a)*.75)*k,y+Math.sin(a)*.75*k,pick(['rouge','or','vert','bleu']),.7,.9)}lampe(x-10*k,y,'or',1.6,.8);
    for(const[a,b]of[[-8.6,0],[-3,3.4],[-3,-3.4],[5,3.2],[5,-3.2],[8.6,0]])lampe(x+a*k,y+b*k,'or',5.2*k,.5);for(let i=0;i<8;i++)lampe(x+(-13+R(0,6.5))*k,y+(i<4?-5.2:5.2)*k,'chaud',2.2,.6)}

  /* ---------- le commissariat ---------- */
  {const[x,y]=L.commissariat,k=e;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#161a21';c.fillRect(-3.6,-3,7.2,6.2);c.fillStyle='rgba(0,0,0,.55)';c.fillRect(-3.6+.6,-3+.7,7.2,1.9);c.fillRect(-3.6+.6,-1.1+.7,1.9,4.3);c.fillRect(1.7+.6,-1.1+.7,1.9,4.3);
    plat(-3.6,-3,7.2,1.9,'#2c3440');plat(-3.6,-1.1,1.9,4.3,'#2a323d');plat(1.7,-1.1,1.9,4.3,'#2a323d');
    for(let i=0;i<3;i++){c.fillStyle='#d9dee6';c.fillRect(-1.25+i*.92,.4,.62,1.25);c.fillStyle='#2456c8';c.fillRect(-1.25+i*.92,.86,.62,.3)}c.restore();
    lampe(x,y+3.6*k,'bleu',3.4,.95);lampe(x-2*k,y+1.4*k,'blanc',2,.5);lampe(x+2*k,y+1.4*k,'blanc',2,.5)}

  /* ---------- le port ---------- */
  {const x0=.79*WP,col=['#7c3027','#28516f','#2f6c46','#8a6b23','#5c6168','#6a2b45'];
    for(let i=0;i<70;i++){const x=R(x0,WP-1),y=yR(x)-lR(x)-R(2.2,5.6),w=1.5,h=.62,v=rnd()<.5;c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x+.25,y+.3,v?h:w,v?w:h);c.fillStyle=ton(pick(col),R(.7,1.05));c.fillRect(x,y,v?h:w,v?w:h);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.05;c.strokeRect(x,y,v?h:w,v?w:h)}
    /* le cargo à quai */
    const cx=.905*WP,cy=yR(cx)-lR(cx)+1.9,lg=15*e;c.save();c.translate(cx,cy);c.rotate(Math.atan2(yR(cx+4)-yR(cx-4),8));poly([[-lg/2+.6,-1.1+.7],[lg/2-1.6,-1.1+.7],[lg/2+.6,.7],[lg/2-1.6,1.8],[-lg/2+.6,1.8]],'rgba(0,0,0,.5)');
    poly([[-lg/2,-1.25],[lg/2-2.2,-1.25],[lg/2,0],[lg/2-2.2,1.25],[-lg/2,1.25]],'#3a1d1c');poly([[-lg/2+.3,-.98],[lg/2-2.4,-.98],[lg/2-.7,0],[lg/2-2.4,.98],[-lg/2+.3,.98]],'#23282f');
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){if(rnd()<.85){c.fillStyle=ton(pick(col),R(.7,1));c.fillRect(-lg/2+3.4+i*1.36,-.9+j*.62,1.24,.52)}}c.fillStyle='#d5d8dc';c.fillRect(-lg/2+.5,-.85,2.2,1.7);c.fillStyle='#8a2a22';c.fillRect(-lg/2+1.1,-.4,.8,.8);c.restore();
    lampe(cx-lg/2+1.5,cy,'blanc',2.6,.8);lampe(cx+lg/2-1,cy+.3,'vert',1.2,.9);lampe(cx,cy,'or',2,.4);
    /* les grues du quai */
    for(const u of[.83,.875,.94]){const x=u*WP+3,y=yR(x)-lR(x);c.fillStyle='rgba(0,0,0,.45)';c.fillRect(x-1+.5,y-4+.7,2,.35);c.fillRect(x-.2+.5,y-4.4+.7,.45,7.8);trait([[x-1,y-4],[x+1,y-4]],'#b08c2c',.3);trait([[x-1,y-1.2],[x+1,y-1.2]],'#b08c2c',.3);trait([[x-1,y-4],[x-1,y-1.2]],'#8f7222',.22);trait([[x+1,y-4],[x+1,y-1.2]],'#8f7222',.22);trait([[x,y-4.6],[x,y+3.2]],'#c79e32',.38);c.fillStyle='#2b3038';c.fillRect(x-.45,y-3.2,.9,.9);lampe(x,y+3.2,'rouge',.9,.9);lampe(x,y-2.7,'blanc',2.2,.55)}
    /* les barques du vieux port et la jetée du phare */
    for(let i=0;i<9;i++){const x=(.69+i*.011)*WP,y=yR(x)-lR(x)+.75+(i%2)*.75;c.save();c.translate(x,y);c.rotate(R(1.2,1.9));c.fillStyle=pick(['#c9c3b2','#8fa9b8','#b8584a','#d8c078']);c.beginPath();c.ellipse(0,0,.62,.24,0,0,TAU);c.fill();c.fillStyle='rgba(0,0,0,.45)';c.fillRect(-.22,-.1,.44,.2);c.restore();if(i%3===0)lampe(x,y,'or',.9,.8)}
    const[px,py]=L.phare,bx=px-1.2,by=yR(bx)-lR(bx)-.2;trait([[bx,by],[px,py]],'#3a3e47',1.15);trait([[bx,by],[px,py]],'#23262d',.6);c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(px+.5,py+.6,1.05,0,TAU);c.fill();c.fillStyle='#e6e2d6';c.beginPath();c.arc(px,py,1.05,0,TAU);c.fill();c.fillStyle='#b3302a';c.beginPath();c.arc(px,py,.72,0,TAU);c.fill();c.fillStyle='#f5f1e4';c.beginPath();c.arc(px,py,.4,0,TAU);c.fill();
    for(let x=x0;x<WP;x+=3.3)lampe(x,yR(x)-lR(x)-R(1.8,5),'froid',3,.5)}

  /* ---------- les usines ---------- */
  const cheminees=[];
  {const[x,y]=L.usine,k=e,H=[[-8,-6.5,9,5.2],[-8,-.3,6.6,6.4],[2.2,-6.8,5.6,8],[-.4,2.4,7.6,4.2]];c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#14171c';c.beginPath();c.roundRect(-9.2,-7.8,18.4,15.4,.8);c.fill();
    c.fillStyle='rgba(0,0,0,.55)';for(const h of H)c.fillRect(h[0]+.8,h[1]+1,h[2],h[3]);for(const h of H)scie(h[0],h[1],h[2],h[3],pick(['#353b44','#3a4049','#30353d']),0);
    for(const[a,b]of[[7.6,3.2],[7.6,5.6]]){c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(a+.6,b+.7,1.05,0,TAU);c.fill();const g=c.createRadialGradient(a-.4,b-.4,.1,a,b,1.1);g.addColorStop(0,'#69717c');g.addColorStop(1,'#2a2f37');c.fillStyle=g;c.beginPath();c.arc(a,b,1.05,0,TAU);c.fill()}
    trait([[1,-1],[1,1.8],[6.4,1.8]],'#4a515c',.16);trait([[-1.2,-1.2],[2,-1.2]],'#4a515c',.16);
    for(const[a,b]of[[-2.6,-.6],[.4,-7.4],[8.4,-3.4]]){trait([[a,b],[a+4.6,b+5.6]],'rgba(0,0,0,.4)',.55);c.fillStyle='#6a4034';c.beginPath();c.arc(a,b,.62,0,TAU);c.fill();c.fillStyle='#120c0b';c.beginPath();c.arc(a,b,.34,0,TAU);c.fill();cheminees.push([x+a*k,y+b*k])}
    c.restore();for(const p of cheminees)lampe(p[0]+.5,p[1]-.5,'rouge',.9,.95);for(const[a,b]of[[-9,-8],[9,-8],[-9,7.6],[9,7.6],[0,-8],[0,7.8],[-1,-.9],[4,2]])lampe(x+a*k,y+b*k,'froid',3.2,.5)}

  /* ---------- le stade ---------- */
  {const[x,y]=L.stade,k=e;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.ellipse(.9,1.1,9.2,6.7,0,0,TAU);c.fill();
    const g=c.createRadialGradient(0,0,4,0,0,9.4);g.addColorStop(0,'#2a2e36');g.addColorStop(.6,'#4a505b');g.addColorStop(1,'#30353e');c.fillStyle=g;c.beginPath();c.ellipse(0,0,9.2,6.7,0,0,TAU);c.fill();
    c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.07;for(let i=0;i<44;i++){const a=i/44*TAU;c.beginPath();c.moveTo(Math.cos(a)*6.5,Math.sin(a)*4.4);c.lineTo(Math.cos(a)*9.2,Math.sin(a)*6.7);c.stroke()}
    c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=.1;c.beginPath();c.ellipse(0,0,7.9,5.6,0,0,TAU);c.stroke();
    c.fillStyle='#6b3d32';c.beginPath();c.ellipse(0,0,6.5,4.4,0,0,TAU);c.fill();c.fillStyle='#2f8248';c.beginPath();c.roundRect(-4.6,-2.85,9.2,5.7,.2);c.fill();
    for(let i=0;i<8;i++){if(i%2)continue;c.fillStyle='rgba(255,255,255,.06)';c.fillRect(-4.6+i*1.15,-2.85,1.15,5.7)}
    c.strokeStyle='rgba(240,245,240,.75)';c.lineWidth=.09;c.strokeRect(-4.3,-2.6,8.6,5.2);c.beginPath();c.moveTo(0,-2.6);c.lineTo(0,2.6);c.stroke();c.beginPath();c.arc(0,0,.9,0,TAU);c.stroke();c.strokeRect(-4.3,-1.3,1.3,2.6);c.strokeRect(3,-1.3,1.3,2.6);c.restore();
    for(const[a,b]of[[-7.6,-5.6],[7.6,-5.6],[-7.6,5.6],[7.6,5.6]]){c.fillStyle='#cfd6e0';c.fillRect(x+a*k-.3,y+b*k-.3,.6,.6);lampe(x+a*k,y+b*k,'blanc',4.6*k,.95);lampe(x+a*.45*k,y+b*.4*k,'blanc',6.5*k,.3)}lampe(x,y,'vert',7*k,.16)}

  /* ---------- la fête foraine ---------- */
  const foire={x:L.foire[0],y:L.foire[1],k:e,ampoules:[]};
  {const[x,y]=L.foire,k=e;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#231f1b';c.beginPath();c.roundRect(-7,-4.7,14,9.4,1.2);c.fill();
    const disque=(a,b,r,n,c1,c2)=>{c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(a+.4,b+.5,r,0,TAU);c.fill();for(let i=0;i<n;i++){c.fillStyle=i%2?c1:c2;c.beginPath();c.moveTo(a,b);c.arc(a,b,r,i/n*TAU,(i+1)/n*TAU);c.fill()}c.fillStyle='#d8b65a';c.beginPath();c.arc(a,b,r*.14,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.08;c.beginPath();c.arc(a,b,r,0,TAU);c.stroke()};
    disque(3.6,-.4,2.9,16,'#2c4f86','#cbbf9f');disque(-4.3,2,1.5,10,'#2e7a56','#d2c7a8');
    for(let i=0;i<9;i++){const a=-6.2+i*1.42,b=i%2?-4:3.4;if(Math.hypot(a-3.6,b+.4)<3.3||Math.hypot(a+4.3,b-2)<1.9)continue;c.fillStyle='rgba(0,0,0,.45)';c.fillRect(a+.2,b+.25,1.15,.8);for(let j=0;j<4;j++){c.fillStyle=j%2?'#d6cdb4':pick(['#a8322c','#c98a25','#2c6ca8']);c.fillRect(a+j*.29,b,.29,.8)}}
    c.fillStyle='#16181d';c.fillRect(-2.2,1.2,3,2.3);c.strokeStyle='#c9a13a';c.lineWidth=.1;c.strokeRect(-2.2,1.2,3,2.3);for(let i=0;i<7;i++){c.fillStyle=pick(['#d8453a','#3a7ed8','#e0b93a','#46b86a']);c.beginPath();c.arc(R(-1.9,.5),R(1.5,3.2),.2,0,TAU);c.fill()}c.restore();
    const guirlande=(a,b,d,f,n)=>{for(let i=0;i<=n;i++)foire.ampoules.push([x+mix(a,d,i/n)*k,y+mix(b,f,i/n)*k+Math.sin(i/n*Math.PI)*.35,['rouge','or','vert','bleu','rose'][i%5]])};
    guirlande(-6.8,-4.5,6.8,-4.5,22);guirlande(-6.8,4.5,6.8,4.5,22);guirlande(-6.8,-4.5,-6.8,4.5,12);guirlande(6.8,-4.5,6.8,4.5,12);guirlande(-6.8,-4.5,.6,-.4,12);guirlande(-6.8,4.5,-1,1,10);
    foire.manege=[x-1.6*k,y-1.9*k,1.9*k];lampe(x-.2*k,y-1.6*k,'or',3.6,.4);lampe(x+3.6*k,y-.4*k,'blanc',2.6,.5)}

  /* ---------- le parc et son lac ---------- */
  {const[x,y]=L.parc,k=e,B=[];for(let i=0;i<26;i++){const a=i/26*TAU;B.push([x+Math.cos(a)*(11.4+1.6*Math.sin(a*3+1))*k,y+Math.sin(a)*(8.3+1.1*Math.cos(a*2))*k])}poly(B,'#0c1811');c.save();const P=new Path2D();B.forEach((p,i)=>i?P.lineTo(p[0],p[1]):P.moveTo(p[0],p[1]));P.closePath();c.clip(P);
    const allees=[[[-12,-2],[-4,-5],[3,-3.6],[12,-6]],[[-9,7],[-3,3.4],[2,5],[9,8]],[[-5,-9],[-3.6,-2],[-4.4,4],[-7,9]]],bez=(A,t)=>{const u=1-t;return[u*u*u*A[0][0]+3*u*u*t*A[1][0]+3*u*t*t*A[2][0]+t*t*t*A[3][0],u*u*u*A[0][1]+3*u*u*t*A[1][1]+3*u*t*t*A[2][1]+t*t*t*A[3][1]]},pts=[];
    for(const A of allees){for(let t=0;t<=1.001;t+=.04)pts.push(bez(A,t));for(let t=0;t<=1;t+=.14){const[X,Y]=bez(A,t);lampe(x+X*k,y+Y*k,'chaud',1.5,.5)}}
    for(let i=0;i<340;i++){const a=R(-13,13),b=R(-10,10);if(Math.hypot((a-2.2)/5.2,(b-.8)/3.2)<1||pts.some(p=>Math.hypot(a-p[0],b-p[1])<.95)||Math.hypot(a+5.4,b+1.4)<1.7)continue;arbre(x+a*k,y+b*k,R(.5,1))}
    for(const A of allees){c.strokeStyle='#3b3529';c.lineWidth=.5;c.beginPath();c.moveTo(x+A[0][0]*k,y+A[0][1]*k);c.bezierCurveTo(x+A[1][0]*k,y+A[1][1]*k,x+A[2][0]*k,y+A[2][1]*k,x+A[3][0]*k,y+A[3][1]*k);c.stroke()}
    const lac=new Path2D();lac.ellipse(x+2.2*k,y+.8*k,4.4*k,2.5*k,.25,0,TAU);c.fillStyle='#07212c';c.fill(lac);c.strokeStyle='#1c2a2a';c.lineWidth=.25;c.stroke(lac);const g=c.createRadialGradient(x+1*k,y+.3*k,0,x+1*k,y+.3*k,3*k);g.addColorStop(0,'rgba(200,225,240,.28)');g.addColorStop(1,'rgba(200,225,240,0)');c.fillStyle=g;c.fill(lac);
    c.fillStyle='#4d4238';c.beginPath();for(let i=0;i<8;i++)c.lineTo(x-5.4*k+Math.cos(i/8*TAU)*.95,y-1.4*k+Math.sin(i/8*TAU)*.95);c.fill();c.restore();lampe(x-5.4*k,y-1.4*k,'or',1.8,.7)}

  /* ---------- l'hôpital ---------- */
  {const[x,y]=L.hopital,k=e;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#181c22';c.beginPath();c.roundRect(-5.6,-5.4,11.2,10.6,.6);c.fill();c.fillStyle='rgba(0,0,0,.55)';for(const r of[[-3.6,-4.2,2.2,7.6],[1.4,-4.2,2.2,7.6],[-1.4,-1.5,2.8,2.1]])c.fillRect(r[0]+.7,r[1]+.9,r[2],r[3]);
    plat(-3.6,-4.2,2.2,7.6,'#464d57');plat(1.4,-4.2,2.2,7.6,'#464d57');plat(-1.4,-1.5,2.8,2.1,'#4e5661');
    c.fillStyle='#22262d';c.beginPath();c.arc(0,3.4,1.25,0,TAU);c.fill();c.strokeStyle='#d6dbe2';c.lineWidth=.12;c.beginPath();c.arc(0,3.4,1.05,0,TAU);c.stroke();c.lineWidth=.16;c.beginPath();c.moveTo(-.36,2.9);c.lineTo(-.36,3.9);c.moveTo(.36,2.9);c.lineTo(.36,3.9);c.moveTo(-.36,3.4);c.lineTo(.36,3.4);c.stroke();
    for(let i=0;i<2;i++){c.fillStyle='#e3e6ea';c.fillRect(-.9+i*1.1,-3.6,.6,1.2);c.fillStyle='#d8453a';c.fillRect(-.9+i*1.1,-3.1,.6,.2)}c.restore();
    lampe(x,y-2.6*k,'vert',2.6,.9);for(let i=0;i<4;i++)lampe(x+Math.cos(i*TAU/4+.78)*1.25*k,y+3.4*k+Math.sin(i*TAU/4+.78)*1.25*k,'bleu',.8,.9);lampe(x-5*k,y,'blanc',2.6,.5);lampe(x+5*k,y,'blanc',2.6,.5)}

  /* ---------- le cimetière et sa chapelle ---------- */
  {const[x,y]=L.chapelle,k=e;c.save();c.translate(x,y);c.rotate(-.1);c.scale(k,k);c.fillStyle='#0f1512';c.fillRect(-4.6,-3.6,9.2,7.2);c.strokeStyle='#3c4048';c.lineWidth=.22;c.strokeRect(-4.6,-3.6,9.2,7.2);
    for(let i=0;i<9;i++)for(let j=0;j<5;j++){const a=-4+i*.95,b=-3+j*1.25;if(a>-1.6&&a<2.2&&b>-1.8&&b<1.2)continue;c.fillStyle=`rgba(150,156,166,${R(.3,.6)})`;c.fillRect(a,b,.3,.52)}
    c.fillStyle='rgba(0,0,0,.55)';c.fillRect(-1.1+.5,-.55+.6,3,1.1);pans(-1.1,-.55,3,1.1,'#454040',-.1,true);pans(.3,-1.2,.9,2.4,'#454040',-.1,false);croupe(-1.75,-.5,1,1,'#5a5550',-.1);c.restore();
    for(let i=0;i<7;i++)arbre(x+R(-4.2,4.2)*k,y+(i%2?-3.2:3.2)*k,R(.4,.6),.8);lampe(x+.3*k,y,'or',1.8,.8)}

  /* ---------- les seize bâtiments abandonnés : sombres, sans un réverbère autour ---------- */
  bats.forEach((b,i)=>{const th=STYLES[V.qBat[i]].th+((i*37)%7-3)*.05,f=i%4;c.save();c.translate(b[0],b[1]);
    const g=c.createRadialGradient(0,0,1,0,0,4.6);g.addColorStop(0,'rgba(5,6,8,.96)');g.addColorStop(.75,'rgba(5,6,8,.9)');g.addColorStop(1,'rgba(5,6,8,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,4.6,0,TAU);c.fill();c.rotate(th);
    const[ox,oy]=ombre(th,.75),T=f===0?[[-2.5,-1.7,5,3.4,1]]:f===1?[[-2.6,-1.8,3.4,3.6,0],[.8,-.2,1.9,2,1]]:f===2?[[-2.6,-1.5,5.2,1.9,1],[-2.6,.4,2.2,1.5,0]]:[[-2.4,-1.8,2.3,3.6,0],[.1,-1.8,2.3,3.6,0]];
    c.fillStyle='rgba(0,0,0,.6)';for(const t of T)c.fillRect(t[0]+ox,t[1]+oy,t[2],t[3]);for(const t of T){f===3?scie(t[0],t[1],t[2],t[3],'#2a2c30',th):pans(t[0],t[1],t[2],t[3],'#2b2927',th,!!t[4]);
      for(let n=0;n<3;n++){c.fillStyle='rgba(4,4,6,.85)';const a=t[0]+R(.2,t[2]-.9),d=t[1]+R(.2,t[3]-.7);c.beginPath();c.moveTo(a,d);c.lineTo(a+R(.3,.7),d+R(-.1,.15));c.lineTo(a+R(.4,.8),d+R(.3,.55));c.lineTo(a+R(0,.2),d+R(.25,.5));c.fill()}}
    c.strokeStyle='rgba(120,126,136,.35)';c.lineWidth=.07;c.setLineDash([.35,.3]);c.strokeRect(-3.3,-2.6,6.6,5.2);c.setLineDash([]);c.restore()});
  /* les pylônes des antennes */
  for(const a of ants){c.fillStyle='#1d2128';c.beginPath();c.arc(a[0],a[1],1.5,0,TAU);c.fill();c.strokeStyle='#8f98a6';c.lineWidth=.12;c.strokeRect(a[0]-.6,a[1]-.6,1.2,1.2);c.beginPath();c.moveTo(a[0]-.6,a[1]-.6);c.lineTo(a[0]+.6,a[1]+.6);c.moveTo(a[0]+.6,a[1]-.6);c.lineTo(a[0]-.6,a[1]+.6);c.stroke();trait([[a[0],a[1]],[a[0]+2.4,a[1]+3]],'rgba(0,0,0,.4)',.2)}

  /* ---------- toutes les lumières, puis la brume du fleuve et le noir des bords ---------- */
  c.globalCompositeOperation='lighter';for(const[x,y,k,r,a]of lampes){if(r<3.5&&bats.some(b=>Math.hypot(x-b[0],y-b[1])<4.4))continue;c.globalAlpha=a;c.drawImage(LUEURS[k],x-r,y-r,r*2,r*2)}
  /* les reflets des quais dans l'eau */
  c.save();c.clip(eau);for(const[x,y,k,r,a]of lampes){const d=Math.abs(y-yR(x))-lR(x);if(d<0||d>3.6)continue;c.globalAlpha=a*.55;const sens=y<yR(x)?1:-1;c.drawImage(LUEURS[k],x-.5,y+sens*(d+.1)-(sens<0?3.4:0),1,3.4)}c.restore();
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  for(let i=0;i<26;i++){const x=R(0,WP),y=yR(x)+R(-9,9),r=R(7,16),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(150,175,200,.075)');g.addColorStop(1,'rgba(150,175,200,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
  {const g=c.createRadialGradient(WP/2,52,30,WP/2,52,WP*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,4,.62)');c.fillStyle=g;c.fillRect(0,0,WP,100)}
  /* la brume qui passe (un carré qui se répète) */
  const brume=document.createElement('canvas');brume.width=brume.height=512;{const x=brume.getContext('2d');for(let i=0;i<34;i++){const a=R(0,512),b=R(0,512),r=R(50,150);for(const dx of[-512,0,512])for(const dy of[-512,0,512]){const g=x.createRadialGradient(a+dx,b+dy,0,a+dx,b+dy,r);g.addColorStop(0,'rgba(170,190,215,.06)');g.addColorStop(1,'rgba(170,190,215,0)');x.fillStyle=g;x.fillRect(a+dx-r,b+dy-r,r*2,r*2)}}}
  /* les voitures qui roulent sur les boulevards */
  const autos=[];routes.forEach((P,r)=>{let lg=0;const D=[0];for(let i=1;i<P.length;i++){lg+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);D.push(lg)}P.lg=lg;P.D=D;for(let i=0;i<Math.max(1,lg/16);i++)autos.push({r,d:R(0,lg),v:R(1.1,2.2)*(rnd()<.5?1:-1)})});
  return{cv,s,WP,asp,e,L,routes,autos,rail,xRail,cheminees,foire,brume,bats,ants,cams:CAM.map(W),eau,yR,lR}};

/* la vie de la ville, à dessiner par-dessus l'image à chaque instant (c est déjà à l'échelle des pas) */
V.vie=function(c,G,T,dt){
  c.save();c.globalCompositeOperation='lighter';
  const pt=(P,d)=>{d=((d%P.lg)+P.lg)%P.lg;let i=1;while(i<P.D.length-1&&P.D[i]<d)i++;const a=P[i-1],b=P[i],k=(d-P.D[i-1])/(P.D[i]-P.D[i-1]||1),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,(b[0]-a[0])/l,(b[1]-a[1])/l]};
  for(const a of G.autos){a.d+=a.v*dt;const P=G.routes[a.r],[x,y,dx,dy]=pt(P,a.d),s=Math.sign(a.v),ox=-dy*s*.42,oy=dx*s*.42;c.globalAlpha=.9;c.drawImage(LUEURS.blanc,x+ox+dx*s*.3-.55,y+oy+dy*s*.3-.55,1.1,1.1);c.globalAlpha=.8;c.drawImage(LUEURS.rouge,x+ox-dx*s*.3-.4,y+oy-dy*s*.3-.4,.8,.8)}
  /* le train de nuit, toutes les 48 secondes */
  {const ph=(T%48)/48,y0=-12+ph*210;if(y0<112)for(let i=0;i<11;i++){const y=y0-i*.95;if(y<0||y>100)continue;const x=G.xRail(y);c.globalAlpha=i?.85:1;c.drawImage(i?LUEURS.or:LUEURS.blanc,x-.82-(i?.5:1.1),y-(i?.5:1.1),i?1:2.2,i?1:2.2)}}
  /* le phare qui tourne */
  {const[x,y]=G.L.phare,a=T*.7;for(const d of[0,Math.PI]){const g=c.createRadialGradient(x,y,0,x,y,30);g.addColorStop(0,'rgba(255,244,210,.5)');g.addColorStop(.25,'rgba(255,244,210,.16)');g.addColorStop(1,'rgba(255,244,210,0)');c.fillStyle=g;c.globalAlpha=1;c.beginPath();c.moveTo(x,y);c.arc(x,y,30,a+d-.11,a+d+.11);c.fill()}c.globalAlpha=.9;c.drawImage(LUEURS.blanc,x-1.6,y-1.6,3.2,3.2)}
  /* les ampoules de la fête foraine clignotent, les balises des antennes aussi */
  G.foire.ampoules.forEach((p,i)=>{c.globalAlpha=.55+.45*Math.sin(T*3+i*1.7);c.drawImage(LUEURS[p[2]],p[0]-.45,p[1]-.45,.9,.9)});
  for(const a of G.ants){c.globalAlpha=(T%1.6)<.5?1:.15;c.drawImage(LUEURS.rouge,a[0]-1.1,a[1]-1.1,2.2,2.2)}
  c.globalCompositeOperation='source-over';
  /* le manège qui tourne */
  {const[x,y,r]=G.foire.manege,a0=T*.5;for(let i=0;i<12;i++){c.globalAlpha=1;c.fillStyle=i%2?'#a8322c':'#d9cfb4';c.beginPath();c.moveTo(x,y);c.arc(x,y,r,a0+i/12*2*Math.PI,a0+(i+1)/12*2*Math.PI);c.fill()}c.fillStyle='#d8b65a';c.beginPath();c.arc(x,y,r*.16,0,2*Math.PI);c.fill()}
  /* la fumée des usines */
  G.cheminees.forEach((p,i)=>{for(let k=0;k<5;k++){const t=((T*.11+k/5+i*.13)%1),r=.5+t*2.6;c.globalAlpha=.16*(1-t);c.fillStyle='#b9c2cf';c.beginPath();c.arc(p[0]+t*6.5+Math.sin(t*5+i)*.5,p[1]-t*4.2,r,0,2*Math.PI);c.fill()}});
  /* la brume */
  c.globalAlpha=1;const t=112,ox=(T*1.1)%t,oy=(T*.35)%t;for(let x=-t;x<G.WP+t;x+=t)for(let y=-t;y<100+t;y+=t){c.drawImage(G.brume,x+ox-t/2,y+oy-t/2,t,t)}
  c.restore()};
return V})();
if(typeof module!=='undefined')module.exports={VILLE};
