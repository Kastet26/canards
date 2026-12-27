/* Ombres chinoises : les tableaux. Pour chaque ombre : sa place dans le spectacle (acte), la surface qu'elle offre
   à chaque joueur (a, en mètres carrés : c'est ce qui la met à la taille du groupe), sa durée, et sa vie.
     debut(S) met l'ombre en place. S : {L mise en page, N joueurs, R hasard (toujours le même pour un tableau, pour qu'un
              changement de taille d'écran ne rebatte pas les cartes), ech coefficient de surface du réglage « Ombres », D durée du jeu}.
              Elle remplit S.mar, la liste des marionnettes à l'écran, et S.ev, les bruitages à heure fixe [seconde, fonction].
     vie(S, tau, t, d) la fait vivre : tau = secondes depuis le début du chrono (négatif pendant l'annonce), t = horloge, d = pas.
   L'image fait environ 2,50 m de large : L.ppm = pixels par mètre. Le jeu ne voit personne : tout est écrit d'avance. */
'use strict';
const marion=(nom,o,P)=>Object.assign({nom,f:F[nom],o:o||{},x:0,y:0,s:1,rot:0,mx:1,ox:0,oy:0,prof:0,a:1},P);
/* taille d'une forme : la surface voulue, sans sortir de la zone. tourne : true, false, ou 'auto' (le sens qui laisse la plus grande ombre) */
function cale(S,nom,o,a,fw=.96,fh=.96,tourne=false,aire){const m=mesure(nom,o),Z=S.L.zone,A=S.N*a*S.L.ppm*S.L.ppm*S.ech,s0=Math.sqrt(A/(aire||m.aire));
  const pour=tr=>Math.min(s0,Z.w*fw/(tr?m.h:m.w),Z.h*fh/(tr?m.w:m.h));
  if(tourne==='auto'){const a0=pour(false),a1=pour(true);tourne=a1>a0*1.08}
  return{m,s:pour(tourne),tourne}}
/* Sur une image large et peu haute, une seule ombre serait trop petite pour un grand groupe : on en montre alors deux ou trois,
   jumelles, et le groupe se partage. o : les options de la forme, ou une fonction (nombre d'ombres) => options.
   Rend {K nombre d'ombres, o, m mesure, s taille, tourne, xs centres, note à afficher}. */
function jumelles(S,nom,o,a,fw=.96,fh=.96,tourne=false,aire){const Z=S.L.zone,cible=S.N*a*S.L.ppm*S.L.ppm*S.ech,max=Z.w>=Z.h*1.2?Math.min(3,S.N):1;let J=null;
  for(let K=1;K<=max;K++){const oK=typeof o==='function'?o(K):o,c=cale(S,nom,oK,a/K,fw/K,fh,tourne,aire),tot=Math.min(cible,K*(aire||c.m.aire)*c.s*c.s);
    if(!J||tot>J.tot*1.12)J=Object.assign(c,{K,tot,o:oK});if(J.tot>=cible*.55)break}
  J.xs=Array.from({length:J.K},(_,k)=>Z.x+Z.w*(k+.5)/J.K);J.note=J.K>1?(J.K===2?'Deux':'Trois')+' ombres jumelles : partagez-vous !':'';return J}
/* valeur d'une suite de clés [[seconde, valeur], …], avec un passage doux d'une clé à la suivante */
function clefs(K,t){if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<=K[i][0]){const a=K[i-1],b=K[i];return mel(a[1],b[1],doux((t-a[0])/((b[0]-a[0])||1)))}return K[K.length-1][1]}
/* une alternance entre deux états A et B sur D secondes : tient A, passe à B, tient B… et finit sur « fin », tenu « garde » secondes.
   Rend les clés et les heures de chaque passage (pour les bruitages). */
