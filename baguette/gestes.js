/* La baguette magique : reconnaître le geste fait avec le téléphone. Aucun affichage ici, rien que du calcul (essayé dans Node par outils/tgestes.mjs).

   LE TÉLÉPHONE EST LA BAGUETTE. Son bord du haut en est la pointe. L'événement deviceorientation donne trois angles, dont on tire la direction de
   la pointe dans la pièce : c'est elle qu'on suit, et non les capteurs bruts, pour que le geste compte de la même façon quelle que soit la main,
   la prise et la marque du téléphone.
   Le pouce posé sur la pierre ouvre le geste, le pouce levé le ferme. Un téléphone rangé dans une poche ne jette donc jamais de sort.

   SIX GESTES, choisis pour ne pas se ressembler
     casse    un coup sec, de haut en bas, vers l'avant            nuit     abaisser lentement la pointe vers le sol
     lumiere  lever la pointe vers le plafond et l'y tenir         lierre   dessiner un grand rond
     envers   tourner le poignet, comme une clé                    givre    secouer de gauche à droite

     const G=GESTES.suivi({voulu:()=>'casse'});   voulu : le sort que le téléphone est en train d'expliquer ; dans le doute, c'est lui
     G.debut();                                   le pouce se pose
     G.ajoute(t,alpha,beta,gamma) → '' ou un geste reconnu (t en secondes)      G.fin() → {g:'casse'} ou {g:'',mot:'ce qui a manqué'}
     G.vitesse, G.pointe {e: hauteur en degrés}, G.trace [[x,y]…]                pour faire vivre la baguette à l'écran */
(racine=>{
const D=Math.PI/180,pince=(v,a,b)=>v<a?a:v>b?b:v;
/* les réglages, en degrés et en secondes : tout ce qu'on voudra adoucir ou durcir est ici */
const S={
  casse:{chute:34,vite:320,recul:.09},       // chute de la pointe, vitesse au plus fort, délai pendant lequel elle ne repart pas en arrière
  nuit:{chute:48,bas:-28,vite:330,tenue:.18},
  lumiere:{monte:27,haut:60,tenue:.34,seul:74,seulTenue:1.25,seulVoulu:.6},
  lierre:{tour:318,net:.76,long:72,rond:.32},
  envers:{tour:54,part:.92,fenetre:1.4,recul:.11},
  givre:{pas:13,coups:4,fenetre:2.3},
  calme:42,duree:7};
const matrice=(a,b,g)=>{const A=a*D,B=b*D,G=g*D,ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B),cg=Math.cos(G),sg=Math.sin(G);
  /* colonnes : les axes x (droite), y (haut, la pointe) et z (sortant de l'écran) du téléphone, dans la pièce (z vers le plafond) */
  return{x:[ca*cg-sa*sb*sg,cg*sa+ca*sb*sg,-cb*sg],y:[-cb*sa,ca*cb,sb],z:[cg*sa*sb+ca*sg,sa*sg-ca*cg*sb,cb*cg]}};
const sc=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vec=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  nor=a=>{const n=Math.hypot(...a)||1;return[a[0]/n,a[1]/n,a[2]/n]},moins=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];

