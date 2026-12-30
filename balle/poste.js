/* La balle magique : un appareil qui reçoit la balle (écran, tablette ou téléphone).
   Il tient sa boîte (commun.js), la dessine (rendu.js), écoute ses capteurs et le doigt, et fait vivre la balle : laissée seule, elle frémit
   puis repart d'elle-même vers un bord ouvert, ou saute hors de l'image pour retomber dans un téléphone.
   Il ne décide pas où va la balle : quand elle sort, il le dit à l'écran qui mène (o.dit), qui choisit l'arrivée et prévient l'appareil suivant.

   const P=POSTE.cree({canvas, id, genre:'e' écran | 't' téléphone, vue:'mur'|'sol', sz:'tv'…, dit(evenement), surArrivee(b,ordre), surDepart(b,s)})
   P.ordre(o)        un ordre de l'écran qui mène : {c:'entre', b, type, pal, tA, e:{…}} · {c:'retire', b} · {c:'boum', b} · {c:'sz', sz}
   P.regard(vue)     l'état commun (écrans, joueurs, balles) ; P.horloge(T, dT) règle l'heure commune ; P.heure() la donne
   P.tient()         les balles présentes ici ; P.inf() la taille de l'appareil */
window.POSTE=(()=>{
const{Boite,TAILLES,TEINTES,rvb,clamp,rnd,hasard}=BALLE,reel=()=>performance.now()/1000;
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const FACETTES=[...Array(44)].map((_,i)=>{const y=1-2*(i+.5)/44,r=Math.sqrt(1-y*y),a=i*2.39996;return{d:[Math.cos(a)*r,y,Math.sin(a)*r],c:[[1,.35,.7],[.35,.85,1],[1,.85,.3],[.6,.45,1],[1,1,1],[.4,1,.6]][i%6]}});

function cree(o){
  const cv=o.canvas,R=RENDU.cree(cv,{pixels:o.genre==='t'?1.5e6:3.4e6,garde:!!o.garde,net:!!o.net});if(!R)return null;
  const B=new Boite({vue:o.vue==='sol'?'sol':'mur'});
  const P={R,B,id:o.id,genre:o.genre,sz:o.sz,vue:null,dT:0,regle:false,capteur:false,gel:false,portes:[],attente:[],lpx:0,hpx:0,m:null,texte:null};
  const dit=e=>{try{o.dit(e)}catch(x){console.error(x)}};

  /* ---------- la taille ---------- */
  function taille(){const l=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(l===P.lpx&&h===P.hpx&&P.m&&P.m.sz===P.sz)return;P.lpx=l;P.hpx=h;const m=BALLE.mesure(P.sz,l,h);m.sz=P.sz;P.m=m;B.G=m.G;B.regle(m.L,m.H);if(!P.capteur)pesanteur()}
  const pesanteur=()=>{if(B.vue==='sol')B.pese(0,0,1);else B.pese(0,B.G,0)};
  P.inf=()=>({sz:P.sz,ty:B.vue==='sol'?'sol':'mur',l:P.m.l,h:P.m.h,L:P.m.L,H:P.m.H,G:P.m.G});
  P.change=sz=>{if(TAILLES[sz]&&sz!==P.sz){P.sz=sz;taille()}};

  /* ---------- les capteurs : la vraie pesanteur, quand l'appareil la mesure (téléphone, tablette) ---------- */
  let nMes=0,fx=0,fy=0,fz=0,dern=0;
  function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null||a.y==null)return;let x=a.x,y=a.y,z=a.z||0;const n=Math.hypot(x,y,z);if(!(n>1&&n<90))return;if(IOS){x=-x;y=-y;z=-z}
    const an=((((screen.orientation&&screen.orientation.angle)||+window.orientation||0)%360)+360)%360;let sx=x,sy=y;if(an===90){sx=-y;sy=x}else if(an===270){sx=y;sy=-x}else if(an===180){sx=-x;sy=-y}
    const t=reel(),k=1-Math.exp(-clamp(t-dern,.001,.1)/.035);dern=t;fx+=(sx-fx)*k;fy+=(sy-fy)*k;fz+=(z-fz)*k;
    if(++nMes<4||B.vue==='sol')return;P.capteur=true;const s=B.G/9.81;B.pese(-fx*s,fy*s,clamp(fz/9.81,0,1))}
  P.capteurs=async()=>{try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)};
  if(typeof DeviceMotionEvent!=='undefined'&&!DeviceMotionEvent.requestPermission)addEventListener('devicemotion',mouvement);

  /* ---------- le doigt, la souris ---------- */
  const tenues=new Map(),vers=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*B.L,(e.clientY-r.top)/r.height*B.H]};
  cv.addEventListener('pointerdown',e=>{if(P.gel)return;const[x,y]=vers(e),b=B.attrape(x,y);if(!b)return;tenues.set(e.pointerId,b);try{cv.setPointerCapture(e.pointerId)}catch(x){}b.prep=0;b.touchee=B.t;e.preventDefault();if(o.surPrise)o.surPrise(b)});
  cv.addEventListener('pointermove',e=>{const b=tenues.get(e.pointerId);if(b){const[x,y]=vers(e);B.tient(b,x,y)}});
  const fin=e=>{const b=tenues.get(e.pointerId);if(!b)return;tenues.delete(e.pointerId);const[x,y]=vers(e);B.tient(b,x,y);B.lache(b,x,y);b.touchee=B.t};
  cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);cv.style.touchAction='none';

  /* ---------- la balle sort ---------- */
  function part(b,s){s.k='s';s.b=b.id;s.t=+P.heure().toFixed(3);for(const k of['p','vx','vy','x','y'])if(s[k]!=null)s[k]=+s[k].toFixed(3);if(s.w)s.w=s.w.map(v=>+v.toFixed(2));
    if(s.genre==='bord'&&B.ouvert[s.bord]===2){/* la porte d'un téléphone : laquelle ? */
      const x=b.x,p=P.portes.find(q=>x>=q.x0&&x<=q.x1)||P.portes.reduce((a,q)=>!a||Math.abs((q.x0+q.x1)/2-x)<Math.abs((a.x0+a.x1)/2-x)?q:a,null);s.genre='porte';s.vers=p?p.id:'';s.p=p?clamp((x-p.x0)/(p.x1-p.x0),0,1):.5;SONS.lance()}
    else SONS.sortie();
    dit(s);if(o.surDepart)o.surDepart(b,s)}
  B.surSortie=part;
  B.surChoc=(b,v,bord)=>{const f=clamp(v/(B.G*.75),0,1);SONS.choc(b.o.k,f);if(o.genre==='t'&&f>.12)vibre(6+f*26|0)};
  let vRoule=0;B.surRoule=(b,v)=>{vRoule=Math.max(vRoule,v)};
  const vibre=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};P.vibre=vibre;
  /* elle saute hors de l'image, vers la pièce */
  P.saute=b=>{if(b.etat!=='libre')return;B.saute(b);SONS.saut();part(b,{genre:'face',x:b.x/B.L,y:b.y/B.H,vx:b.vx,vy:b.vy})};
  /* l'appareil s'endort ou change de page : il rend ses balles */
  P.rend=()=>{for(const b of B.balles.slice()){if(b.etat==='parti'||b.etat==='saute')continue;dit({k:'s',b:b.id,genre:'rend',t:+P.heure().toFixed(3)});B.retire(b.id)}P.attente.length=0};

  /* ---------- les ordres de l'écran qui mène ---------- */
  P.heure=()=>reel()+P.dT;
  P.ordre=m=>{if(!m)return;
    if(m.c==='entre'){if(B.balle(m.b)){const b=B.balle(m.b);if(b.etat!=='saute'&&b.etat!=='parti')return;B.retire(m.b)}P.attente=P.attente.filter(a=>a.m.b!==m.b);P.attente.push({q:m.tA-P.dT,m})}
    else if(m.c==='retire'){B.retire(m.b);P.attente=P.attente.filter(a=>a.m.b!==m.b)}
    else if(m.c==='boum'){const b=B.balle(m.b);if(b){B.chocs.push({x:b.x,y:b.y,age:0,f:1.6,c:[1,.6,.2]});for(let i=0;i<46;i++){const a=Math.random()*6.283,s=rnd(4,26);B.points.push({x:b.x,y:b.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:rnd(.08,.22),c:[1,rnd(.4,.9),.15],d:.9,vie:rnd(.4,.9),f:1,a:1})}B.retire(m.b)}SONS.boum();vibre([300,60,200,60,400]);if(o.surBoum)o.surBoum(m)}
    else if(m.c==='sz')P.change(m.sz)};
  function arrivees(){const t=reel();for(let i=P.attente.length-1;i>=0;i--){const a=P.attente[i];if(t<a.q)continue;P.attente.splice(i,1);const m=a.m,b=B.cree(m.b,m.type,m.pal);b.chaud=m.chaud||0;b.dc=m.dc||0;b.sauts=0;b.touchee=-1e9;b.seuil=rnd(.6,1.3);
      B.entre(b,m.e);if(m.e.genre==='bord'&&o.genre==='t'){SONS.recu();vibre([30,30,60])}else SONS.entree();dit({k:'la',b:b.id});if(o.surArrivee)o.surArrivee(b,m)}}
  P.tient=()=>[...B.balles.filter(b=>b.etat!=='parti'&&b.etat!=='saute').map(b=>b.id),...P.attente.map(a=>a.m.b)];

  /* ---------- l'état commun : les bords ouverts et leur couleur, les portes du téléphone ---------- */
  const bords=[null,null,null,null];
  P.regard=v=>{P.vue=v;const iss=(v&&v.iss)||{};['g','d','h','b'].forEach((e,i)=>{const k=iss[e];if(o.genre==='e'){B.ouvert[e]=k!=null?1:0;bords[i]=k!=null?[...rvb(TEINTES[k%TEINTES.length][1]),.30]:null}});
    if(o.genre==='t'){const E=(v&&v.portes)||[],n=E.length,L=B.L,m=.12;P.portes=E.map((e,i)=>({id:e[0],n:e[1],k:e[2],x0:m+i*(L-2*m)/n+.04,x1:m+(i+1)*(L-2*m)/n-.04,c:rvb(TEINTES[e[2]%TEINTES.length][1])}));B.ouvert.h=n?2:0;B.seuilHaut=n?9:0}};

  /* ---------- la balle a sa vie : immobile, elle frémit puis repart ---------- */
  function vie(dt){const v=P.vue||{},patate=v.ph==='jeu';
    for(const b of B.balles){if(b.dc)b.chaud=Math.min(1,b.chaud+b.dc*dt);b.tremble=0;if(b.etat!=='libre')continue;
      const infos=(v.ba||[]).find(x=>x[0]===b.id)||[],trajets=infos[4]|0;
      if(o.genre==='t'){/* au téléphone, c'est le joueur qui la lance ; gardée trop longtemps, elle s'échappe */
        if(!patate&&P.portes.length&&B.t-b.nee>26&&B.t-b.touchee>3&&b.repos>.4){b.vy=-B.seuilHaut*2.2;b.vx=rnd(-2,2);b.y=Math.min(b.y,B.H*.5);b.nee=B.t}continue}
      if(patate&&B.t-b.nee>rnd(1.3,1.9)&&v.tel>0){P.saute(b);continue}
      if(b.prep){b.tremble=Math.sin(B.t*70)*.035;if(B.t>=b.prep){b.prep=0;b.repos=0;b.seuil=rnd(.6,1.4);b.sauts++;lance(b,trajets,v)}continue}
      if(b.repos>b.seuil&&B.t-b.touchee>1.2){b.prep=B.t+.34;SONS.fremit()}}}
  function lance(b,trajets,v){const tel=v.tel>0,ouv=['g','d','h'].filter(e=>B.ouvert[e]),sol=B.vue==='sol',autres=(v.nE|0)>1;
    const pFace=sol?(tel||autres?(b.sauts>=2?.85:.5):0):tel?(trajets>=1||b.sauts>=2?.85:.5):0;
    if(Math.random()<pFace){P.saute(b);return}
    const vers=ouv.length&&Math.random()<.88?hasard(ouv):'',[vx,vy]=B.elan(b,sol?'':vers);B.pousse(b,vx,vy);b.w[2]+=rnd(-8,8);SONS.saut()}

  /* ---------- la boucle ---------- */
  let avant=0,reste=0;const PAS=1/120;
  function image(){requestAnimationFrame(image);const t=reel(),dt=clamp(avant?t-avant:.016,.001,.1);avant=t;R.mesure(dt);taille();
    if(!P.gel){arrivees();reste+=dt;let n=0;vRoule=0;while(reste>=PAS&&n<30){B.pas(PAS);reste-=PAS;n++}if(n>=30)reste=0;vie(dt);B.trace();SONS.roule(vRoule)}
    /* les taches de lumière de la boule à facettes */
    const pts=B.points.slice();for(const b of B.balles){if(b.type!==3||b.a<.5)continue;const q=b.q,x=q[0],y=q[1],z=q[2],w=q[3];
      for(const f of FACETTES){const d=f.d,vz=2*(x*z-y*w)*d[0]+2*(y*z+x*w)*d[1]+(1-2*(x*x+y*y))*d[2];if(vz>-.22)continue;
        const vx=(1-2*(y*y+z*z))*d[0]+2*(x*y-z*w)*d[1]+2*(x*z+y*w)*d[2],vy=2*(x*y+z*w)*d[0]+(1-2*(x*x+z*z))*d[1]+2*(y*z-x*w)*d[2],k=3/-vz;
        pts.push({x:b.x+vx*k,y:b.y-vy*k,r:.30+.1*k/3,c:f.c,a:.34*(-vz)*b.a})}}
    const portes=o.genre==='t'&&B.balles.length?P.portes.map(p=>({x0:p.x0,x1:p.x1,c:p.c,f:1})):[];
    R.dessine(B.scene({bords,portes,points:pts}));if(o.surImage)o.surImage(dt)}
  P.demarre=()=>{taille();requestAnimationFrame(image)};
  taille();return P}
return{cree,IOS};
})();