function alternance(R,D,{A=1,B=0,tenue=2.6,passage=1.2,debut=3,fin=B,garde=3.6}){
  let n=fin===B?1:2;while(debut+(n+2)*passage+(n+1)*tenue<=D-garde)n+=2;
  const libre=Math.max(0,D-garde-debut-n*passage-(n-1)*tenue),poids=Array.from({length:n},()=>.3+R()),somme=poids.reduce((a,b)=>a+b,0);
  const K=[[0,A]],H=[];let t=debut,v=A;
  for(let i=0;i<n;i++){t+=libre*poids[i]/somme;const w=v===A?B:A;K.push([t,v],[t+passage,w]);H.push([t,w]);v=w;t+=passage+tenue}
  return{K,H}}
const melangeR=(R,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const perimetre=(a,b)=>Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)));

/* une piste en forme de stade, couchée dans le terrain : deux lignes droites, deux demi-tours. d = distance parcourue.
   Rend le point, le cap et la longueur du tour. Les virages gardent un rayon constant : un corps large n'y fait pas de pli. */
function stade(Z,rx,ry,d){const r=Math.min(rx,ry),a=Math.abs(rx-ry),P=4*a+TAU*r;d=((d%P)+P)%P;let x,y,cap;
  if(d<2*a){x=-a+d;y=-r;cap=0}
  else if(d<2*a+Math.PI*r){const q=(d-2*a)/r;x=a+r*Math.sin(q);y=-r*Math.cos(q);cap=q}
  else if(d<4*a+Math.PI*r){x=a-(d-2*a-Math.PI*r);y=r;cap=Math.PI}
  else{const q=(d-4*a-Math.PI*r)/r;x=-a-r*Math.sin(q);y=r*Math.cos(q);cap=Math.PI+q}
  return rx>=ry?{x:Z.cx+x,y:Z.cy+y,cap,P}:{x:Z.cx-y,y:Z.cy+x,cap:cap+Math.PI/2,P}}
const ecartCap=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

const TAB={};
/* ---------- acte I : une ombre immobile, tenue à bout de baguette ---------- */
function sage(nom,a,rond,opt){return{acte:1,a,duree:S=>12+.8*Math.max(0,S.N-4),
  debut(S){const Z=S.L.zone,J=jumelles(S,nom,opt?K=>opt(S,K):{},a,.96,.96,rond?false:'auto'),m=J.m,mx=S.R()<.5?-1:1;S.note=J.note;
    S.rot0=(J.tourne?(S.R()<.5?-1:1)*Math.PI/2:0)+(rond?(S.R()-.5)*.7:(S.R()-.5)*.06);
    S.mar=J.xs.map((x,k)=>marion(nom,J.o,{x,x0:x,y:Z.cy,s:J.s,rot:S.rot0,ox:m.cx,oy:m.cy,mx:k%2?-mx:mx}))},
  vie(S,tau,t){S.mar.forEach((m,k)=>{m.rot=S.rot0+Math.sin(t*.8+1+k)*.008;m.x=m.x0+Math.sin(t*.53+k)*.1*S.L.u})}}}
TAB.lune=sage('lune',.2,true);TAB.eventail=sage('eventail',.25);TAB.theiere=sage('theiere',.27);TAB.pagode=sage('pagode',.27);
TAB.lotus=sage('lotus',.27,true,(S,K)=>({n:borne(Math.ceil(S.N/K),5,9)}));TAB.chat=sage('chat',.27);

