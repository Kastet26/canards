/* La bataille de châteaux : ce que partagent l'écran, le téléphone et les bancs d'essai.
   Équipes, munitions, manches, relief du terrain et plans des châteaux (pierre par pierre). Aucun affichage ici. */
const CH=(()=>{
const TAU=Math.PI*2,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lisse=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- équipes : 0 à gauche de l'écran, 1 à droite ---------- */
const EQUIPES=[
  {nom:'Les Lions',court:'Lions',c:'#d23b2c',clair:'#ff8a6e',fonce:'#5c120c',encre:'#fff4e6',sens:1},
  {nom:'Les Loups',court:'Loups',c:'#2f6fd0',clair:'#8fc0ff',fonce:'#0d2450',encre:'#f1f7ff',sens:-1}];
/* couleur du tir de chaque joueur : claires et bien distinctes sur le ciel comme sur la pierre */
const TIRS=['#ffd23a','#ff7ac0','#54e08a','#ff9a3a','#7fe3ff','#d2a0ff'];

/* ---------- munitions : F = casse, R = rayon touché ---------- */
const MUNITIONS={
  boulet:{nom:'Boulet',e:'●',quoi:'De la pierre, du sérieux.',r:.62,m:5,F:1.25,R:2.5,n:1,reb:.12},
  baril:{nom:'Baril de poudre',e:'✹',quoi:'Explose au premier choc.',r:.7,m:3,F:2.6,R:4.4,n:1,reb:0},
  grappe:{nom:'Mitraille',e:'⁂',quoi:'Six pierres d’un coup, en éventail.',r:.36,m:1.4,F:.55,R:1.7,n:6,reb:.2},
  meule:{nom:'Meule de fromage',e:'◕',quoi:'Rebondit et roule en cassant tout.',r:.98,m:4.5,F:.85,R:2.2,n:1,reb:.62},
  ruche:{nom:'Ruche',e:'✺',quoi:'Lâche les abeilles sur les téléphones d’en face.',r:.62,m:1.6,F:.35,R:1.8,n:1,reb:0}};
const SPECIALES=['baril','grappe','meule','ruche'];

/* ---------- les trois manches ---------- */
const MANCHES=[
  {id:'midi',nom:'Le siège de midi',phrase:'Grand beau temps, pas un souffle de vent. Visez la tour qui porte la couronne !',vent:0,apercu:.62},
  {id:'vent',nom:'Les bourrasques d’automne',phrase:'Le vent tourne et dévie les tirs. Regardez les drapeaux avant de lâcher !',vent:4.6,apercu:.42},
  {id:'neige',nom:'La nuit de feu et de neige',phrase:'Boulets enflammés et barils de poudre cachés dans les remparts : visez les barils !',vent:2.2,apercu:.42}];

/* ---------- tir ---------- */
const G=16,VMIN=9,VMAX=37,AMIN=6*PI/180,AMAX=80*PI/180;
/* p de 0 à 1 et angle en radians vers la vitesse de départ, dans le plan de l'écran */
const vitesse=(p,a)=>{const v=VMIN+(VMAX-VMIN)*clamp(p,0,1);return[v*Math.cos(a),v*Math.sin(a)]};

/* ---------- terrain : x vers la droite, y vers le haut, z vers le spectateur ---------- */
const BASE=0,TERRASSE=-3.6,RIVIERE=-7.7,XC=23,ZT=11.2;
const ondes=(x,z)=>.5*Math.sin(x*.21+1.3)*Math.cos(z*.17-.4)+.28*Math.sin(x*.47-z*.31+2)+.16*Math.sin(x*.9+z*.77);
const riviereX=z=>z<-12?-7*Math.sin((z+12)*.035)*lisse(-12,-50,z):0;
function relief(x,z){
  const dx=Math.abs(x-riviereX(z)),n=ondes(x,z);
  /* la profondeur : plateau des châteaux, marche, terrasse des catapultes, puis la pente vers le spectateur ; derrière, la prairie redescend */
  let y=BASE;
  y+=(TERRASSE-BASE)*lisse(6.6,9.1,z);y-=8.5*lisse(14.2,34,z);y-=5.5*lisse(-9.5,-42,z);
  /* la vallée de la rivière */
  const rive=lisse(3.2,z>8?6.4:13.5,dx);y=RIVIERE-1.6+(Math.max(y,RIVIERE+.8)-RIVIERE+1.6)*rive;
  /* des bosses partout, sauf sous les châteaux et les catapultes */
  const plat=Math.max(lisse(12,14.5,dx)*(1-lisse(38,44,dx))*lisse(-11,-8.5,z)*(1-lisse(5.4,6.8,z)),lisse(5.4,6.8,dx)*(1-lisse(34,40,dx))*lisse(8.3,9.2,z)*(1-lisse(13.4,15.4,z)));
  return y+n*(1-plat)*lisse(1.5,9,dx)}
/* places des catapultes (jusqu'à six par camp), de la plus proche de la rivière à la plus éloignée */
const PLACES=[15.6,11.4,19.8,7.2,24,28.2];/* en quinconce, pour que six catapultes tiennent dans l'image */
const place=(eq,i)=>{const s=EQUIPES[eq].sens;return{x:-s*PLACES[i%6],y:TERRASSE,z:ZT+(i===1||i===2||i===5?.75:-.75),s}};

/* ---------- plans des châteaux ----------
   Une pierre : f forme (b bloc, q quartier de tour ronde, c cône de toit, p planche, d dalle, t tonneau, o couronne), taille l (x) h (y) e (z)
   ou rayon R/Ri et angle A pour un quartier, centre x y z, rotation ry, m matière, k solidité. x positif = vers l'ennemi. */
const H=1.2;
function chantier(){const P=[];
  const add=o=>{P.push(Object.assign({ry:0,m:'pierre',k:1,rang:0},o));return P[P.length-1]};
  /* anneau de pierres en quartiers, joints décalés d'un rang à l'autre */
  function tour(cx,cz,R,n,rangs,o={}){const A=TAU/n,Ri=o.Ri||R-1.15,y0=o.y0||0;
    for(let j=0;j<rangs;j++)for(let i=0;i<n;i++)add({f:'q',R,Ri,A,h:H,x:cx,z:cz,y:y0+(j+.5)*H,ry:(i+(j%2?.5:0))*A,k:(o.k||1)*(o.haut&&j>=rangs-3?o.haut:1),rang:j,m:o.m||'pierre',part:o.part});
    let y=y0+rangs*H;
    /* le chemin de ronde : une dalle ronde un peu plus large, en quatre quartiers, puis les créneaux */
    if(o.dalle!==false){for(let i=0;i<4;i++)add({f:'q',R:R+.32,Ri:.02,A:TAU/4,h:.5,x:cx,z:cz,y:y+.25,ry:i*TAU/4+.4,m:'dalle',k:(o.k||1)*(o.haut||1),part:o.part});y+=.5}
    if(o.creneaux){const nc=o.creneaux;for(let i=0;i<nc;i++)add({f:'q',R:R+.3,Ri:R-.42,A:TAU/nc*.56,h:.95,x:cx,z:cz,y:y+.475,ry:i*TAU/nc,k:.8,part:o.part})}
    if(o.toit){const np=6;for(let i=0;i<np;i++)add({f:'q',R:R*.62,Ri:R*.4,A:TAU/np*.42,h:1.5,x:cx,z:cz,y:y+.75,ry:i*TAU/np+.2,m:'bois',k:.5,part:o.part});
      add({f:'c',R:R+.75,h:o.toit,x:cx,z:cz,y:y+1.5+o.toit/2,m:'ardoise',k:.6,part:o.part,drapeau:1})}
    return y}
  /* mur droit le long de x, en blocs d'environ L de long, joints décalés */
  function mur(x1,x2,z,rangs,o={}){const lon=x2-x1,n=Math.max(1,Math.round(lon/(o.L||1.9))),L=lon/n,e=o.e||1.15,y0=o.y0||0;
    for(let j=0;j<rangs;j++){const dec=j%2,xs=[];if(dec){xs.push([x1,L/2]);for(let i=0;i<n-1;i++)xs.push([x1+L/2+i*L,L]);xs.push([x2-L/2,L/2])}else for(let i=0;i<n;i++)xs.push([x1+i*L,L]);
      for(const[a,l]of xs){const y=y0+(j+.5)*H,cx=a+l/2;if(o.porte&&Math.abs(cx-o.porte.x)<o.porte.l/2&&y<o.porte.h){add({f:'p',l,h:H,e:.35,x:cx,y,z,m:'bois',k:.6,rang:j});continue}add({f:'b',l,h:H,e,x:cx,y,z,k:o.k||1,rang:j})}}
    const y=y0+rangs*H;if(o.creneaux){const m=Math.max(2,Math.round(lon/1.75)),p=lon/m;for(let i=0;i<m;i++)add({f:'b',l:p*.58,h:.95,e:.6,x:x1+(i+.5)*p,y:y+.475,z:z+(o.dehors||1)*(e/2-.3),k:.8})}
    return y}
  /* tour carrée creuse : n blocs par côté, en chaînage d'angle (un rang sur deux tourne) */
  function carre(cx,cz,n,c,rangs,o={}){const T=n*c,y0=o.y0||0,e=c;
    for(let j=0;j<rangs;j++){const y=y0+(j+.5)*H,kk=(o.k||1)*(o.haut&&j>=rangs-3?o.haut:1);
      const file=(horiz,sgn,plein)=>{const m=plein?n:n-2,d0=-(m-1)/2*c;for(let i=0;i<m;i++){const u=d0+i*c,v=sgn*(T-c)/2;const dec=0;
          add({f:'b',l:c,h:H,e,x:cx+(horiz?u+dec:v),z:cz+(horiz?v:u+dec),y,k:kk,rang:j,part:o.part,fen:o.fen&&horiz&&sgn>0&&i===(m>>1)&&o.fen.includes(j)?1:0})}};
      /* rang pair : grands côtés pleins en façade ; rang impair : blocs doubles aux angles pour croiser les joints */
      if(j%2===0){file(true,1,true);file(true,-1,true);file(false,1,false);file(false,-1,false)}
      else for(const sg of[1,-1]){const v=sg*(T-c)/2;add({f:'b',l:c*1.5,h:H,e,x:cx-T/2+c*.75,z:cz+v,y,k:kk,rang:j,part:o.part});add({f:'b',l:c*1.5,h:H,e,x:cx+T/2-c*.75,z:cz+v,y,k:kk,rang:j,part:o.part});
        const reste=n-3;for(let i=0;i<reste;i++)add({f:'b',l:c,h:H,e,x:cx+(i-(reste-1)/2)*c,z:cz+v,y,k:kk,rang:j,part:o.part});
        for(let i=0;i<n-2;i++)add({f:'b',l:c,h:H,e,x:cx+sg*(T-c)/2,z:cz+(i-(n-3)/2)*c,y,k:kk,rang:j,part:o.part})}}
    return y0+rangs*H}
  /* terrasse en dalles, créneaux carrés et socle de la couronne */
  function sommet(cx,cz,T,y,o={}){const D=T+.7;for(const sx of[-1,1])add({f:'d',l:D/2,h:.55,e:D,x:cx+sx*D/4,y:y+.275,z:cz,m:'dalle',k:o.k||1,part:o.part});y+=.55;
    const m=4,p=D/m;for(let i=0;i<m;i++)for(const sg of[1,-1])add({f:'b',l:p*.56,h:1,e:.55,x:cx-D/2+(i+.5)*p,y:y+.5,z:cz+sg*(D/2-.3),k:.7,rang:-1,part:o.part});
    for(const sg of[1,-1])for(let i=1;i<m-1;i++)add({f:'b',l:.55,h:1,e:p*.56,x:cx+sg*(D/2-.3),y:y+.5,z:cz-D/2+(i+.5)*p,k:.7,rang:-1,part:o.part});
    add({f:'b',l:1.5,h:1.15,e:1.5,x:cx,y:y+.575,z:cz,k:(o.k||1)*1.2,m:'dalle',socle:1,part:o.part});y+=1.15;
    add({f:'o',l:1.9,h:1.5,e:1.9,x:cx,y:y+.75,z:cz,m:'or',k:9,part:o.part});return y+1.5}
  return{P,add,tour,mur,carre,sommet}}

const PLANS=[
  /* midi : la citadelle. Tour d'avant, donjon au centre, tour d'arrière plus haute, remparts bas */
  ()=>{const c=chantier();
    c.tour(6.1,0,2.35,9,6,{creneaux:7});c.tour(-6.4,.2,2.2,9,8,{toit:3.6});
    for(const z of[3.1,-3.1]){c.mur(-4.4,4.1,z,4,{creneaux:1,dehors:Math.sign(z),porte:z>0?{x:-.1,l:2.4,h:2.6}:null})}
    const y=c.carre(-.2,0,3,1.62,9,{k:2.5,haut:1.7,part:'donjon',fen:[4,8]});c.sommet(-.2,0,4.86,y,{k:5,part:'donjon'});return c.P},
  /* automne : la forteresse élancée. Deux tours rondes à toit pointu, donjon rond, passerelles de bois */
  ()=>{const c=chantier();
    c.tour(6.5,1.1,1.95,8,8,{toit:3.4});c.tour(-6.6,-.6,2.05,8,9,{toit:3.8});c.tour(3.6,-2.6,1.7,8,5,{creneaux:6});
    c.mur(-4.7,4.7,3.3,3,{creneaux:1,dehors:1,porte:{x:0,l:2.6,h:2.6}});c.mur(-4.7,2.2,-3.3,4,{creneaux:1,dehors:-1});
    const y=c.tour(-.3,0,2.75,10,9,{k:2.5,haut:1.7,Ri:1.45,part:'donjon'});
    for(const[a,b,yy]of[[2.6,4.7,7.45],[-4.7,-3.2,7.45]])for(let i=0;i<2;i++)c.add({f:'p',l:b-a,h:.28,e:.85,x:(a+b)/2,y:yy,z:.45-i*.9,m:'bois',k:.4,pont:1});
    c.sommet(-.3,0,4.3,y,{k:5,part:'donjon'});return c.P},
  /* neige : le palais d'hiver. Double rempart, donjon carré haut, tours basses et barils de poudre sur les murs */
  ()=>{const c=chantier();
    c.tour(6.7,1.7,1.8,8,5,{creneaux:6});c.tour(6.7,-2.1,1.8,8,7,{toit:3});c.tour(-6.6,0,2.4,9,7,{toit:3.8});
    c.mur(-4.3,4.9,3.4,4,{creneaux:1,dehors:1,porte:{x:.3,l:2.6,h:2.6}});c.mur(-4.3,4.9,-3.4,4,{creneaux:1,dehors:-1});
    const y=c.carre(-.4,0,3,1.62,10,{k:2.5,haut:1.7,part:'donjon',fen:[4,8]});c.sommet(-.4,0,4.86,y,{k:5,part:'donjon'});
    for(const[x,z,y]of[[3.55,3.3,4.8],[-3.1,3.3,4.8],[6.7,1.7,6.5]])c.add({f:'t',R:.55,h:1.35,x,y:y+.675,z,m:'baril',k:.25});return c.P}];

/* plan posé sur le terrain pour un camp : à droite, le château est vu dans un miroir */
function chateau(manche,eq){const s=EQUIPES[eq].sens;return PLANS[manche%3]().map((p,i)=>Object.assign(p,{i,eq,x:-s*XC+s*p.x,y:BASE+p.y,ry:p.f==='q'?(s>0?p.ry:PI-p.ry):p.ry*s}))}

/* solidité selon le nombre de catapultes par camp, et usure : passé un moment, les murs se fissurent et tout casse plus vite */
const DUREE=70,DUR=[1,.5,2.6],resistance=(n,t,k)=>(.07+.155*n)*DUR[k]*(t<DUREE?1:Math.pow(.955,t-DUREE)),ampleur=(n,k)=>k===2?(n<2?1.1:1):(n<2?1.3:n<3?1.15:1)*(k?1.12:1),tours=n=>2+.3*n;

return{TAU,PI,DUREE,resistance,ampleur,tours,clamp,lisse,EQUIPES,TIRS,MUNITIONS,SPECIALES,MANCHES,G,VMIN,VMAX,AMIN,AMAX,vitesse,relief,riviereX,place,PLACES,chateau,BASE,TERRASSE,RIVIERE,XC,ZT,H}})();
if(typeof module!=='undefined')module.exports=CH;