function suivi({voulu=()=>''}={}){
  let P=[],m=null,r=null,vit=0,ouvert=false,pointe={e:0},cand=null;
  const G={get vitesse(){return vit},get pointe(){return pointe},get trace(){return P.map(p=>[p.x,p.y])},get points(){return P},get ouvert(){return ouvert},
    debut(){P=[];cand=null;ouvert=true;r=null;if(m)pousse(m.t,m.M,true)},
    /* suit la pointe même quand le pouce n'est pas posé, pour que la baguette bouge à l'écran */
    ajoute(t,a,b,g){if(b===null||b===undefined)return'';const M=matrice(+a||0,+b,+g||0);
      if(m&&t<=m.t)return'';if(m&&t-m.t>.35){m=null;if(ouvert)P=[]}
      if(m){const an=Math.acos(pince(sc(m.M.y,M.y),-1,1))/D,dt=t-m.t;vit+=(an/dt-vit)*pince(dt/.035,0,1)}
      pointe={e:Math.asin(pince(M.y[2],-1,1))/D};
      if(ouvert)pousse(t,M,!P.length);m={t,M};return ouvert&&P.length>3?juge(false):''},
    fin(){if(!ouvert)return{g:'',mot:''};const g=P.length>3?juge(true):'',mot=g?'':conseil();ouvert=false;return{g,mot}},
    ferme(){ouvert=false}};
  /* un point du geste : la pointe est déroulée à plat (x, y en degrés) en transportant avec elle un repère, sans le trou qu'aurait un azimut à la verticale */
  function pousse(t,M,premier){const y=M.y,e=Math.asin(pince(y[2],-1,1))/D;
    if(premier||!P.length){let d=vec(y,[0,0,1]);if(Math.hypot(...d)<.12)d=M.x;r=nor(moins(d,y.map(v=>v*sc(d,y))));P=[{t,x:0,y:0,e,l:0,w:0,v:0,vw:0,M}];return}
    const a=P[P.length-1],py=a.M.y,an=Math.acos(pince(sc(py,y),-1,1))/D,d=nor(moins(y,py.map(v=>v*sc(py,y)))),h=vec(r,py),dx=an>1e-4?an*sc(d,r):0,dy=an>1e-4?an*sc(d,h):0,dt=Math.max(.001,t-a.t);
    r=nor(moins(r,y.map(v=>v*sc(r,y))));
    /* ce que le téléphone a tourné autour de son propre axe : l'ancien axe x, ramené sur la nouvelle pointe, comparé au nouveau */
    const x0=nor(moins(a.M.x,y.map(v=>v*sc(a.M.x,y)))),dw=Math.atan2(sc(vec(x0,M.x),y),sc(x0,M.x))/D,k=pince(dt/.035,0,1);
    P.push({t,x:a.x+dx,y:a.y+dy,e,l:a.l+an,w:a.w+dw,v:a.v+(an/dt-a.v)*k,vw:a.vw+(Math.abs(dw)/dt-a.vw)*k,M});
    while(P.length>2&&t-P[0].t>S.duree)P.shift()}

  /* ---------- les mesures ---------- */
  const der=()=>P[P.length-1],depuis=s=>{const t=der().t-s;let i=P.length-1;while(i>0&&P[i-1].t>=t)i--;return i};
  /* depuis combien de temps la pointe est immobile */
  function calme(){let i=P.length-1;const z=der();while(i>0&&P[i].v<S.calme&&Math.abs(P[i].e-z.e)<9)i--;return z.t-P[i].t}
  function coup(i0=0){/* la plus belle chute : du point le plus haut au point d'après le plus bas, avec sa vitesse au plus fort */
    let hi=i0,best={c:0,v:0,a:i0,b:i0};for(let i=i0;i<P.length;i++){if(P[i].e>=P[hi].e)hi=i;const c=P[hi].e-P[i].e;if(c>best.c)best={c,a:hi,b:i}}
    let v=0,iv=best.b;for(let i=best.a;i<=best.b;i++){const j=Math.max(best.a,i-2),dt=P[i].t-P[j].t,s=dt>0?(P[j].e-P[i].e)/dt:0;if(s>v){v=s;iv=i}}return{...best,v,iv}}
  /* vers l'arrière, par-dessus l'épaule : on prend son élan. La face de l'écran regarde celui qui tient la baguette. */
  function arriere(c){if(P[c.b].e<12)return false;const A=P[c.a].M,B=P[c.b].M,d=[B.y[0]-A.y[0],B.y[1]-A.y[1]],n=[A.z[0],A.z[1]],ld=Math.hypot(...d),ln=Math.hypot(...n);return ld>.2&&ln>.35&&(d[0]*n[0]+d[1]*n[1])/(ld*ln)>.45}
  function rond(){/* on refait le chemin par pas de cinq degrés et on additionne les virages */
    const Q=[P[0]];for(const p of P)if(Math.hypot(p.x-Q[Q.length-1].x,p.y-Q[Q.length-1].y)>=5)Q.push(p);let T=0,A=0,best={t:0,net:0,long:0,rond:0};if(Q.length<8)return best;
    /* les virages les plus récents d'abord : l'élan du début ne gâche pas le rond */
    for(let i=Q.length-2;i>0;i--){const a=Math.atan2(Q[i].y-Q[i-1].y,Q[i].x-Q[i-1].x),b=Math.atan2(Q[i+1].y-Q[i].y,Q[i+1].x-Q[i].x);let d=(b-a)/D;d=((d+540)%360)-180;T+=d;A+=Math.abs(d);
      const n=Math.abs(T)/(A||1);if(Math.abs(T)>best.t&&n>.6){const Z=Q.slice(i-1),f=forme(Z);best={t:Math.abs(T),net:n,long:Q[Q.length-1].l-Q[i-1].l,rond:f}}if(best.t>=S.lierre.tour)break}
    return best}
  /* 1 : aussi large que haut ; 0 : un simple aller-retour */
  function axes(Z){let mx=0,my=0;for(const p of Z){mx+=p.x;my+=p.y}mx/=Z.length;my/=Z.length;let a=0,b=0,c=0;for(const p of Z){const x=p.x-mx,y=p.y-my;a+=x*x;b+=x*y;c+=y*y}const q=Math.sqrt((a-c)**2/4+b*b),m0=(a+c)/2;return{g:m0+q,p:Math.max(0,m0-q),u:.5*Math.atan2(2*b,a-c)}}
  const forme=Z=>{const o=axes(Z);return o.g>0?Math.sqrt(o.p/o.g):0};
  function secousses(){/* les allers et retours le long du plus grand axe */
    const Z=P.slice(depuis(S.givre.fenetre));if(Z.length<8)return 0;const u=axes(Z).u,c=Math.cos(u),s=Math.sin(u);let n=0,sens=0,ext=Z[0].x*c+Z[0].y*s;
    for(const p of Z){const v=p.x*c+p.y*s;if(sens>=0&&v>ext)ext=v,sens=sens||(v-ext>S.givre.pas?1:0);if(sens<=0&&v<ext)ext=v;
      if(!sens){const d=v-(Z[0].x*c+Z[0].y*s);if(Math.abs(d)>=S.givre.pas){sens=d>0?1:-1;ext=v;n=1}}
      else if((v-ext)*sens<=-S.givre.pas){sens=-sens;ext=v;n++}}return n}
  function cle(){const i=depuis(S.envers.fenetre);let b={w:0,l:1,vw:0,a:i};const z=der();for(let k=i;k<P.length-1;k++){const w=Math.abs(z.w-P[k].w),l=z.l-P[k].l;if(w>b.w)b={w,l,a:k}}let vw=0;for(let k=b.a;k<P.length;k++)vw=Math.max(vw,P[k].vw);return{...b,vw,part:b.w/Math.max(12,b.l)}}

  /* ---------- le verdict ---------- */
  /* chaque geste reçoit une note : 1, il est franc. Pouce encore posé, il faut 1 et que le geste soit fini ; pouce levé, un peu moins suffit.
     Le sort affiché sur le téléphone a droit à une petite indulgence. */
  function juge(leve){const v=voulu(),z=der(),aide=g=>g===v?1.18:1,N={};
    const c=coup(depuis(1.6)),co=calme(),e0=Math.min(...P.map(p=>p.e)),e1=Math.max(...P.map(p=>p.e)),o=rond(),k=cle(),n=secousses(),L=S.lumiere;
    if(!arriere(c))N.casse=Math.min(c.c/S.casse.chute,c.v/S.casse.vite)*aide('casse');
    const cl=coup();N.nuit=cl.v<S.nuit.vite||v==='nuit'&&cl.v<S.nuit.vite*1.25?Math.min(cl.c/S.nuit.chute,z.e<0?z.e/S.nuit.bas:0)*aide('nuit'):0;
    N.lumiere=Math.min((z.e-e0)/L.monte,z.e/L.haut)*aide('lumiere');if(z.e<L.haut*.85)N.lumiere=0;
    N.lierre=o.rond>=S.lierre.rond?Math.min(o.t/S.lierre.tour,o.net/S.lierre.net,o.long/S.lierre.long)*aide('lierre'):0;
    N.envers=k.part>=S.envers.part*(v==='envers'?.8:1)?k.w/S.envers.tour*aide('envers'):0;
    N.givre=n>=2?n/S.givre.coups*aide('givre'):0;
    /* un poignet qui tourne fait aussi basculer la pointe : c'est la clé qui compte */
    if(N.envers>=.85&&k.part>=S.envers.part)N.casse=0;
    /* des secousses font aussi de petites chutes et de petits ronds : trois allers-retours francs l'emportent sur eux */
    if(n>=3&&o.rond<.3){N.lierre=0;if(n>=4)N.casse=0}
    if(leve){let g='',m=.74;for(const i in N){let q=N[i];if(i==='casse'&&c.b<P.length-1&&z.t-P[c.b].t>.9)q*=.6;if(q>m){m=q;g=i}}return g}
    /* le coup sec et le tour de clé finissent par un arrêt : ils partent dès que le téléphone ralentit, s'il ne repart pas aussitôt (ce serait
       une secousse, ou la moitié d'un rond) */
    if(N.casse>=1&&n<3){if(z.v<Math.max(120,c.v*.45)){if(!cand)cand={g:'casse',t:z.t}}else if(cand&&cand.g==='casse'&&z.v>c.v*.55)cand=null;if(cand&&cand.g==='casse'&&z.t-cand.t>=S.casse.recul){cand=null;return'casse'}}
    else if(cand&&cand.g==='casse')cand=null;
    if(N.lierre>=1)return'lierre';
    if(N.givre>=1)return'givre';
    if(N.envers>=1&&n<4){if(z.vw<k.vw*.4&&z.v<Math.max(110,k.vw*.5)){if(!cand)cand={g:'envers',t:z.t}}else if(cand&&cand.g==='envers'&&z.vw>k.vw*.5)cand=null;if(cand&&cand.g==='envers'&&z.t-cand.t>=S.envers.recul){cand=null;return'envers'}}
    else if(cand&&cand.g==='envers')cand=null;
    if(N.nuit>=1&&co>=S.nuit.tenue)return'nuit';
    if(N.lumiere>=1&&co>=L.tenue)return'lumiere';
    if(z.e>=L.seul&&co>=(v==='lumiere'?L.seulVoulu:L.seulTenue)&&z.l<40)return'lumiere';
    return''}
  /* rien de reconnu : dire ce qui a manqué au geste que le téléphone expliquait */
  function conseil(){if(P.length<4)return'court';const v=voulu(),z=der(),c=coup(),L=z.l;if(z.t-P[0].t<.22&&L<20)return'court';if(L<22&&Math.abs(z.w)<30)return'petit';
    if(v==='casse')return c.c>=S.casse.chute*.8?'sec':'petit';if(v==='nuit')return c.v>=S.nuit.vite?'doux':'bas';if(v==='lumiere')return'haut';if(v==='lierre')return'rond';if(v==='envers')return'cle';if(v==='givre')return'secoue';return'encore'}
  return G}
const API={suivi,S,matrice};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else racine.GESTES=API;
})(typeof window!=='undefined'?window:globalThis);