/* ---------- acte II : les ombres vivantes ---------- */
/* les carpes tournent dans leur bassin, à la file : une par personne (une pour deux au-delà de six joueurs) */
TAB.carpes={acte:2,a:.17,duree:()=>22,
  debut(S){const Z=S.L.zone,N=S.N,K=N<=6?N:Math.ceil(N/2),m=mesure('carpe',{}),pm=S.L.ppm;let s=Math.sqrt(N/K*this.a*pm*pm*S.ech/m.aire),rx=1,ry=1;
    /* le bassin remplit le terrain ; la carpe la plus longue qui y tourne sans toucher sa voisine */
    for(let i=0;i<60;i++){const lw=m.h*s*.5+S.L.u;rx=Math.max(Z.w*.1,Z.w/2-lw);ry=Math.max(Z.h*.1,Z.h/2-lw);if(s*m.w<=stade(Z,rx,ry,0).P/K*.9&&m.h*s*1.5<=2*Math.min(rx,ry))break;s*=.97}
    S.rx=rx;S.ry=ry;S.s=s;S.lon=s*m.w;S.dir=S.R()<.5?1:-1;S.d=S.R()*1e4;S.mar=Array.from({length:K},()=>marion('carpe',{t:0,courbe:0},{s,ox:.2,oy:0}));this.vie(S,-9,0,0)},
  vie(S,tau,t,d){const Z=S.L.zone,K=S.mar.length;S.d+=S.dir*.2*S.L.ppm*(tau<0?.5:1+.35*Math.sin(tau*.55))*d;
    S.mar.forEach((m,i)=>{const e=S.d+i*stade(Z,S.rx,S.ry,0).P/K,p=stade(Z,S.rx,S.ry,e),av=stade(Z,S.rx,S.ry,e+S.dir*S.lon*.12),ar=stade(Z,S.rx,S.ry,e-S.dir*S.lon*.62),sens=S.dir>0?0:Math.PI;
      m.x=p.x;m.y=p.y;m.rot=p.cap+sens;m.o.t=t+i*1.7;m.o.courbe=borne(ecartCap(av.cap,ar.cap),-1.9,1.9)})}};

/* le papillon : ses ailes s'ouvrent et se referment */
TAB.papillon={acte:2,a:.27,duree:()=>22,
  debut(S){const o={k:1},Z=S.L.zone,{m,s}=cale(S,'papillon',o,this.a,.86,.86);S.rot0=(S.R()-.5)*.5;const A=alternance(S.R,S.D,{A:1,B:.38,tenue:2.4,passage:1.5,debut:3,garde:3.8});S.K=A.K;S.ev=A.H.map(([t])=>[t,()=>SON.glisse()]);
    S.mar=[marion('papillon',o,{x:Z.cx,y:Z.cy,s,rot:S.rot0,ox:0,oy:m.cy})]},
  vie(S,tau,t){const m=S.mar[0];m.o.k=clefs(S.K,tau)*(1+.02*Math.sin(t*5));m.rot=S.rot0+Math.sin(t*.7)*.02}};

/* le crabe : des pas de côté, par à-coups */
TAB.crabe={acte:2,a:.2,duree:()=>22,
  debut(S){const o={t:0,marche:0,pince:.5},m=mesure('crabe',o),Z=S.L.zone,large=Z.w>=Z.h*.9,ax=large?Z.w:Z.h,tr=large?Z.h:Z.w,A=S.N*this.a*S.L.ppm*S.L.ppm*S.ech,s=Math.min(Math.sqrt(A/m.aire),tr*.95/m.h,ax*.72/m.w);
    S.large=large;S.course=Math.max(0,(ax-m.w*s)/2-S.L.u);const K=[[0,0]],ev=[];let t=2.6,x=0;
    while(t<S.D-5.6){let nx;do{nx=S.R()*2-1}while(Math.abs(nx-x)<.75);const dur=.9+.8*Math.abs(nx-x);K.push([t,x],[t+dur,nx]);ev.push([t,()=>{SON.bois(1,880);setTimeout(()=>SON.bois(.8,1180),110)}]);x=nx;t+=dur+1.1+S.R()*1.5}
    S.K=K;S.ev=ev;S.mar=[marion('crabe',o,{x:Z.cx,y:Z.cy,s,rot:large?0:Math.PI/2,ox:0,oy:m.cy})]},
  vie(S,tau,t){const m=S.mar[0],Z=S.L.zone,p=clefs(S.K,tau),v=Math.abs(clefs(S.K,tau+.06)-p)/.06;m.o.t=t;m.o.marche=Math.min(1,v*2.5);m.o.pince=.5+.5*Math.sin(t*2.6);
    if(S.large){m.x=Z.cx+p*S.course;m.y=Z.cy+Math.sin(t*.9)*.1*S.L.u}else{m.y=Z.cy+p*S.course;m.x=Z.cx}}};

/* la tortue traverse, puis rentre tête et pattes dans sa carapace */
TAB.tortue={acte:2,a:.22,duree:()=>22,
  debut(S){const o={t:0,marche:1,rentre:0},m=mesure('tortue',o),Z=S.L.zone,large=Z.w>=Z.h,ax=large?Z.w:Z.h,tr=large?Z.h:Z.w,A=S.N*this.a*S.L.ppm*S.L.ppm*S.ech,s=Math.min(Math.sqrt(A/m.aire),tr*.97/m.h,ax*.8/m.w);
    S.large=large;S.sens=S.R()<.5?1:-1;S.course=Math.max(0,(ax-m.w*s)/2-S.L.u);S.ev=[[S.D*.7,()=>SON.souffle()]];
    S.mar=[marion('tortue',o,{x:Z.cx,y:Z.cy,s,rot:(large?0:Math.PI/2)+(S.sens>0?0:Math.PI),ox:m.cx,oy:0})]},
  vie(S,tau,t){const m=S.mar[0],Z=S.L.zone,q=borne(tau/(S.D*.68),0,1),p=mel(-1,1,q)*S.course*S.sens;m.o.t=t;m.o.marche=q>0&&q<1?1:0;m.o.rentre=clefs([[S.D*.7,0],[S.D*.79,1]],tau);
    if(S.large){m.x=Z.cx+p;m.y=Z.cy}else{m.y=Z.cy+p;m.x=Z.cx}}};

/* le moulin à vent en papier tourne, puis le vent change (deux moulins jumeaux tournent en sens contraires, comme des engrenages) */
TAB.moulin={acte:2,a:.2,duree:()=>22,
  debut(S){const Z=S.L.zone,J=jumelles(S,'moulin',K=>({n:borne(Math.ceil(S.N/K),4,8)}),this.a,.98,.98);S.note=J.note;S.ang=S.R()*TAU;S.dir=S.R()<.5?1:-1;S.K=[[0,1],[S.D*.42,1],[S.D*.56,-1],[S.D,-1]];S.ev=[[S.D*.42,()=>SON.souffle()]];
    S.mar=J.xs.map((x,k)=>marion('moulin',J.o,{x,y:Z.cy,s:J.s,rot:S.ang,sens:k%2?-1:1}))},
  vie(S,tau,t,d){S.ang+=.36*S.dir*clefs(S.K,tau)*(tau<0?.5:1)*d;for(const m of S.mar)m.rot=S.ang*m.sens}};

/* le yin et le yang tournent : on reste dans la moitié noire */
TAB.yinyang={acte:2,a:.2,duree:()=>22,
  debut(S){const Z=S.L.zone,J=jumelles(S,'yinyang',{},this.a,.97,.97,false,Math.PI/2+Math.PI*.23*.23);S.note=J.note;S.ang=S.R()*TAU;S.dir=S.R()<.5?1:-1;
    S.mar=J.xs.map((x,k)=>marion('yinyang',{},{x,y:Z.cy,s:J.s,rot:S.ang,sens:k%2?-1:1,ox:J.m.cx,oy:J.m.cy}))},
  vie(S,tau,t,d){S.ang+=.3*S.dir*(tau<0?.45:1+.25*Math.sin(tau*.4))*d;for(const m of S.mar)m.rot=S.ang*m.sens}};

/* ---------- acte III : les ombres farceuses ---------- */
/* la grenouille bondit d'un bout à l'autre de l'écran */
TAB.grenouille={acte:3,a:.2,max:7,duree:()=>24,
  debut(S){const o={saut:0},m=mesure('grenouille',o),Z=S.L.zone,large=Z.w>=Z.h,{s}=cale(S,'grenouille',o,this.a,large?.5:.8,large?.8:.5),r=Math.max(m.w,m.h)*s/2,libre=2*r<=Math.min(Z.w,Z.h)*.98;
    /* si elle a la place de se tourner dans tous les sens, elle saute où elle veut ; sinon elle reste de face et va d'un bout à l'autre */
    const hw=libre?r:m.w*s/2*1.12,hh=libre?r:m.h*s/2*1.06,x0=Z.x+hw,x1=Z.x+Z.w-hw,y0=Z.y+hh,y1=Z.y+Z.h-hh,pt=()=>[x1>x0?mel(x0,x1,S.R()):Z.cx,y1>y0?mel(y0,y1,S.R()):Z.cy],mini=Math.hypot(Math.max(0,x1-x0),Math.max(0,y1-y0))*.6;
    let p=pt();const B=[],ev=[];let t=3.2;
    while(t<S.D-5.4){let q,k=0;do{q=pt()}while(Math.hypot(q[0]-p[0],q[1]-p[1])<mini&&++k<40);const a=Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2,rot=libre?a:borne(Math.atan2(Math.sin(a),Math.cos(a)),-.26,.26);
      B.push({t,de:p,a:q,rot});ev.push([t,()=>SON.coasse()],[t+.45,()=>SON.bond()],[t+1.4,()=>SON.tambour(.9)]);p=q;t+=4.4+S.R()*1.2}
    S.B=B;S.ev=ev;S.p0=B.length?B[0].de:p;S.mar=[marion('grenouille',o,{x:S.p0[0],y:S.p0[1],s,rot:(S.R()-.5)*(libre?.6:.3),ox:m.cx,oy:m.cy})];S.rot0=S.mar[0].rot},
  vie(S,tau){const m=S.mar[0];let p=S.p0,rot=S.rot0,saut=0,prof=0,e=1;
    for(const b of S.B){if(tau<b.t)break;const k=borne((tau-b.t-.45)/.95,0,1);if(tau<b.t+.45){e=1-.07*Math.sin((tau-b.t)/.45*Math.PI/2);rot=mel(rot,b.rot,doux((tau-b.t)/.45))}else{rot=b.rot;const q=doux(k);p=[mel(b.de[0],b.a[0],q),mel(b.de[1],b.a[1],q)];saut=Math.sin(k*Math.PI);prof=.5*Math.sin(k*Math.PI);e=1}}
    m.x=p[0];m.y=p[1];m.rot=rot;m.o.saut=saut;m.prof=prof;m.s=m.s0?m.s0*e:(m.s0=m.s,m.s)}};

/* la lune qui maigrit : de la pleine lune au croissant */
let D_CROISSANT=0;
function finCroissant(){if(D_CROISSANT)return D_CROISSANT;const plein=mesure('croissant',{d:2.2}).aire;let a=.3,b=2;for(let i=0;i<9;i++){const d=Math.round((a+b)*50)/100;mesure('croissant',{d}).aire/plein<.36?a=d:b=d}return D_CROISSANT=(a+b)/2}
TAB.croissant={acte:3,a:.3,duree:()=>22,
  debut(S){const Z=S.L.zone,J=jumelles(S,'croissant',{d:2.2},this.a,.98,.98),r=S.R()*TAU;S.note=J.note;S.fin=finCroissant();
    S.mar=J.xs.map((x,k)=>marion('croissant',{d:2.2},{x,y:Z.cy,s:J.s,rot:r+k*2.1,ox:J.m.cx,oy:J.m.cy}))},
  vie(S,tau){const d=mel(2.06,S.fin,doux(borne((tau-2.4)/(S.D*.84-2.4),0,1)));for(const m of S.mar)m.o.d=d}};

/* le poisson-globe gonfle et se dégonfle */
TAB.globe={acte:3,a:.26,duree:()=>23,
  debut(S){const Z=S.L.zone,J=jumelles(S,'globe',{g:1},this.a,.9,.9),A=alternance(S.R,S.D,{A:1,B:.22,tenue:2.5,passage:1.1,debut:3,garde:3.6}),mx=S.R()<.5?-1:1;S.note=J.note;S.K=A.K;S.ev=A.H.map(([t,v])=>[t,()=>v<.5?SON.degonfle():SON.gonfle()]);
    S.rot0=(S.R()-.5)*.3;S.mar=J.xs.map((x,k)=>marion('globe',{g:1,t:0},{x,y:Z.cy,s:J.s,rot:S.rot0,mx:k%2?-mx:mx,ox:J.m.cx*.5,oy:0}))},
  vie(S,tau,t){const g=clefs(S.K,tau);S.mar.forEach((m,k)=>{m.o.g=g;m.o.t=t+k;m.rot=S.rot0+Math.sin(t*1.1+k)*.03})}};

/* le tangram : sept pièces éparpillées glissent jusqu'à former une figure */
TAB.tangram={acte:3,a:.24,duree:()=>24,
  debut(S){const Z=S.L.zone,G=TANGRAMS[Math.floor(S.R()*TANGRAMS.length)],fig=figureTangram(G),tourne=Z.w/Z.h>1.25&&fig.h>fig.w*1.08||Z.h/Z.w>1.25&&fig.w>fig.h*1.08;S.fig=G;
    if(tourne){for(const p of fig.pieces){[p.cx,p.cy]=[-p.cy,p.cx];p.P=p.P.map(([x,y])=>[-y,x])}[fig.w,fig.h]=[fig.h,fig.w]}
    const e=Math.min(Math.sqrt(S.N*this.a*S.L.ppm*S.L.ppm*S.ech/8),Z.w*.9/fig.w,Z.h*.92/fig.h),cols=Z.w>=Z.h*.9?4:2,rangs=Z.w>=Z.h*.9?2:4,cases=melangeR(S.R,Array.from({length:8},(_,i)=>i)).slice(0,7);
    S.mar=fig.pieces.map((p,i)=>{const k=cases[i],x0=Z.x+Z.w*((k%cols)+.5)/cols+(S.R()-.5)*Z.w/cols*.2,y0=Z.y+Z.h*(Math.floor(k/cols)+.5)/rangs+(S.R()-.5)*Z.h/rangs*.2,r0=Math.floor(S.R()*8)*Math.PI/4+(S.R()-.5)*.4;
      return marion('piece',{P:p.P.map(([x,y])=>[x*.972,y*.972])},{f:(c,o)=>polygone(c,o.P),s:e,x0,y0,r0,x1:Z.cx+p.cx*e,y1:Z.cy+p.cy*e,x:x0,y:y0,rot:r0})});
    S.ev=[[4,()=>SON.glisse()]]},
  vie(S,tau,t){const fin=S.D-4.4;S.mar.forEach((m,i)=>{const q=doux(borne((tau-4-i*.3)/(fin-4-1.8),0,1));m.x=mel(m.x0,m.x1,q);m.y=mel(m.y0,m.y1,q);m.rot=m.r0*(1-q)+(1-q)*Math.sin(t*.9+i)*.02})},
  verdict:S=>'C’était… '+S.fig.nom+' !'};

/* les lanternes : une chacun, puis elles s'envolent une à une ; à la fin, on partage */
TAB.lanternes={acte:3,a:.26,duree:S=>4.2+(S.N-Math.ceil(S.N/2))*2.7+4.6,
  debut(S){const Z=S.L.zone,N=S.N,large=Z.w>=Z.h*1.5,rangs=large?(N<=5?1:2):(N<=3?1:N<=8?2:3),cols=Math.ceil(N/rangs),m=mesure('lanterne',{}),s=Math.min(Math.sqrt(this.a*S.L.ppm*S.L.ppm*S.ech/m.aire),Z.w/cols/(m.w*1.12),Z.h/rangs/(m.h*1.04)),ordre=melangeR(S.R,Array.from({length:N},(_,i)=>i)),part=N-Math.ceil(N/2);
    S.mar=[];S.ev=[];let i=0;for(let r=0;r<rangs;r++){const n=Math.ceil((N-i)/(rangs-r));for(let k=0;k<n;k++,i++)S.mar.push(marion('lanterne',{},{s,ox:m.cx,oy:m.cy,x0:Z.x+Z.w*(k+.5)/n+(S.R()-.5)*S.L.u,y0:Z.y+Z.h*(r+.5)/rangs,ph:S.R()*TAU,quand:1e9}))}
    ordre.slice(0,part).forEach((j,k)=>{S.mar[j].quand=4.2+k*2.7;S.ev.push([4.2+k*2.7,()=>SON.souffle()])});this.vie(S,-9,0,0)},
  vie(S,tau,t){for(const m of S.mar){const av=borne((tau-m.quand+1.4)/1.4,0,1),k=borne((tau-m.quand)/.9,0,1);m.x=m.x0+Math.sin(t*1.1+m.ph)*.15*S.L.u+k*3*S.L.u;m.y=m.y0-k*k*7*S.L.u;m.rot=Math.sin(t*1.3+m.ph)*.03+(k<1?av*Math.sin(t*13)*.1:0);m.prof=k;m.a=1-k*k}}};

/* le sablier : l'ombre est le sable, qui passe d'une ampoule à l'autre */
TAB.sablier={acte:3,a:.2,duree:()=>24,
  debut(S){const o={f:0};niveauSablier(.5);const Z=S.L.zone,{m,s,tourne}=cale(S,'sablier',o,this.a,.97,.97,'auto',SABLIER.aire);S.mar=[marion('sablier',o,{x:Z.cx,y:Z.cy,s,rot:(tourne?Math.PI/2:0)+(S.R()<.5?0:Math.PI),ox:m.cx,oy:m.cy})]},
  vie(S,tau){S.mar[0].o.f=borne((tau-2.6)/(S.D*.83-2.6),0,1)}};

/* ---------- acte IV : le grand dragon court après sa perle, tour après tour, et finit par la gober ---------- */
TAB.dragon={acte:4,a:.2,duree:()=>40,
  debut(S){const Z=S.L.zone,pm=S.L.ppm,A=S.N*this.a*pm*pm*S.ech,w=Math.min(.2*pm,Math.min(Z.w,Z.h)/8),rx=Z.w/2-2.5*w,ry=Z.h/2-2.5*w,P=stade(Z,rx,ry,0).P,lon=Math.max(w*9,Math.min(A/(2*w*.78),P-6.5*w)); // le tour moins la place de la tête et de la perle
    Object.assign(S,{w,rx,ry,lon,dir:S.R()<.5?1:-1,d:S.R()*1e4});
    S.allure=[[0,0],[1.4,1],[S.D*.8,1],[S.D*.9,0]];let somme=0;for(let x=0;x<S.D;x+=.05)somme+=clefs(S.allure,x)*.05;S.v=Math.max(P*1.6,Math.min(P*2.4,.26*pm*somme))/somme;
    S.ev=[[S.D*.91,()=>SON.tambour(1)]];
    S.mar=[marion('perle',{t:0},{s:w*.62}),marion('dragon',{P:[],w,n:S.N,t:0},{f:(c,o)=>dragon(c,o.P,o.w,o.n,o.t)})];this.vie(S,-9,0,0)},
  vie(S,tau,t,d){const M=64,Z=S.L.zone;if(tau>0)S.d+=S.dir*S.v*clefs(S.allure,tau)*d;
    const P=[];for(let i=0;i<=M;i++)P.push(stade(Z,S.rx,S.ry,S.d-S.dir*S.lon*i/M));
    for(let i=1;i<=M;i++){const a=P[i-1],b=P[Math.min(M,i+1)],dx=a.x-b.x,dy=a.y-b.y,l=Math.hypot(dx,dy)||1,o=S.w*.14*Math.min(1,i/7)*Math.sin(i*.42-t*2.4);P[i]={x:P[i].x-dy/l*o,y:P[i].y+dx/l*o}}
    const D=S.mar[1].o;D.P=P;D.t=t;
    /* la perle : devant le museau ; à la fin, le dragon la rattrape et la gobe */
    const dv=stade(Z,S.rx,S.ry,S.d+S.dir*S.w*3),k=doux(borne((tau-S.D*.86)/(S.D*.06),0,1)),m=S.mar[0];m.x=mel(dv.x,P[0].x,k);m.y=mel(dv.y,P[0].y,k)+Math.sin(t*2.2)*.2*S.L.u*(1-k);m.o.t=t;m.a=1-k*k;m.s=S.w*.62*(1-.5*k)}};

/* les ombres de chaque acte */
const TROUPE=[['lune','eventail','theiere','pagode','lotus','chat'],['carpes','papillon','crabe','tortue','moulin','yinyang'],['grenouille','croissant','globe','tangram','lanternes','sablier'],['dragon']];
