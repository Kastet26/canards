/* Minuit partout : à moins une, tous les écrans de la maison, les téléphones, le son et les lampes basculent ensemble. Dix, neuf, huit… et à zéro,
   le même feu d'artifice éclate partout à la fois. Ce fichier porte tout ce qu'il faut pour le montrer : l'heure exacte, le ciel, le compte à rebours,
   le feu d'artifice, les sons. Il sert sur les écrans (ensemble/minuit.js décide de l'heure, du son, de la musique et des lampes), sur les téléphones
   des invités (lib/applis.js le charge à la première annonce) et sur la télécommande de l'hôte (pour les textes).

   L'HEURE. Deux appareils n'ont jamais tout à fait la même heure, et un PC peut retarder de plusieurs secondes. Chaque appareil demande donc l'heure
   au site (une requête HEAD sur ce fichier : l'en-tête Date donne la seconde, l'en-tête x-timer du serveur donne les millièmes) et garde l'écart avec
   sa propre horloge. Tous comptent ainsi sur la même heure, à quelques centièmes de seconde près, et c'est la vraie. Sans réponse du site, un appareil
   se cale sur l'heure que l'écran meneur glisse dans ses annonces.
     MINUIT.heure()      l'heure exacte, en millisecondes        MINUIT.synchro()   redemande l'heure au site        MINUIT.horloge   {th,q,age}
     q : 3 au centième (x-timer), 2 au dixième (Date), 1 d'après l'écran meneur, 0 l'horloge de l'appareil

   LE PLAN. Tout découle d'une seule heure, t0 : chaque appareil sait où il en est rien qu'en regardant l'heure, et un écran allumé en retard retombe
   au bon endroit.
     P = {n, t0, av, fin, mot, sous, es, tv} n : son nom ; t0 : l'heure du zéro ; av : la durée de l'approche (secondes) ; fin : la durée du feu
                                             d'artifice ; mot, sous : le vœu et sa seconde ligne ('' : choisis d'après la date : « Bonne année » et le
                                             millésime dans la nuit du 31 décembre, « Minuit ! » un autre soir) ; es : 1 pour une répétition ;
                                             tv : l'heure d'après laquelle choisir les mots, si ce n'est pas t0 (la répétition dit ceux du vrai soir)
     avant t0-av     veille      rien ne se voit
     t0-av à t0-60   approche    une pastille dans un coin (« Minuit dans 7:42 »), ou le ciel en grand sur un écran qui n'a rien d'autre à montrer
     t0-60 à t0-10   minute      la bascule : le ciel, l'anneau qui se vide, le tic-tac
     t0-10 à t0      dix         les chiffres en géant, une gerbe d'or à chaque seconde
     t0 à t0+fin     fete        le vœu, le feu d'artifice (le même partout : il sort du nom du plan), puis les fusées que les invités tirent
     MINUIT.plan(P,{mode,plein,ac,surPhase,surSeconde,surFin,tire,discret})   mode : 'mur', 'sol' (image au sol : rien n'a de haut ni de bas, le texte est aussi
                         écrit à l'envers pour ceux d'en face) ou 'tel' ; plein() : vrai si cet écran montre le ciel en grand dès l'approche ;
                         ac() : le contexte audio si cet écran sonne ; tire(o) : sur un téléphone, envoie la fusée de l'invité ; discret : sur un
                         téléphone, seulement la pastille tant qu'on ne la touche pas (la télécommande de l'hôte)
     MINUIT.plan(null)   on arrête tout                      MINUIT.cours → {n,ph,r,es} ou null       MINUIT.occupe : un plan se voit en ce moment
     MINUIT.fusee({id,n,c,u,t})   la fusée d'un invité : n son prénom, c sa couleur, u où elle part (0 à gauche, 1 à droite), t l'heure du tir
     MINUIT.recoit(o)    sur un téléphone : ce que l'écran meneur vient d'annoncer (…/a/minuit, chiffré)
     MINUIT.textes(P)    les mots du plan : étiquettes, vœu, année
     MINUIT.voulu(réglages,T)   le plan que demandent les réglages de la soirée à l'heure T (voir ensemble/minuit.js)

   Rien ne clignote : le ciel bat une fois par seconde au plus, en fondu, et jamais plus de trois bombes n'éclatent dans la même seconde. */
(()=>{
if(window.MINUIT)return;
const SRC=document.currentScript.src,RACINE=new URL('../',SRC).href,TAU=Math.PI*2;
const borne=(x,a,b)=>Math.max(a,Math.min(b,x)),mel=(a,b,k)=>a+(b-a)*k,doux=k=>k*k*(3-2*k),lisse=(a,b,x)=>doux(borne((x-a)/(b-a),0,1)),dort=ms=>new Promise(f=>setTimeout(f,ms));
const alea=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const graine=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h|0};
const propre=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);

/* =====================================================================================================================================
   1. L'HEURE EXACTE
   ===================================================================================================================================== */
const H={th:0,vise:0,q:0,t:0,tm:Date.now(),large:0,cours:null,pairs:[],chef:null,doute:0,bon:0,sans:false},LOIN=36*3600e3;
/* un écart corrigé en douceur (un vingtième de seconde par seconde) : les chiffres ne sautent pas ; au-delà de quatre dixièmes, d'un coup */
function heure(){const T=Date.now();if(H.th!==H.vise){const d=H.vise-H.th,pas=Math.max(0,T-H.tm)*.05;H.th=Math.abs(d)<=pas||Math.abs(d)>400?H.vise:H.th+Math.sign(d)*pas}H.tm=T;return T+H.th}
function pose(th,q,large){if(!(Math.abs(th)<LOIN))return false;
  /* l'écran meneur dit tout autre chose que le site (une réponse du site gardée en route par un intermédiaire ?) : on reste avec la maison */
  if(q>=2&&H.chef!==null&&Date.now()-H.doute<600e3&&Math.abs(th-H.chef)>1500)return false;
  /* une mesure moins fine que la précédente ne la remplace pas : on garde ce que les deux ont en commun (l'horloge d'un appareil dérive d'un dixième
     de seconde par quart d'heure au pire) ; deux mesures qui se contredisent : la nouvelle l'emporte */
  const T=Date.now();if(H.t&&H.q>=2&&q>=2){const m=H.large+(T-H.t)*1e-4+5,lo=Math.max(th-large,H.vise-m),hi=Math.min(th+large,H.vise+m);if(lo<=hi){th=(lo+hi)/2;large=(hi-lo)/2}}
  if(!H.t)H.th=th;H.vise=th;H.q=q;H.large=large;H.t=T;return true}
async function sonde(){const a=performance.now(),d=Date.now(),r=await fetch(SRC,{method:'HEAD',cache:'no-store'}),rtt=performance.now()-a,D=Date.parse(r.headers.get('date')||'');
  if(!(D>0)||rtt>4000)throw new Error('heure');let f=-1,ve=0;
  /* x-timer : S<secondes>.<millionièmes>,VS0,VE<durée>. Seuls les millionièmes servent (la seconde vient de Date) ; trop près du changement de
     seconde, on ne saurait pas à laquelle les rattacher */
  const x=/^S(\d+)\.(\d{3,9}),VS\d+,VE(\d+)/.exec(r.headers.get('x-timer')||'');
  if(x){f=+('0.'+x[2])*1000;ve=+x[3];const s=Math.floor((D+f)/1000);if((+x[1]!==s&&+x[1]!==s+1)||f>=1000-ve-40)f=-1}
  return{d,rtt,D,f,ve}}
function synchro(){if(H.sans)return Promise.resolve(false);return H.cours||(H.cours=(async()=>{const S=[];let lo=-Infinity,hi=Infinity;
  /* ce que dit une réponse : le site a écrit sa seconde D entre notre envoi et notre réception */
  const coupe=s=>{lo=Math.max(lo,s.D-s.d-s.rtt);hi=Math.min(hi,s.D+1000-s.d)};
  for(let i=0;i<5;i++){try{const s=await sonde();S.push(s);coupe(s)}catch(e){}if(i>=2&&S.filter(s=>s.f>=0).length>=3)break;if(i<4)await dort(80+60*i)}
  if(!S.length)return false;
  /* au centième : la réponse la plus rapide, si une autre la confirme */
  const F=S.filter(s=>s.f>=0).map(s=>({th:s.D+s.f-s.d-(s.rtt-s.ve)/2,e:Math.max(2,(s.rtt-s.ve)/2)+3})).sort((a,b)=>a.e-b.e);
  if(F.length>=2&&F[0].th>=lo-40&&F[0].th<=hi+40&&F.slice(1).some(o=>Math.abs(o.th-F[0].th)<=o.e+F[0].e+25))return pose(F[0].th,3,F[0].e);
  /* à la seconde seulement : on vise l'instant où la seconde du site change, et chaque réponse coupe l'incertitude en deux */
  if(lo>hi){lo=-Infinity;hi=Infinity;coupe(S[S.length-1])}
  const rt=[...S].sort((a,b)=>a.rtt-b.rtt)[S.length>>1].rtt;
  for(let i=0;i<12&&hi-lo>Math.max(70,rt*1.4);i++){let w=(1000-(Date.now()+rt/2+(lo+hi)/2)%1000)%1000;if(w<40)w+=1000;await dort(w);try{coupe(await sonde())}catch(e){}if(lo>hi)return false}
  return pose((lo+hi)/2,hi-lo<450?2:1,(hi-lo)/2)})().catch(()=>false).finally(()=>{H.cours=null}))}
/* l'heure de l'écran meneur, glissée dans ses annonces : de tous les messages reçus, le plus rapide donne l'écart (à quelques centièmes de trajet près).
   Un appareil qui a eu l'heure du site la garde ; les autres suivent le meneur, pour que la maison compte au moins d'une seule voix. */
function pair(h,hq){h=+h;hq|=0;if(!(h>0))return;const T=Date.now(),bon=hq>=2;
  /* dès qu'un écran qui a l'heure du site parle, on n'écoute plus que ceux-là */
  if(bon){if(!H.bon)H.pairs.length=0;H.bon=T}else if(H.bon&&T-H.bon<90e3)return;else H.bon=0;
  H.pairs.push([T,h-T]);while(H.pairs.length>30||T-H.pairs[0][0]>90e3)H.pairs.shift();
  if(H.pairs.length<2)return;H.chef=Math.max(...H.pairs.map(p=>p[1]))+35;
  if(H.q>=2){if(hq>=2&&H.pairs.length>=4&&Math.abs(H.chef-H.vise)>1500){H.doute=T;H.q=0}else return}
  if(Math.abs(H.chef)<LOIN&&(!H.t||Math.abs(H.chef-H.vise)>30)){if(!H.t)H.th=H.chef;H.vise=H.chef;H.q=1;H.large=120;H.t=T}}

/* =====================================================================================================================================
   2. LES MOTS
   ===================================================================================================================================== */
const VOEUX_AN=['Santé, bonheur et fous rires','Embrassez vos voisins','Meilleurs vœux à tous','À tous ceux qu’on aime','Que cette année vous gâte','On trinque !','Que la fête continue'],
  VOEUX=['On trinque !','La nuit ne fait que commencer','Que la fête continue','Tous sur la piste','À tous ceux qui sont là ce soir'],
  ASTUCES_AN=['Servez les coupes','Tout le monde au salon','Trouvez qui embrasser à minuit','Préparez vos vœux','Gardez un œil sur les écrans'],
  ASTUCES=['Remplissez les verres','Rapprochez-vous des écrans','Ça va bientôt commencer','Gardez un œil sur les écrans'];
function textes(P){const tv=+P.tv>0?+P.tv:P.t0,d=new Date(tv),x=new Date(tv-12*3600e3),an=x.getMonth()===11&&x.getDate()===31&&x.getHours()<18,pile=d.getHours()===0&&d.getMinutes()===0,mot=propre(P.mot,34),sous=propre(P.sous,44);
  return{an:!mot&&an?String(x.getFullYear()+1):'',mot:mot||(an?'Bonne année':pile?'Minuit !':'C’est l’heure !'),nouvelAn:an&&!mot,pile,
    approche:pile?'Minuit approche':'Le grand moment approche',avant:pile?'avant minuit':'avant le grand moment',pastille:pile?'Minuit dans':'Dans',
    zero:mot||an?(pile?'Minuit !':'C’est l’heure !'):'',voeux:sous?[sous]:an&&!mot?VOEUX_AN:VOEUX,astuces:an&&!mot?ASTUCES_AN:ASTUCES}}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const dans=s=>{s=Math.max(0,Math.ceil(s));const m=Math.round(s/60);return s>=90?'dans '+m+' minutes':s>=45?'dans une minute':'dans '+s+' secondes'};
const phaseDe=(P,r)=>r>P.av?'veille':r>60?'approche':r>10?'minute':r>0?'dix':r>-P.fin?'fete':'fini';
/* Des réglages de la soirée (ensemble/minuit.js : t0 le rendez-vous, es le zéro de la répétition, mot, sous, fin) au plan à suivre à l'heure T, ou null.
   Les écrans et la télécommande passent tous par ici : ils suivent donc le même plan, au même nom. */
const AV=480,ES_AV=75,ES_FIN=60,H12=12*3600e3;
/* le minuit du Nouvel An, si on est le 31 décembre après midi */
const reveillon=T=>{const d=new Date(T);return d.getMonth()===11&&d.getDate()===31&&d.getHours()>=12?new Date(d.getFullYear()+1,0,1).getTime():0};
/* une répétition dit les mots du vrai soir : ceux du rendez-vous pris, sinon ceux du Nouvel An s'il est à moins de quinze jours */
function vraiSoir(g,T){if(g.t0>T)return g.t0;const d=new Date(T),an=new Date(d.getFullYear()+1,0,1).getTime();return an-T<15*86400e3?an:new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime()}
function voulu(g,T,loin){if(!g)return null;if(g.es&&T<g.es+ES_FIN*1000&&T>g.es-600e3)return{n:'e'+g.es,t0:g.es,av:ES_AV,fin:ES_FIN,mot:g.mot||'',sous:g.sous||'',es:1,tv:vraiSoir(g,T)};
  if(g.t0&&T<g.t0+g.fin*1000&&(loin||T>g.t0-H12))return{n:'m'+g.t0,t0:g.t0,av:AV,fin:g.fin,mot:g.mot||'',sous:g.sous||'',es:0,tv:0};return null}

/* =====================================================================================================================================
   3. LE PROGRAMME DU FEU D'ARTIFICE : la liste des bombes, tirée du nom du plan (la même sur tous les appareils)
      tb : l'instant où elle éclate (secondes après t0) ; u : sa place en largeur ; ap : la hauteur où elle éclate ; ty : son genre ; c, c2 : ses couleurs ;
      s : sa taille ; m : la durée de sa montée ; v : sa place en hauteur quand l'image est au sol ; d : le retard de son bruit
   ===================================================================================================================================== */
const COUL=[[1,.72,.28],[1,.94,.84],[1,.18,.13],[.22,1,.38],[.28,.48,1],[.74,.38,1],[.2,.92,1],[1,.5,.1],[1,.32,.62],[1,.93,.32]],OR=0,BLANC=1,RUBIS=2,VIFS=[2,3,4,5,6,7,8,9],
  GENRES=['pivoine','chrys','pivoine','saule','palmier','anneau','crepitant','chrys'];
/* la couleur d'un invité (les douze teintes de son téléphone) */
const TEINTES=[[1,.3,.3],[1,.55,.15],[1,.85,.2],[.5,1,.3],[.2,1,.6],[.2,.9,1],[.3,.55,1],[.55,.4,1],[.85,.4,1],[1,.35,.75],[1,.94,.84],[1,.72,.28]];
function programme(P){const r=alea(graine(String(P.n))),S=[],fin=P.fin,au=L=>L[r()*L.length|0],tous=VIFS.concat(OR,BLANC);
  const tir=(tb,u,ap,ty,c,s,c2)=>{if(tb<fin-1.5)S.push({tb,u,ap,ty,c,s,c2:c2===undefined?-1:c2,m:1.05+.35*r(),g:(r()*1e9)|0,v:.16+.68*r(),d:.08+.2*r()})};
  /* les dix dernières secondes : des gerbes d'or jaillissent à chaque chiffre, une de plus à chaque fois */
  for(let n=10;n>=1;n--)S.push({tb:-n,ty:'gerbe',k:Math.min(9,12-n),g:(r()*1e9)|0});
  /* zéro : sept bombes d'un coup */
  tir(0,.5,.8,'kamuro',OR,1.6);tir(0,.22,.7,'pivoine',BLANC,1.25,OR);tir(0,.78,.7,'pivoine',BLANC,1.25,OR);tir(.14,.07,.58,'chrys',RUBIS,1.05);tir(.14,.93,.58,'chrys',4,1.05);tir(.5,.36,.9,'saule',OR,1.15);tir(.5,.64,.9,'saule',OR,1.15);
  const long=fin>=100,bf=long?75:Math.max(14,fin-4),f0=bf-10,dense=long?16:f0;
  /* le vœu tient le milieu de l'écran : les bombes éclatent de part et d'autre */
  for(let t=1.3,i=0;t<dense;t+=.62+.3*r(),i++)tir(t,i%2?.06+.24*r():.7+.24*r(),.56+.36*r(),au(GENRES),au(tous),.8+.45*r(),r()<.3?au([OR,BLANC]):-1);
  if(long){
    /* les saules d'or, de gauche à droite */
    for(let i=0;i<5;i++)tir(16.6+i*1.9,.12+.19*i,.8+.08*r(),i===2?'kamuro':'saule',OR,1.35);
    /* les duos : deux bombes jumelles, chacune sa couleur */
    for(let i=0;i<8;i++){const t=26.2+i*1.2,u=.1+.34*r(),a=.55+.33*r(),ty=au(['pivoine','chrys','anneau']);tir(t,u,a,ty,au(VIFS),1);tir(t,1-u,a,ty,au(VIFS),1)}
    /* l'escalier : de petites bombes qui montent d'un bord à l'autre, puis reviennent */
    for(let i=0;i<24;i++){const k=i%12;tir(36+i*.4,i<12?.06+k*.08:.94-k*.08,.45+.035*k,'pivoine',VIFS[i%VIFS.length],.6)}
    /* les anneaux et les palmiers */
    for(let i=0;i<10;i++)tir(46.2+i*.95,.08+.84*r(),.6+.3*r(),i%2?'palmier':'anneau',i%2?OR:au(VIFS),i%2?1.25:1.05,i%2?-1:BLANC);
    /* les crépitants, de plus en plus gros */
    for(let i=0;i<10;i++)tir(56+i*.85,.08+.84*r(),.58+.32*r(),'crepitant',au([BLANC,OR,9,8,6]),.9+.05*i)}
  /* le bouquet final : trois bombes par seconde, or, blanc et rubis, sur toute la largeur */
  for(let t=f0,i=0;t<bf-.6;t+=.34,i++)tir(t,.05+.9*((i*.382+.1)%1),.5+.42*r(),au(['pivoine','chrys','kamuro','crepitant']),au([OR,OR,BLANC,RUBIS]),.95+.5*r(),r()<.4?BLANC:-1);
  tir(bf,.25,.78,'kamuro',OR,1.6);tir(bf,.75,.78,'kamuro',OR,1.6);tir(bf+.3,.5,.86,'kamuro',BLANC,1.9,OR);
  /* puis la fête continue : une bombe de temps en temps, et les fusées des invités */
  for(let t=bf+5;t<fin-3;t+=2.4+2.6*r())tir(t,.07+.86*r(),.55+.36*r(),au(GENRES),au(tous),.85+.5*r(),r()<.25?au([OR,BLANC]):-1);
  return S.sort((a,b)=>a.tb-b.tb)}

/* =====================================================================================================================================
   4. LE CIEL ET LE FEU : des milliers d'étincelles (position, vitesse, frein de l'air, pesanteur), dessinées en points de lumière qui s'additionnent
      dans une image gardée d'une fois sur l'autre (les traînées), puis un halo, la fumée éclairée et le reflet sur l'eau.
      Repère : x de 0 à A (la largeur divisée par la hauteur), y de 0 (en bas) à 1.
   ===================================================================================================================================== */
const BRAISE=1,SCINT=2,ECLAT=4,CRAQ=8;
const VS='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}',TETE='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 uv;',
  FS_FOND=TETE+'uniform sampler2D s;uniform float f,e;void main(){gl_FragColor=max(texture2D(s,uv)*f-vec4(e),0.);}',
  FS_FLOU=TETE+'uniform sampler2D s;uniform vec2 d;void main(){vec3 c=texture2D(s,uv).rgb*.227027;c+=(texture2D(s,uv+d*1.3846).rgb+texture2D(s,uv-d*1.3846).rgb)*.316216;c+=(texture2D(s,uv+d*3.2308).rgb+texture2D(s,uv-d*3.2308).rgb)*.07027;gl_FragColor=vec4(c,1.);}',
  VS_PT='attribute vec3 a;attribute vec3 c;varying vec3 v;void main(){gl_Position=vec4(a.xy,0.,1.);gl_PointSize=a.z;v=c;}',
  FS_PT='precision mediump float;varying vec3 v;uniform float g;void main(){float k=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(v*(k*k*g),1.);}',
  FS_CIEL=TETE+`uniform sampler2D A,C,E;uniform vec2 r;uniform float t,sol,eau,dore,bat,clair,gr;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*no(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float etoiles(vec2 p,float n,float s){vec2 g=p*n,id=floor(g),f=fract(g)-.5;float rn=h(id);return step(s,rn)*smoothstep(.085,0.,length(f-(vec2(h(id+.7),h(id+3.1))-.5)*.7))*(.5+.5*sin(t*.55+rn*40.));}
vec3 nuit(vec2 p,float as){return mix(vec3(.03,.04,.105),vec3(.004,.006,.022),smoothstep(0.,.85,p.y))+vec3(.022,.024,.05)*fb(vec2(p.x*as*1.6+3.,p.y*2.2))*smoothstep(.1,.75,p.y);}
void main(){float as=r.x/r.y;vec2 p=uv;vec3 col;
  if(sol>.5){vec2 q=vec2(p.x*as,p.y);col=vec3(.006,.008,.024)+vec3(.014,.016,.036)*fb(q*3.+t*.01);
    col+=vec3(.72,.8,1.)*etoiles(q,38.,.9)*.8;
    float b=max(abs(p.x-.5),abs(p.y-.5))*2.+.09*(fb(q*5.+t*.08)-.5);
    col+=vec3(1.,.66,.2)*dore*(.07+.2*bat)*smoothstep(.5,1.08,b);
    col+=texture2D(A,p).rgb+texture2D(C,p).rgb*1.25+texture2D(E,p).rgb*.7;}
  else if(eau>0.&&p.y<eau){
    /* l'eau : tout le ciel s'y reflète, tassé, brisé en traits par les vaguelettes */
    float d=(eau-p.y)/eau,v=fb(vec2(p.x*as*7.,d*46.-t*.45)),w=sin(d*r.y*.55+v*7.+t*1.5);
    vec2 q=vec2(p.x+(v-.5)*.012*(.3+d),eau+d*(1.-eau)*.97);
    vec3 feu=texture2D(C,q).rgb*2.6+texture2D(E,q).rgb*1.9;
    col=nuit(q,as)*.55+vec3(1.,.6,.19)*dore*(.05+.09*bat)*exp(-d*3.);
    col+=feu*vec3(.8,.86,1.)*(.5+.5*w)*(.95-.45*d);
    /* les lumières de la rive d'en face */
    float lx=p.x*as*23.,on=step(.5,h(vec2(floor(lx),7.)));
    col+=vec3(1.,.74,.42)*on*smoothstep(.5,.0,abs(fract(lx)-.5)*2.2)*exp(-d*7.)*(.4+.6*w)*.3;
    col=mix(col,vec3(.004,.006,.014),smoothstep(.0,.035,d)*.0+smoothstep(.02,.0,d)*.5);}
  else{float y=max(p.y-eau,0.);col=nuit(p,as);
    col+=vec3(.78,.85,1.)*(etoiles(vec2(p.x*as,p.y),46.,.86)+.6*etoiles(vec2(p.x*as+7.,p.y),90.,.9))*smoothstep(.14,.5,p.y);
    col+=vec3(1.,.6,.19)*dore*(exp(-y*5.5)*(.1+.17*bat)+exp(-y*22.)*.13);
    vec3 large=texture2D(E,p).rgb;
    col+=texture2D(A,p).rgb+texture2D(C,p).rgb*1.6+large*(.4+.8*fb(vec2(p.x*as*2.2+t*.015,p.y*2.6-t*.02)));
    if(eau>0.){float ch=eau+.012+.026*fb(vec2(p.x*as*1.7+9.,1.))+.009*no(vec2(p.x*as*14.,3.));
      col=mix(col,vec3(.004,.005,.013)+large*.06,smoothstep(ch+.0015,ch-.0015,p.y));
      float lx=p.x*as*23.,id=floor(lx),on=step(.5,h(vec2(id,7.)));
      col+=vec3(1.,.74,.42)*on*smoothstep(.0045,.0,length(vec2((fract(lx)-.5)/23.,p.y-eau-.003-.006*h(vec2(id,3.)))))*(.75+.25*sin(t*.8+id));}}
  vec2 v=uv-.5;col*=(1.-dot(v,v)*.5)*clair;col+=(h(gl_FragCoord.xy+gr)-.5)/170.;gl_FragColor=vec4(col,1.);}`;

function moteur(cv,mode,qualite){const SOL=mode==='sol',TEL=mode==='tel',NMAX=Math.round((TEL?2800:9000)*Math.min(1,qualite+.15)),EAU=SOL||TEL?0:.16;
  const P={n:0,x:new Float32Array(NMAX),y:new Float32Array(NMAX),vx:new Float32Array(NMAX),vy:new Float32Array(NMAX),a:new Float32Array(NMAX),l:new Float32Array(NMAX),s:new Float32Array(NMAX),r:new Float32Array(NMAX),g:new Float32Array(NMAX),b:new Float32Array(NMAX),
    d:new Float32Array(NMAX),w:new Float32Array(NMAX),z:new Float32Array(NMAX),k:new Uint8Array(NMAX)},V=new Float32Array(NMAX*6),fusees=[];
  let A=1.78,L=1,W=2,Hh=2,budget=qualite,sale=0,gl=null,G=null,c2=null,perdu=false,tImg=0,lent=0,fige=false;const PERS=.03,ECLAT_K=5;
  function met(x,y,vx,vy,l,s,r,g,b,k,d,w){if(P.n>=NMAX)return;const i=P.n++;P.x[i]=x;P.y[i]=y;P.vx[i]=vx;P.vy[i]=vy;P.a[i]=0;P.l[i]=l;P.s[i]=s;P.r[i]=r;P.g[i]=g;P.b[i]=b;P.k[i]=k;P.d[i]=d;P.w[i]=w;P.z[i]=Math.random()}
  function pas(dt){const br=dt*(SOL?16:22);for(let i=0;i<P.n;){const a=P.a[i]+=dt;
      if(a>=P.l[i]){if(P.k[i]&CRAQ&&P.n<NMAX-3)for(let j=0;j<2;j++){const an=Math.random()*TAU,v=.03+.05*Math.random();met(P.x[i],P.y[i],Math.cos(an)*v*L,Math.sin(an)*v*L,.3+.45*Math.random(),.0042,1,.9,.7,SCINT,3,.1)}
        const j=--P.n;if(i!==j){P.x[i]=P.x[j];P.y[i]=P.y[j];P.vx[i]=P.vx[j];P.vy[i]=P.vy[j];P.a[i]=P.a[j];P.l[i]=P.l[j];P.s[i]=P.s[j];P.r[i]=P.r[j];P.g[i]=P.g[j];P.b[i]=P.b[j];P.k[i]=P.k[j];P.d[i]=P.d[j];P.w[i]=P.w[j];P.z[i]=P.z[j]}continue}
      const f=Math.exp(-P.d[i]*dt);P.vx[i]*=f;P.vy[i]=P.vy[i]*f-P.w[i]*dt;P.x[i]+=P.vx[i]*dt;P.y[i]+=P.vy[i]*dt;
      /* une étoile à traîne sème des braises derrière elle */
      if(P.k[i]&BRAISE&&Math.random()<br&&a<P.l[i]*.8)met(P.x[i],P.y[i],P.vx[i]*.06+(Math.random()-.5)*.012,P.vy[i]*.06+(Math.random()-.5)*.012,.4+.7*Math.random(),P.s[i]*.6,P.r[i]*.9+.1,P.g[i]*.55+.2,P.b[i]*.3+.05,0,2.5,SOL?0:.05);i++}}
  /* une bombe éclate en (x,y) */
  function eclate(sh,x,y){const C=sh.rvb||COUL[sh.c]||COUL[0],C2=sh.c2>=0?COUL[sh.c2]:null,S=sh.s*L*(SOL?.8:1),B=budget*(P.n>NMAX*.7?.5:1),ra=alea(sh.g),g=SOL?0:1,fr=SOL?1.3:1;
    const sph=()=>{const z=ra()*2-1,an=ra()*TAU,q=Math.sqrt(1-z*z);return[q*Math.cos(an),q*Math.sin(an)]},et=(D,v,l,s,c,k,d,w)=>met(x,y,D[0]*v,D[1]*v,l,s,c[0],c[1],c[2],k,d*fr,w*g*L);
    met(x,y,0,0,.7,.1*S,.5,.45,.38,ECLAT,0,0);sale=240;
    if(sh.ty==='pivoine'||sh.ty==='chrys'||sh.ty==='crepitant'){const n=Math.round(125*B*Math.min(1.5,sh.s)),k=sh.ty==='chrys'?BRAISE:sh.ty==='crepitant'?CRAQ:0;
      for(let i=0;i<n;i++)et(sph(),.44*S*(.93+.07*ra()),(sh.ty==='chrys'?1.9:1.5)+.6*ra(),.006,C,k,1.9,.055);
      if(C2)for(let i=0,m=Math.round(45*B);i<m;i++)et(sph(),.22*S*(.9+.1*ra()),1.2+.5*ra(),.0048,C2,0,1.9,.055)}
    else if(sh.ty==='saule'){for(let i=0,n=Math.round(78*B);i<n;i++)et(sph(),.36*S*(.72+.28*ra()),3+1.2*ra(),.0046,C,BRAISE,1.05,.12)}
    else if(sh.ty==='kamuro'){for(let i=0,n=Math.round(130*B);i<n;i++)et(sph(),.42*S*(.8+.2*ra()),2.7+1.1*ra(),.0048,C,BRAISE|SCINT,1.15,.11);
      if(C2)for(let i=0,m=Math.round(40*B);i<m;i++)et(sph(),.2*S,1.3+.4*ra(),.005,C2,0,1.9,.055)}
    else if(sh.ty==='palmier'){for(let j=0;j<9;j++){const D=sph(),q=Math.hypot(D[0],D[1])||1,E=[D[0]/q*(.6+.4*q),D[1]/q*(.6+.4*q)];for(let i=0,n=Math.max(3,Math.round(7*B));i<n;i++)et(E,.52*S*(.76+.24*i/n),2.1+.6*ra(),.0058,C,BRAISE,1.5,.1)}
      for(let i=0,m=Math.round(30*B);i<m;i++)et(sph(),.16*S,1+.4*ra(),.0046,COUL[BLANC],SCINT,2,.05)}
    else if(sh.ty==='anneau'){const ph=ra()*TAU,k=.3+.55*ra(),c=Math.cos(ph),s=Math.sin(ph),n=Math.round(70*B);
      for(let i=0;i<n;i++){const an=i/n*TAU,X=Math.cos(an),Y=Math.sin(an)*k;et([X*c-Y*s,X*s+Y*c],.4*S,1.6+.3*ra(),.0054,C,0,1.9,.05)}
      for(let i=0,m=Math.round(26*B);i<m;i++)et(sph(),.13*S,1.1+.4*ra(),.0048,C2||COUL[BLANC],0,2,.05)}}
  /* une gerbe : k jets d'or qui jaillissent du bas (au sol : un anneau d'or qui s'ouvre depuis le centre) */
  function gerbe(sh){const ra=alea(sh.g),k=sh.k;sale=240;
    if(SOL){const n=Math.round((26+9*k)*budget),v=.3*L*(1+.05*k);for(let i=0;i<n;i++){const an=i/n*TAU+ra();met(A/2,.5,Math.cos(an)*v,Math.sin(an)*v,.75+.2*ra(),.0048,1,.74,.3,BRAISE,2.1,0)}return}
    for(let j=0;j<k;j++){const x=(j+.5+(ra()-.5)*.3)/k*A,incl=(ra()-.5)*.14,n=Math.round(7*budget)+3;
      for(let i=0;i<n;i++)met(x,EAU,(incl+(ra()-.5)*.05)*L,(.6+.3*ra()+.02*k)*L,.7+.35*ra(),.005,1,.76,.32,BRAISE,2.3,.3*L)}}
  /* où en sont les bombes du programme à l'instant s : on lance les fusées, on fait éclater ; une bombe passée depuis longtemps est oubliée */
  function suit(S,s,surNom){for(const sh of S){if(sh.f)continue;
      if(sh.ty==='gerbe'){if(s>=sh.tb){sh.f=1;if(s<sh.tb+.3)gerbe(sh)}continue}
      const m=SOL?0:sh.m,tl=sh.tb-m;if(s<tl)continue;sh.f=1;if(s>sh.tb+.3)continue;
      const x1=sh.u*A,y1=SOL?sh.v:EAU+(1-EAU)*borne(sh.ap,.3,.93)*(TEL?.94:1);
      if(SOL||s>=sh.tb){eclate(sh,x1,y1);if(sh.nom&&surNom)surNom(sh,x1/A,y1)}
      else fusees.push({sh,x0:x1+(alea(sh.g+1)()-.5)*.16*L,x1,y1,tl,m})}
    for(let i=fusees.length-1;i>=0;i--){const f=fusees[i],k=(s-f.tl)/f.m;
      if(k>=1){fusees.splice(i,1);eclate(f.sh,f.x1,f.y1);if(f.sh.nom&&surNom)surNom(f.sh,f.x1/A,f.y1);continue}
      const k0=Math.max(0,f.k||0),n=borne(Math.ceil((k-k0)*f.m*70),1,8);f.k=k;sale=240;
      for(let j=1;j<=n;j++){const kk=mel(k0,k,j/n),q=1-(1-kk)*(1-kk),x=mel(f.x0,f.x1,kk)+Math.sin(kk*9+f.sh.g)*.004*L,y=mel(TEL?-.02:EAU,f.y1,q);
        met(x,y,0,0,.09,.0056,.9,.78,.55,0,0,0);if(j%2)met(x,y,(Math.random()-.5)*.02,-.04*Math.random(),.3+.3*Math.random(),.0036,.9,.55,.2,0,2,.06)}}}

  /* ---------- le dessin ---------- */
  const prog=(vs,fs,U)=>{const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s},p=gl.createProgram();
      gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('lien');const o={p};for(const u of U)o[u]=gl.getUniformLocation(p,u);return o},
    cible=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f,w,h}};
  function allume(){gl=null;G=null;try{gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'high-performance'})}catch(e){}
    if(!gl)return false;try{G={fond:prog(VS,FS_FOND,['s','f','e']),flou:prog(VS,FS_FLOU,['s','d']),pt:prog(VS_PT,FS_PT,['g']),ciel:prog(VS,FS_CIEL,['A','C','E','r','t','sol','eau','dore','bat','clair','gr'])};
      G.carre=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,G.carre);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);G.pts=gl.createBuffer();G.c=gl.getAttribLocation(G.pt.p,'c');
      G.maxPt=(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)||[1,64])[1];gl.disable(gl.DEPTH_TEST);return true}catch(e){console.warn('minuit : feu d’artifice sans WebGL',e);gl=null;return false}}
  function taille(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,maxi=TEL?1000:qualite<.6?1180:1600,k=Math.min(TEL?Math.min(1.5,devicePixelRatio||1):1,maxi/Math.max(w,h));
    W=Math.max(8,Math.round(w*k));Hh=Math.max(8,Math.round(h*k));A=W/Hh;L=SOL?Math.min(1,A)*.9:Math.min(1,A/1.5);cv.width=W;cv.height=Hh;
    if(gl&&G){for(const k of['A','B','M','C','D','E','F'])if(G[k]){gl.deleteTexture(G[k].t);gl.deleteFramebuffer(G[k].f)}
      const d=n=>[Math.max(2,Math.round(W/n)),Math.max(2,Math.round(Hh/n))];G.A=cible(W,Hh);G.B=cible(W,Hh);G.M=cible(...d(2));G.C=cible(...d(4));G.D=cible(...d(4));G.E=cible(...d(16));G.F=cible(...d(16));sale=2}
    else if(c2){c2.fillStyle='#02030a';c2.fillRect(0,0,W,Hh)}}
  function passe(p,src,dst,regle){gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:W,dst?dst.h:Hh);gl.useProgram(p.p);gl.bindBuffer(gl.ARRAY_BUFFER,G.carre);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    if(src){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(p.s,0)}if(regle)regle();gl.drawArrays(gl.TRIANGLES,0,3)}
  /* les étincelles, rangées pour la carte graphique : place, taille, couleur (déjà multipliée par l'éclat du moment) */
  function range(){const hp=Hh*(SOL?1.12:1),mx=G?G.maxPt:64;let o=0;for(let i=0;i<P.n;i++){const k=P.a[i]/P.l[i],K=P.k[i];let I,r=P.r[i],g=P.g[i],b=P.b[i],s=P.s[i];
      if(K&ECLAT){I=Math.min(1,k*7)*(1-k)*(1-k);s*=.7+.5*k}
      else{I=(k<.06?1.5:1)*(1-lisse(.58,1,k));if(K&SCINT&&k>.42&&Math.sin(P.a[i]*52+P.z[i]*40)<.15)I*=.22;
        if(k<.1){const w=(1-k/.1)*.75;r+=(1-r)*w;g+=(1-g)*w;b+=(1-b)*w}else if(k>.72){const e=lisse(.72,1,k);g*=1-.45*e;b*=1-.7*e}}
      V[o++]=P.x[i]/A*2-1;V[o++]=P.y[i]*2-1;V[o++]=borne(s*hp,1.6,mx);V[o++]=r*I;V[o++]=g*I;V[o++]=b*I}return o}
  function points(g){const n=range();if(!n)return;gl.bindFramebuffer(gl.FRAMEBUFFER,G.A.f);gl.viewport(0,0,W,Hh);gl.useProgram(G.pt.p);gl.uniform1f(G.pt.g,g);gl.bindBuffer(gl.ARRAY_BUFFER,G.pts);gl.bufferData(gl.ARRAY_BUFFER,V.subarray(0,n),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(G.c);gl.vertexAttribPointer(G.c,3,gl.FLOAT,false,24,12);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,n/6);gl.disable(gl.BLEND);gl.disableVertexAttribArray(G.c)}
  function image(t,dt,u){dt=borne(dt,0,.25);if(perdu)return;
    /* l'appareil peine (plus de 30 millisecondes par image) : moins d'étincelles par bombe */
    const T=performance.now();if(tImg&&!fige){lent=mel(lent,T-tImg,.05);if(lent>30&&budget>.3)budget*=.995;else if(lent<19&&budget<qualite)budget*=1.002}tImg=T;
    /* le mouvement avance par pas d'un cinquantième de seconde au plus, quel que soit le rythme des images : les traînées restent continues */
    const n=Math.max(1,Math.min(10,Math.ceil(dt/.02))),h=dt/n;
    if(!gl){pas(dt);if(!c2)return;c2.globalCompositeOperation='source-over';c2.fillStyle='rgba(2,3,10,'+borne(dt*6,.05,1)+')';c2.fillRect(0,0,W,Hh);c2.globalCompositeOperation='lighter';
      for(let i=0;i<P.n;i++){const k=P.a[i]/P.l[i],I=255*(1-k*k)*u.clair,s=Math.max(1.5,P.s[i]*Hh*(P.k[i]&ECLAT?.5:1));c2.fillStyle='rgb('+(P.r[i]*I|0)+','+(P.g[i]*I|0)+','+(P.b[i]*I|0)+')';c2.fillRect(P.x[i]/A*W-s/2,(1-P.y[i])*Hh-s/2,s,s)}return}
    if(P.n)sale=Math.max(sale,200);
    if(sale>0){sale--;
      /* l'image d'avant, un peu plus sombre : les traînées */
      passe(G.fond,G.A,G.B,()=>{gl.uniform1f(G.fond.f,Math.pow(PERS,dt));gl.uniform1f(G.fond.e,dt*60/255*.6)});[G.A,G.B]=[G.B,G.A];
      /* une étincelle immobile s'additionne à elle-même d'image en image : on dose pour qu'elle atteigne le même éclat à 30 comme à 120 images par seconde */
      const g=ECLAT_K*(1-Math.pow(PERS,h));for(let i=0;i<n;i++){pas(h);points(g)}
      const un=()=>{gl.uniform1f(G.fond.f,1);gl.uniform1f(G.fond.e,0)};
      /* le halo (au quart de la taille) et la grande lueur qui éclaire la fumée (au seizième) */
      passe(G.fond,G.A,G.M,un);passe(G.fond,G.M,G.C,un);passe(G.flou,G.C,G.D,()=>gl.uniform2f(G.flou.d,1/G.C.w,0));passe(G.flou,G.D,G.C,()=>gl.uniform2f(G.flou.d,0,1/G.C.h));
      passe(G.fond,G.C,G.E,un);passe(G.flou,G.E,G.F,()=>gl.uniform2f(G.flou.d,1.4/G.E.w,0));passe(G.flou,G.F,G.E,()=>gl.uniform2f(G.flou.d,0,1.4/G.E.h))}
    else pas(dt);
    passe(G.ciel,null,null,()=>{const c=G.ciel;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,G.A.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,G.C.t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,G.E.t);gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(c.A,0);gl.uniform1i(c.C,1);gl.uniform1i(c.E,2);gl.uniform2f(c.r,W,Hh);gl.uniform1f(c.t,t%3600);gl.uniform1f(c.sol,SOL?1:0);gl.uniform1f(c.eau,EAU);gl.uniform1f(c.dore,u.dore);gl.uniform1f(c.bat,u.bat);gl.uniform1f(c.clair,u.clair);gl.uniform1f(c.gr,Math.random()*97)})}
  if(allume()){cv.addEventListener('webglcontextlost',e=>{e.preventDefault();perdu=true});cv.addEventListener('webglcontextrestored',()=>{perdu=false;if(allume())taille()})}
  else{const k=document.createElement('canvas');k.className=cv.className;cv.replaceWith(k);cv=k;c2=cv.getContext('2d')}
  taille();
  return{taille,image,suit,eclate,gerbe,get n(){return P.n},get gl(){return!!gl},get budget(){return budget},set budget(v){budget=v;fige=true},get A(){return A},get toile(){return cv},EAU,
    ferme(){try{gl&&gl.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}}}}

/* =====================================================================================================================================
   5. LES SONS : tout est fabriqué ici (Web Audio), aucun fichier. Un seul écran sonne, celui des enceintes.
   ===================================================================================================================================== */
let bruitT=null;const bruit=a=>{if(bruitT&&bruitT.sampleRate===a.sampleRate)return bruitT;const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return bruitT=b};
/* B : la table de mixage {a, sec, rev} ; r : la part envoyée dans la réverbération */
function note(B,type,f,t,d,v,{vers=0,att=.008,r=0,desac=0}={}){const a=B.a,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(vers)o.frequency.exponentialRampToValueAtTime(vers,t+d);if(desac)o.detune.value=desac;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(B.sec);if(r){const s=a.createGain();s.gain.value=r;g.connect(s);s.connect(B.rev)}o.start(t);o.stop(t+d+.05)}
function souffle(B,t,d,v,{type='bandpass',f=2000,vers=0,q=.8,att=.008,r=0}={}){const a=B.a,s=a.createBufferSource(),fi=a.createBiquadFilter(),g=a.createGain();s.buffer=bruit(a);s.loop=true;fi.type=type;fi.frequency.setValueAtTime(f,t);if(vers)fi.frequency.exponentialRampToValueAtTime(vers,t+d);fi.Q.value=q;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(fi);fi.connect(g);g.connect(B.sec);if(r){const x=a.createGain();x.gain.value=r;g.connect(x);x.connect(B.rev)}s.start(t,Math.random()*1.5);s.stop(t+d+.05)}
/* une cloche : des partiels qui ne sont pas des harmoniques, les aigus s'éteignent d'abord */
const cloche=(B,f,t,v,d=2.2,r=.5)=>{for(const[k,am,dd]of[[1,1,1],[2.76,.42,.55],[5.4,.2,.3],[8.93,.09,.16]])if(f*k<15000)note(B,'sine',f*k,t,d*dd,v*am,{att:.004,r})};
/* un accord tenu : des dents de scie à peine désaccordées derrière un filtre qui s'ouvre puis se referme */
function nappeAccord(B,F,t,d,v){const a=B.a,fi=a.createBiquadFilter(),g=a.createGain(),s=a.createGain();fi.type='lowpass';fi.Q.value=.6;fi.frequency.setValueAtTime(500,t);fi.frequency.exponentialRampToValueAtTime(3600,t+.35);fi.frequency.exponentialRampToValueAtTime(1100,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.06);g.gain.setValueAtTime(v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0005,t+d);
  for(const f of F)for(const dz of[-7,7]){const o=a.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dz;o.connect(fi);o.start(t);o.stop(t+d+.1)}fi.connect(g);g.connect(B.sec);s.gain.value=.55;g.connect(s);s.connect(B.rev)}
const GAMME=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,987.77]; // la note de chacune des dix dernières secondes : elle monte jusqu'à la sensible
const SONS={
  carillon(B,t){[[783.99,0],[1046.5,.22],[1318.5,.44]].forEach(([f,dt])=>cloche(B,f,t+dt,.12,1.8,.6))},
  /* le tic-tac de la dernière minute : un tic, un tac un peu plus grave */
  tic(B,t,pair,v=.2){souffle(B,t,.03,v,{f:pair?2600:3300,q:2.5,att:.001,r:.15});note(B,'sine',pair?1050:1320,t,.05,v*.5,{att:.001})},
  /* la tension de la dernière minute : un bourdon qui s'ouvre peu à peu, de t0 à t1 (dep : la part déjà passée si l'écran arrive en route) */
  bourdon(B,t0,t1){const a=B.a,now=a.currentTime,deb=Math.max(now+.02,t0),k0=borne((deb-t0)/(t1-t0),0,1),fi=a.createBiquadFilter(),g=a.createGain(),s=a.createGain();fi.type='lowpass';fi.Q.value=1.2;
    fi.frequency.setValueAtTime(90*Math.pow(1500/90,k0*k0),deb);fi.frequency.exponentialRampToValueAtTime(1500,t1);g.gain.setValueAtTime(.0001,deb);g.gain.linearRampToValueAtTime(.03+.2*k0,deb+.6);g.gain.linearRampToValueAtTime(.23,t1);g.gain.setTargetAtTime(0,t1,.05);
    for(const[f,dz]of[[55,0],[55,9],[82.41,-5],[110,4]]){const o=a.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dz;o.connect(fi);o.start(deb);o.stop(t1+.6)}fi.connect(g);g.connect(B.sec);s.gain.value=.4;g.connect(s);s.connect(B.rev);
    return{stop(){try{g.gain.cancelScheduledValues(a.currentTime);g.gain.setTargetAtTime(0,a.currentTime,.08)}catch(e){}}}},
  /* chacune des dix dernières secondes : un coup de grosse caisse et une cloche qui monte */
  coup(B,t,n){note(B,'sine',104,t,.6,.85,{vers:40,att:.004,r:.2});souffle(B,t,.22,.4,{type:'lowpass',f:220,att:.003});souffle(B,t,.03,.12,{type:'highpass',f:3000,att:.001});cloche(B,GAMME[borne(10-n,0,9)],t,.17,2,.6)},
  /* le roulement des trois dernières secondes, et le souffle qui monte vers le zéro */
  roulement(B,t,d=3){const N=Math.round(d*15);for(let i=0;i<N;i++){const k=i/N,x=t+d*k;note(B,'sine',78,x,.11,.1+.5*k*k,{vers:52,att:.003});souffle(B,x,.06,.04+.16*k*k,{type:'lowpass',f:320,att:.002})}
    souffle(B,t+d-2.2,2.2,.0001,{type:'highpass',f:900,vers:7000,att:2.15,r:.3});const a=B.a,s=a.createBufferSource(),fi=a.createBiquadFilter(),g=a.createGain();s.buffer=bruit(a);s.loop=true;fi.type='highpass';fi.frequency.setValueAtTime(700,t+d-2.2);fi.frequency.exponentialRampToValueAtTime(6500,t+d);
    g.gain.setValueAtTime(.0001,t+d-2.2);g.gain.exponentialRampToValueAtTime(.26,t+d-.02);g.gain.setTargetAtTime(0,t+d,.02);s.connect(fi);fi.connect(g);g.connect(B.sec);s.start(t+d-2.2);s.stop(t+d+.3)},
  /* zéro : le choc, la cymbale, quatre accords et une volée de cloches */
  zero(B,t,g){const ra=alea(g|0);note(B,'sine',72,t,2.8,1,{vers:26,att:.004,r:.25});souffle(B,t,1.9,.7,{type:'lowpass',f:2400,vers:160,att:.004,r:.35});souffle(B,t,3.8,.2,{type:'highpass',f:5200,att:.004,r:.4});
    const DO=[130.81,196,261.63,329.63,392,523.25],FA=[174.61,261.63,349.23,440,523.25],SOL=[196,293.66,392,493.88,587.33],DO2=[130.81,196,261.63,329.63,392,523.25,659.25,783.99];
    nappeAccord(B,DO,t,3,.05);nappeAccord(B,FA,t+2.5,2.1,.05);nappeAccord(B,SOL,t+4.2,2.1,.05);nappeAccord(B,DO2,t+5.9,6.5,.046);
    for(const dt of[2.5,4.2,5.9])note(B,'sine',dt===5.9?65.4:dt===4.2?98:87.3,t+dt,1.6,.55,{vers:40,att:.004,r:.2});souffle(B,t+5.9,4,.16,{type:'highpass',f:5200,att:.004,r:.4});
    const P=[523.25,659.25,783.99,880,1046.5,1174.7,1318.5,1568,2093];for(let x=.25,i=0;x<12.5;x+=.13+.045*i+.1*ra(),i++)cloche(B,P[ra()*P.length|0],t+x,.085*(1-x/16),1.7,.7)},
  /* une bombe qui éclate : un coup sourd, son écho, et pour les crépitantes une pluie de petits claquements */
  boum(B,t,taille=1,craque=0,v=1){const k=borne(taille,.5,2);note(B,'sine',95/Math.sqrt(k),t,.9+.3*k,.5*v*Math.min(1.4,k),{vers:30,att:.004,r:.35});souffle(B,t,.6+.25*k,.34*v*Math.min(1.4,k),{type:'lowpass',f:1100,vers:110,att:.004,r:.4});
    if(craque)for(let i=0,n=22+Math.round(16*k);i<n;i++)souffle(B,t+(craque>1?.9:.25)+Math.random()*1.1,.02+.02*Math.random(),(.05+.08*Math.random())*v,{type:'highpass',f:3500+Math.random()*4000,att:.001,r:.2})},
  /* le sifflement d'une fusée qui monte */
  sifflet(B,t,d=1){note(B,'sine',650,t,d,.03,{vers:2100,att:.05,r:.3});souffle(B,t,d,.02,{f:1800,vers:5000,q:3,att:.05,r:.2})}};
/* la table de mixage : un compresseur pour que rien ne sature, une réverbération fabriquée (un bruit qui s'éteint en trois secondes) */
function table(a){const sortie=a.createGain(),comp=a.createDynamicsCompressor(),sec=a.createGain(),rev=a.createConvolver(),rv=a.createGain(),n=Math.round(a.sampleRate*3),ir=a.createBuffer(2,n,a.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)*(i<a.sampleRate*.012?i/(a.sampleRate*.012):1)}
  rev.buffer=ir;rv.gain.value=.5;comp.threshold.value=-18;comp.knee.value=8;comp.ratio.value=12;comp.attack.value=.003;comp.release.value=.2;sortie.gain.value=.95;sec.connect(comp);rev.connect(rv);rv.connect(comp);comp.connect(sortie);sortie.connect(a.destination);
  return{a,sec,rev,sortie,ferme(vite){try{sortie.gain.setTargetAtTime(0,a.currentTime,vite?.08:.6);setTimeout(()=>{try{sortie.disconnect()}catch(e){}},vite?600:4000)}catch(e){}}}}

/* =====================================================================================================================================
   6. LE STYLE
   ===================================================================================================================================== */
const DORE='linear-gradient(176deg,#fff8dc 6%,#ffe08a 30%,#d59a2e 55%,#ffeaa8 72%,#b47a1e 96%)';
function style(){if(document.getElementById('minuit-s'))return;const s=document.createElement('style');s.id='minuit-s';s.textContent=`@font-face{font-family:"Minuit Bricolage";font-weight:200 800;font-stretch:75% 100%;font-display:swap;src:url(${RACINE}jukebox/polices/bricolage.woff2) format("woff2")}
#minuit,#minuit-p{--u:10px;--or:#ffd77a;font-family:"Minuit Bricolage",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-stretch:84%;font-weight:700;line-height:1.15;color:#fff;text-align:center;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#minuit *,#minuit-p *{box-sizing:border-box;margin:0;padding:0;font:inherit;font-style:normal;letter-spacing:normal;text-transform:none;text-shadow:none;color:inherit;border:0;background:none}
#minuit{position:fixed;inset:0;z-index:2147481000;overflow:hidden;background:#02030a;opacity:0;transition:opacity 1s ease;pointer-events:none;font-size:calc(var(--u)*2.4)}
#minuit.mi-la{opacity:1}
#minuit .mi-ciel{position:absolute;inset:0;width:100%;height:100%;display:block}
#minuit .mi-scene{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(var(--u)*3.2) calc(var(--u)*3) calc(var(--u)*3)}
#minuit .mi-haut,#minuit .mi-bas{flex:none;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.9);max-width:100%;min-height:calc(var(--u)*8);transition:opacity .6s}
#minuit .mi-bas{display:none;transform:rotate(180deg)}
#minuit.mi-sol .mi-bas{display:flex}
#minuit .mi-et{display:flex;align-items:center;gap:calc(var(--u)*1.6);font-weight:800;font-size:calc(var(--u)*2.2);letter-spacing:.34em;text-indent:.34em;text-transform:uppercase;color:var(--or);white-space:nowrap}
#minuit .mi-et::before,#minuit .mi-et::after{content:"";width:calc(var(--u)*7);height:calc(var(--u)*.14);background:linear-gradient(90deg,#ffd77a00,#ffd77a);border-radius:9px}
#minuit .mi-et::after{transform:scaleX(-1)}
#minuit .mi-et:empty{display:none}
#minuit .mi-gros{font-weight:800;font-size:calc(var(--u)*7.4);line-height:1;font-stretch:76%;background:${DORE};-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 calc(var(--u)*.2) calc(var(--u)*1.2) #000b);text-wrap:balance}
#minuit .mi-ligne{font-weight:600;font-size:calc(var(--u)*3.1);color:#eef0ff;text-shadow:0 calc(var(--u)*.15) calc(var(--u)*1) #000;text-wrap:balance;min-height:1.2em}
#minuit .mi-gros:empty,#minuit .mi-ligne:empty{display:none}
#minuit .mi-milieu{position:relative;flex:1;min-height:0;width:100%;display:grid;place-items:center}
#minuit .mi-milieu>*{grid-area:1/1}
/* l'anneau qui se vide, et le temps qui reste en son centre */
#minuit .mi-rond{position:relative;height:min(100%,calc(var(--u)*33));aspect-ratio:1;transition:opacity .5s,transform .6s cubic-bezier(.3,0,.2,1)}
@keyframes mi-vient{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}
#minuit .mi-rond{animation:mi-vient .9s ease-out}
#minuit .mi-rond svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}
#minuit .mi-rond circle{fill:none}
#minuit .mi-rond .mi-f{stroke:#ffffff24;stroke-width:1.2;fill:#02030a8c}
#minuit .mi-rond .mi-v{stroke:var(--or);stroke-width:2.6;stroke-linecap:round;filter:drop-shadow(0 0 2.5px #ffb347)}
#minuit .mi-rond div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*.4)}
#minuit .mi-rond b{font-weight:800;font-size:calc(var(--u)*12.5);line-height:.95;font-stretch:76%;font-variant-numeric:tabular-nums;background:${DORE};-webkit-background-clip:text;background-clip:text;color:transparent}
#minuit .mi-rond i{font-weight:700;font-size:calc(var(--u)*1.7);letter-spacing:.26em;text-indent:.26em;text-transform:uppercase;color:#cfd6ff}
/* les dix dernières secondes */
#minuit .mi-dix{font-weight:800;font-size:calc(var(--u)*44);line-height:.82;font-stretch:75%;font-variant-numeric:tabular-nums;background:${DORE};-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 calc(var(--u)*2.4) #ffae3c99) drop-shadow(0 calc(var(--u)*.5) calc(var(--u)*1.4) #000c);will-change:transform,opacity}
#minuit.mi-sol .mi-dix{font-size:calc(var(--u)*34)}
/* le vœu */
#minuit .mi-voeu{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);max-width:100%;transition:opacity 1.2s ease,transform 1.6s cubic-bezier(.5,0,.2,1)}
#minuit .mi-mot{display:block;font-weight:800;font-size:calc(var(--u)*var(--tm,11));line-height:.95;font-stretch:76%;letter-spacing:.02em;text-transform:uppercase;color:#fff;text-shadow:0 0 calc(var(--u)*2.2) #ffbf5bcc,0 calc(var(--u)*.4) calc(var(--u)*1.4) #000c;white-space:nowrap}
#minuit .mi-mot span{text-transform:inherit;letter-spacing:inherit;display:inline-block;opacity:0;transform:translateY(.5em) scale(.8);animation:mi-monte .8s cubic-bezier(.2,.9,.25,1.15) forwards}
#minuit .mi-an{display:block;font-weight:800;font-size:calc(var(--u)*30);line-height:.82;font-stretch:75%;font-variant-numeric:tabular-nums;background:linear-gradient(100deg,#b47a1e 0%,#ffe08a 22%,#fff8dc 34%,#ffd77a 46%,#b47a1e 64%,#ffe08a 82%,#fff8dc 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 calc(var(--u)*2.6) #ffae3caa) drop-shadow(0 calc(var(--u)*.5) calc(var(--u)*1.6) #000c);opacity:0;animation:mi-an 1.3s .5s cubic-bezier(.2,.9,.25,1.1) forwards,mi-reflet 7s 1.6s ease-in-out infinite alternate}
#minuit .mi-an:empty{display:none}
#minuit .mi-seul .mi-mot{text-shadow:none;filter:drop-shadow(0 0 calc(var(--u)*2.4) #ffae3caa) drop-shadow(0 calc(var(--u)*.5) calc(var(--u)*1.6) #000c)}
#minuit .mi-seul .mi-mot span{background:${DORE};-webkit-background-clip:text;background-clip:text;color:transparent;padding:.06em 0}
@keyframes mi-monte{to{opacity:1;transform:none}}
@keyframes mi-an{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes mi-reflet{to{background-position:100% 0}}
#minuit[data-ph=fete].mi-apres .mi-voeu{opacity:0;transform:translateY(calc(var(--u)*-9)) scale(.7)}
#minuit:not([data-ph=approche]):not([data-ph=minute]) .mi-rond,#minuit:not([data-ph=dix]) .mi-dix,#minuit:not([data-ph=fete]) .mi-voeu{display:none}
#minuit.mi-sol .mi-voeu{display:none}
/* le prénom de l'invité sous sa bombe */
#minuit .mi-noms{position:absolute;inset:0;pointer-events:none}
#minuit .mi-noms b{position:absolute;transform:translate(-50%,-50%);padding:.2em .8em;border-radius:99px;background:#02030a99;font-weight:800;font-size:calc(var(--u)*2.3);letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;animation:mi-nom 3.2s ease forwards}
@keyframes mi-nom{0%{opacity:0;transform:translate(-50%,-30%) scale(.7)}12%{opacity:1;transform:translate(-50%,-50%)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-90%)}}
#minuit .mi-essai{position:absolute;left:calc(var(--u)*2);bottom:calc(var(--u)*1.6);padding:.35em 1em;border-radius:99px;background:#ffffff1f;font-weight:700;font-size:calc(var(--u)*1.6);letter-spacing:.12em;text-transform:uppercase;color:#dfe4ff}
#minuit .mi-ferme,#minuit .mi-tir{display:none}
#minuit.mi-tel .mi-essai{bottom:auto;left:calc(var(--u)*1.4);top:calc(max(calc(var(--u)*1.4),env(safe-area-inset-top)) + 8px)}
/* la pastille de l'approche : dans un coin, par-dessus ce que l'écran montre */
#minuit-p{position:fixed;z-index:18;right:calc(var(--u)*2);top:calc(var(--u)*2);display:flex;align-items:center;gap:calc(var(--u)*1.2);padding:calc(var(--u)*.9) calc(var(--u)*2) calc(var(--u)*.9) calc(var(--u)*1);border-radius:999px;background:#060818ee;box-shadow:0 0 0 calc(var(--u)*.16) #ffd77a,0 calc(var(--u)*.8) calc(var(--u)*2.6) #000a;
  pointer-events:none;opacity:0;transform:translateY(calc(var(--u)*-2));transition:opacity .6s,transform .6s cubic-bezier(.2,1.2,.4,1),right .7s cubic-bezier(.4,0,.2,1),top .7s,font-size .7s;font-size:calc(var(--u)*2.1);white-space:nowrap}
#minuit-p.mi-la{opacity:1;transform:none}
#minuit-p svg{width:2em;height:2em;flex:none;transform:rotate(-90deg)}
#minuit-p circle{fill:none;stroke-width:3.2}
#minuit-p .mi-f{stroke:#ffffff2e}
#minuit-p .mi-v{stroke:var(--or);stroke-linecap:round}
#minuit-p div{display:flex;flex-direction:column;align-items:flex-start;gap:.1em}
#minuit-p span{font-weight:800;font-size:.62em;letter-spacing:.2em;text-transform:uppercase;color:var(--or)}
#minuit-p b{font-weight:800;font-size:1.25em;line-height:1;font-variant-numeric:tabular-nums}
#minuit-p em{display:none;font-weight:600;font-size:.8em;color:#e6e9ff}
/* trois fois pendant l'approche, elle vient au milieu dire où on en est */
#minuit-p.mi-grand{right:50%;transform:translateX(50%);top:calc(var(--u)*4);font-size:calc(var(--u)*3.6)}
#minuit-p.mi-grand em{display:block;margin-top:.15em}
#minuit-p.mi-p2{right:auto;top:auto;left:calc(var(--u)*2);bottom:calc(var(--u)*2);transform:rotate(180deg) translateY(calc(var(--u)*-2))}
#minuit-p.mi-p2.mi-la{transform:rotate(180deg)}
#minuit-p.mi-p2.mi-grand{left:50%;transform:translateX(-50%) rotate(180deg);bottom:calc(var(--u)*4)}
/* sur un téléphone */
#minuit.mi-tel{pointer-events:auto;touch-action:none}
#minuit.mi-tel .mi-scene{padding:calc(max(calc(var(--u)*1.4),env(safe-area-inset-top)) + 56px) calc(var(--u)*2) max(calc(var(--u)*2.4),env(safe-area-inset-bottom))}
#minuit.mi-tel .mi-et::before,#minuit.mi-tel .mi-et::after{display:none}
#minuit.mi-tel .mi-rond{height:min(100%,calc(var(--u)*30))}
#minuit.mi-tel .mi-dix{font-size:calc(var(--u)*30)}
#minuit.mi-tel .mi-an{font-size:calc(var(--u)*17)}
#minuit.mi-tel .mi-gros{font-size:calc(var(--u)*5.4)}
#minuit.mi-tel .mi-ferme{display:grid;place-items:center;position:absolute;right:calc(var(--u)*1.4);top:max(calc(var(--u)*1.4),env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;background:#ffffff1c;font-size:24px;line-height:1;color:#fff;cursor:pointer;touch-action:manipulation}
#minuit.mi-tel .mi-ferme:focus-visible,#minuit.mi-tel .mi-tir button:focus-visible{outline:3px solid #fff;outline-offset:3px}
#minuit.mi-tel .mi-tir{flex:none;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.2);opacity:0;transform:translateY(calc(var(--u)*4));transition:opacity .8s,transform .8s cubic-bezier(.2,1.1,.4,1);pointer-events:none}
#minuit.mi-tel.mi-arme .mi-tir{opacity:1;transform:none;pointer-events:auto}
#minuit.mi-tel .mi-tir button{width:calc(var(--u)*12);height:calc(var(--u)*12);border-radius:50%;background:radial-gradient(circle at 35% 28%,#fff3c4,#ffc54a 45%,#b8771a);box-shadow:0 calc(var(--u)*.6) 0 #7a4d10,0 calc(var(--u)*1.4) calc(var(--u)*3) #000a,inset 0 calc(var(--u)*-.6) calc(var(--u)*1.2) #0003;cursor:pointer;touch-action:none;transition:transform .08s,filter .3s;display:grid;place-items:center}
#minuit.mi-tel .mi-tir button svg{width:52%;height:52%;fill:#3a2408}
#minuit.mi-tel .mi-tir button:active{transform:translateY(calc(var(--u)*.4))}
#minuit.mi-tel .mi-tir button:disabled{filter:saturate(.3) brightness(.7)}
#minuit.mi-tel .mi-tir p{font-weight:700;font-size:calc(var(--u)*2.1);color:#eef0ff;text-shadow:0 1px 8px #000}
#minuit .mi-vol{position:absolute;width:calc(var(--u)*1.4);height:calc(var(--u)*1.4);margin:calc(var(--u)*-.7);border-radius:50%;background:#fff3c4;box-shadow:0 0 calc(var(--u)*1.6) calc(var(--u)*.5) #ffb84d,0 calc(var(--u)*2.4) calc(var(--u)*1.6) calc(var(--u)*-.2) #ff8a2a88;pointer-events:none}
#minuit-p.mi-ptel{right:50%;transform:translate(50%,calc(var(--u)*-2));top:max(10px,env(safe-area-inset-top));z-index:9998;font-size:15px;--u:8px}
#minuit-p.mi-ptel.mi-la{transform:translateX(50%)}
#minuit-p.mi-ptel.mi-touche{pointer-events:auto;cursor:pointer}
@media (prefers-reduced-motion:reduce){#minuit .mi-mot span,#minuit .mi-an{animation-duration:.01s;animation-delay:0s}}`;document.head.append(s)}

/* =====================================================================================================================================
   7. LE DÉROULÉ
   ===================================================================================================================================== */
let R=null;const fermes=new Set(),ouverts=new Set(),ANNEAU=276.46;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lent=()=>{const n=navigator;return/Android|iPhone|iPad|Mobile/i.test(n.userAgent||'')||(n.hardwareConcurrency||8)<=4||(n.deviceMemory||8)<=4};
const rondSvg='<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="mi-f" cx="50" cy="50" r="44"/><circle class="mi-v" cx="50" cy="50" r="44" stroke-dasharray="276.46"/></svg>';
function unite(){if(!R)return;const W=innerWidth,Hh=innerHeight,u=(R.mode==='tel'?Math.min(W,Hh*.62)/40:Math.min(W,Hh*1.85)/100).toFixed(2)+'px';if(R.el)R.el.style.setProperty('--u',u);for(const p of R.pa)if(R.mode!=='tel')p.style.setProperty('--u',u);if(R.sc)R.sc.taille()}
addEventListener('resize',unite);

/* ---------- la pastille de l'approche ---------- */
function pastille(montre){if(!R)return;if(!montre){for(const p of R.pa){p.classList.remove('mi-la');setTimeout(()=>p.remove(),700)}R.pa=[];return}
  if(R.pa.length)return;style();const fais=c=>{const p=el('div',c);p.id='minuit-p';p.innerHTML=rondSvg+'<div><span></span><b></b><em></em></div>';p.setAttribute('role','status');document.body.append(p);p.offsetWidth;p.classList.add('mi-la');return p};
  R.pa=[fais(R.mode==='tel'?'mi-ptel':'')];if(R.mode==='sol')R.pa.push(fais('mi-p2'));
  if(R.mode==='tel')R.pa[0].onclick=()=>{if(R&&R.ferme){R.ferme=false;fermes.delete(R.P.n);ouverts.add(R.P.n)}};unite()}
function peintPastille(r){const T=R.T,ph=R.ph,grand=R.grand>Date.now(),k=ph==='approche'?borne(r/R.P.av,0,1):borne(r/60,0,1);
  for(const p of R.pa){p.querySelector('.mi-v').style.strokeDashoffset=(ANNEAU*(1-k)).toFixed(1);p.querySelector('span').textContent=r>0?T.pastille:T.zero||T.mot;p.querySelector('b').textContent=r>0?mmss(r):T.an?T.mot+' '+T.an:T.mot;p.querySelector('em').textContent=R.astuce||'';
    p.classList.toggle('mi-grand',grand&&R.mode!=='tel');p.classList.toggle('mi-touche',R.mode==='tel'&&R.ferme&&ph!=='approche')}}

/* ---------- le ciel en grand ---------- */
function ouvre(){if(!R||R.el)return;style();const e=el('div','mi-'+R.mode);e.id='minuit';e.dataset.ph='';
  const bloc=c=>'<div class="'+c+'"><span class="mi-et"></span><div class="mi-gros"></div><p class="mi-ligne"></p></div>';
  e.innerHTML='<canvas class="mi-ciel"></canvas><div class="mi-scene">'+bloc('mi-haut')+'<div class="mi-milieu"><div class="mi-rond">'+rondSvg+'<div><b></b><i></i></div></div><div class="mi-dix"></div><div class="mi-voeu"><span class="mi-mot"></span><span class="mi-an"></span></div></div>'+
    (R.mode==='tel'?'<div class="mi-tir"><button type="button" aria-label="Tirer une fusée"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500c3.200 2.600 4.700 6 4.700 9.800 0 1.500-.3 3-.8 4.300l2.600 2.800v3.100l-4.300-2.400h-4.400l-4.300 2.400v-3.100l2.600-2.800c-.5-1.300-.8-2.800-.8-4.300 0-3.800 1.500-7.200 4.700-9.800zm0 6.300a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg></button><p></p></div>':bloc('mi-bas'))+'</div><div class="mi-noms"></div>'+(R.P.es?'<small class="mi-essai">Répétition générale</small>':'')+'<button type="button" class="mi-ferme" aria-label="Fermer">×</button>';
  document.body.append(e);R.el=e;R.dom={haut:[...e.querySelectorAll('.mi-haut,.mi-bas')],v:e.querySelector('.mi-rond .mi-v'),rb:e.querySelector('.mi-rond b'),ri:e.querySelector('.mi-rond i'),dix:e.querySelector('.mi-dix'),mot:e.querySelector('.mi-mot'),an:e.querySelector('.mi-an'),noms:e.querySelector('.mi-noms')};
  R.vu={};unite();R.sc=moteur(e.querySelector('.mi-ciel'),R.mode,lent()?.5:1);
  e.querySelector('.mi-ferme').onclick=()=>{R.ferme=true;fermes.add(R.P.n)};if(R.mode==='tel')tirs(e)}
function ferme(vite){if(!R||!R.el)return;const e=R.el,sc=R.sc;R.el=null;R.sc=null;R.dom=null;cancelAnimationFrame(R.raf);R.raf=0;e.classList.remove('mi-la');e.style.pointerEvents='none';setTimeout(()=>{if(sc)sc.ferme();e.remove()},vite?450:1500);if(vite)e.style.transitionDuration='.4s'}
function texte(et,gros,ligne){if(!R.dom)return;const s=et+'|'+gros+'|'+ligne;if(s===R.vu.t)return;const neuf=R.vu.t===undefined||(et+'|'+gros)!==R.vu.t.split('|').slice(0,2).join('|');R.vu.t=s;
  for(const z of R.dom.haut){z.children[0].textContent=et||'';z.children[1].textContent=gros||'';const l=z.children[2];if(l.textContent!==(ligne||'')){l.textContent=ligne||'';try{l.animate([{opacity:0,transform:'translateY(.4em)'},{opacity:1,transform:'none'}],{duration:500,easing:'ease-out'})}catch(e){}}
    if(neuf)try{z.animate([{opacity:.2},{opacity:1}],{duration:600,easing:'ease-out'})}catch(e){}}}
/* le prénom de l'invité apparaît là où sa bombe éclate */
function nom(sh,u,y){if(!R||!R.dom||!propre(sh.nom,12)||R.dom.noms.children.length>7)return;const b=el('b','',propre(sh.nom,12));b.style.left=(u*100).toFixed(1)+'%';b.style.top=((1-y)*100+7).toFixed(1)+'%';const c=sh.rvb||[1,.9,.6];b.style.color='rgb('+c.map(v=>Math.round(140+115*v)).join(',')+')';R.dom.noms.append(b);setTimeout(()=>b.remove(),3300)}

/* où en est-on ? L'heure seule décide. Cinq fois par seconde : la phase, ce qui doit se voir, les sons à venir, l'heure à redemander. */
function tic(){if(!R)return;const P=R.P,now=heure(),r=(P.t0-now)/1000,ph=phaseDe(P,r),T=Date.now();
  if(ph==='fini')return arrete(false);
  /* l'heure : redemandée au site de loin en loin, puis de près à l'approche, une dernière fois à une minute et demie */
  if(!H.cours&&r>20){const age=T-(R.tSync||0),pas=r>1800?900e3:r>P.av+60?300e3:120e3;if(age>pas||(r<100&&r>75&&age>25e3)){R.tSync=T;synchro()}}
  if(ph!==R.ph){const avant=R.ph;R.ph=ph;if(ph==='approche'||(avant===''&&ph!=='veille'))R.grand=T+(ph==='approche'?8500:0);if(R.opt.surPhase)try{R.opt.surPhase(ph,avant,r)}catch(e){console.warn(e)}}
  if(ph==='veille'){if(R.el)ferme(true);pastille(false);return}
  /* un téléphone n'affiche que ce que l'écran meneur annonce encore */
  const muet=R.mode==='tel'&&T-R.vuChef>20e3,plein=!muet&&!R.ferme&&(ph!=='approche'||(R.opt.plein&&R.opt.plein())),pas=!muet&&!plein&&(ph==='approche'||R.mode==='tel');
  if(ph==='approche'){const s=Math.ceil(r);if((s===300||s===120)&&R.dit!==s){R.dit=s;R.grand=T+8500;if(R.opt.surSeconde)try{R.opt.surSeconde(-s)}catch(e){}}
    const L=R.T.astuces;R.astuce=R.grand>T?dans(r)==='dans une minute'?L[0]:L[Math.floor((P.av-r)/60)%L.length]:''}
  /* le ciel se prépare un quart de minute avant la bascule : au moment voulu il n'y a plus qu'à le montrer */
  if(plein||(!muet&&!R.ferme&&r<75&&r>0)){if(!R.el)ouvre();if(plein&&!R.el.classList.contains('mi-la')){R.el.offsetWidth;R.el.classList.add('mi-la')}else if(!plein)R.el.classList.remove('mi-la');if(!R.raf)R.raf=requestAnimationFrame(image)}
  else if(R.el)ferme(R.ferme);
  pastille(pas);if(R.pa.length)peintPastille(r);
  sonne(r)}
/* chaque image : le ciel, l'anneau, les chiffres */
function image(){if(!R||!R.el){if(R)R.raf=0;return}R.raf=requestAnimationFrame(image);const P=R.P,r=(P.t0-heure())/1000,s=-r,ph=phaseDe(P,r),D=R.dom,e=R.el,T=R.T,t=performance.now()/1000,dt=R.tImg?t-R.tImg:0;R.tImg=t;
  if(ph==='fini'||ph==='veille')return;if(e.dataset.ph!==ph){e.dataset.ph=ph;e.classList.remove('mi-apres','mi-arme');R.vu={}}
  /* le ciel se dore pendant la dernière minute, bat doucement à chaque seconde, et s'éteint après le zéro */
  const fr=r-Math.floor(r),bat=ph==='dix'?Math.pow(.5+.5*Math.cos(TAU*fr),3):ph==='minute'?.35*Math.pow(.5+.5*Math.cos(TAU*fr),4):0,
    dore=ph==='approche'?.16:ph==='minute'?mel(.22,.6,1-(r-10)/50):ph==='dix'?mel(.6,1,1-r/10):Math.max(0,1-s/5)*.9;
  R.sc.suit(R.S,s,nom);R.sc.image(t,dt,{dore,bat,clair:1});
  if(ph==='approche'){texte(T.approche,'',R.astuce||T.astuces[Math.floor((P.av-r)/14)%T.astuces.length]);anneau(r/P.av,mmss(r),T.avant)}
  else if(ph==='minute'){texte('Dernière minute','',r>35?'Tous ensemble, un verre à la main':'On se prépare à compter');anneau((r-10)/50,String(Math.ceil(r)),'secondes')}
  else if(ph==='dix'){texte('Tous ensemble !','','');const n=String(Math.max(1,Math.ceil(r)));if(n!==R.vu.n){R.vu.n=n;D.dix.textContent=n;try{D.dix.animate([{transform:'scale(1.24)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.9,.3,1)'})}catch(x){}
      if(R.mode==='tel')vibre(n==='1'?[90,60,90]:70);if(R.opt.surSeconde)try{R.opt.surSeconde(+n)}catch(x){}}}
  else{const apres=s>14||R.mode==='sol',v=T.voeux[Math.floor(Math.max(0,s-3)/7.5)%T.voeux.length],titre=T.an?T.mot+' '+T.an+' !':T.mot;
    if(!R.vu.voeu){R.vu.voeu=1;D.mot.replaceChildren(...[...T.mot].map((c,i)=>{const x=el('span','',c===' '?'\u00a0':c);x.style.animationDelay=(i*.045).toFixed(2)+'s';return x}));D.an.textContent=T.an;D.mot.parentNode.classList.toggle('mi-seul',!T.an);D.mot.style.setProperty('--tm',String(borne((R.mode==='tel'?64:150)/Math.max(4,T.mot.length),3,T.an?11:R.mode==='tel'?12:19).toFixed(1)));if(R.mode==='tel')vibre([500,120,200,120,200])}
    e.classList.toggle('mi-apres',apres);texte(T.zero,apres?titre:'',s>3?v:'');
    if(R.mode==='tel')e.classList.toggle('mi-arme',s>6)}}
function anneau(k,n,sous){const D=R.dom;D.v.style.strokeDashoffset=(ANNEAU*(1-borne(k,0,1))).toFixed(1);if(n!==R.vu.rb){R.vu.rb=n;D.rb.textContent=n}if(sous!==R.vu.ri){R.vu.ri=sous;D.ri.textContent=sous}}
const vibre=m=>{try{navigator.vibrate&&navigator.vibrate(m)}catch(e){}};

/* ---------- les sons : préparés une seconde et demie à l'avance, à l'heure exacte (l'horloge du son ne dérive pas) ---------- */
function sonne(r){const ac=R.opt.ac?R.opt.ac():null;if(!ac||ac.state!=='running'){if(R.B){R.B.ferme(true);R.B=null;R.bourdon=null}return}
  if(!R.B||R.B.a!==ac){try{R.B=table(ac)}catch(e){return}R.faits=new Set();R.bourdon=null}
  const B=R.B,P=R.P,s=-r,at=x=>ac.currentTime+Math.max(.03,x-s),une=(k,x,f,tard=.25,loin=1.5)=>{if(R.faits.has(k)||x-s>loin)return;if(x-s<-tard){R.faits.add(k);return}R.faits.add(k);try{f(at(x))}catch(e){console.warn(e)}};
  if(s<-60){for(const x of[-P.av,-300,-120])if(x>=-P.av)une('c'+x,x,t=>SONS.carillon(B,t),1.2);return}
  if(s<0){if(!R.bourdon&&s<-1.5)R.bourdon=SONS.bourdon(B,ac.currentTime+(-60-s),ac.currentTime-s);
    for(let n=Math.min(60,Math.ceil(-s)+1);n>=Math.max(11,Math.floor(-s)-1);n--)une('t'+n,-n,t=>SONS.tic(B,t,n%2,.12+.1*(1-(n-10)/50)));
    for(let n=10;n>=1;n--)une('k'+n,-n,t=>SONS.coup(B,t,n),.5,3);une('rl',-3,t=>SONS.roulement(B,t,3),2)}
  une('z',0,t=>SONS.zero(B,t,graine(String(P.n))),1.5);
  /* les bombes : le bruit arrive un peu après la lumière. Après le bouquet, la musique a repris : elles se font discrètes. */
  if(s>-2)for(const sh of R.S){if(sh.b||sh.ty==='gerbe'||sh.tb-s>1.4)continue;sh.b=1;if(sh.tb-s<-.3)continue;const calme=s>R.calme&&!sh.nom,v=calme?.4:sh.nom?.7:1;if(calme&&sh.s<1.1)continue;
      try{SONS.boum(B,at(sh.tb+sh.d),sh.s,sh.ty==='crepitant'?1:sh.ty==='kamuro'?2:0,v);if(sh.nom||(sh.g%5===0&&sh.tb>1&&!calme))SONS.sifflet(B,at(sh.tb-sh.m),sh.m*.9)}catch(e){}}}

/* ---------- un plan commence, change, s'arrête ---------- */
const memes=(a,b)=>a.n===b.n&&a.t0===b.t0&&a.av===b.av&&a.fin===b.fin&&a.mot===b.mot&&a.sous===b.sous&&a.es===b.es&&a.tv===b.tv;
function plan(o,opt){if(!o){arrete(true);return null}
  const P={n:propre(o.n,24),t0:Math.round(+o.t0),av:borne(Math.round(+o.av)||480,60,1800),fin:borne(Math.round(+o.fin)||300,20,1200),mot:propre(o.mot,34),sous:propre(o.sous,44),es:o.es?1:0,tv:Math.round(+o.tv)||0};
  if(!P.n||!(P.t0>0)||!document.body)return null;
  if(R&&memes(R.P,P)){if(opt)R.opt=opt;R.vuChef=Date.now();return cours()}
  if(heure()>P.t0+P.fin*1000)return null;arrete(true,true);
  R={P,opt:opt||{},mode:(opt&&opt.mode)||'mur',T:textes(P),S:programme(P),ph:'',el:null,sc:null,dom:null,pa:[],vu:{},raf:0,tImg:0,grand:0,dit:0,astuce:'',ferme:fermes.has(P.n)||!!(opt&&opt.discret&&!ouverts.has(P.n)),vuChef:Date.now(),B:null,faits:new Set(),bourdon:null,calme:P.fin>=100?78:1e9,tSync:0,h:0};
  if(!H.t&&!H.cours){R.tSync=Date.now();synchro()}R.h=setInterval(tic,200);tic();return cours()}
function arrete(vite,muet){if(!R)return;const r=R;clearInterval(r.h);ferme(vite);pastille(false);if(r.bourdon)r.bourdon.stop();if(r.B)r.B.ferme(vite);R=null;if(!muet&&r.opt.surFin)try{r.opt.surFin(r.P,!!vite)}catch(e){console.warn(e)}}
function cours(){if(!R)return null;const r=(R.P.t0-heure())/1000;return{n:R.P.n,ph:R.ph,r,es:R.P.es,mode:R.mode,plein:!!(R.el&&R.el.classList.contains('mi-la'))}}
/* la fusée d'un invité : elle part de l'endroit visé et éclate à la même heure sur tous les écrans */
function fusee(o){if(!R||R.ph!=='fete'||!o)return false;const s=(heure()-R.P.t0)/1000,m=1.15,g=graine(String(o.id)+'/'+(o.k|0)),ra=alea(g);
  /* elle éclate 1,6 s après le tir, à l'heure du téléphone qui l'a tirée : la même pour tous les écrans (sauf si cette heure-là est invraisemblable) */
  let tl=((+o.t||0)-R.P.t0)/1000+.45;if(!(Math.abs(tl-s)<3))tl=s+.1;
  if(R.S.filter(x=>x.nom&&x.tb>s-1).length>=10)return false;
  R.S.push({tb:tl+m,u:borne(+o.u||.5,.06,.94),ap:.58+.3*ra(),ty:['pivoine','chrys','kamuro','anneau','crepitant','palmier'][ra()*6|0],c:0,rvb:TEINTES[((o.c|0)%12+12)%12],c2:ra()<.5?BLANC:-1,s:1.05+.3*ra(),m,g,v:.2+.6*ra(),d:.1,nom:propre(o.n,12)||' '});return true}

/* =====================================================================================================================================
   8. SUR UN TÉLÉPHONE
   ===================================================================================================================================== */
/* le bouton de tir : un appui, ou un geste vers le haut depuis le bouton (la fusée part alors là où le doigt l'envoie) */
function tirs(e){const z=e.querySelector('.mi-tir'),b=z.querySelector('button'),p=z.querySelector('p');let dep=null,pret=0,nb=0;p.textContent='Tire ta fusée : elle éclate sur les écrans';
  const tire=(x,y)=>{if(!R||R.ph!=='fete'||Date.now()<pret)return;pret=Date.now()+1300;b.disabled=true;setTimeout(()=>{b.disabled=false},1300);vibre(45);nb++;p.textContent=nb>1?nb+' fusées tirées':'Elle est partie !';
    const u=borne(x/innerWidth,.06,.94),v=el('i','mi-vol');v.style.left=x+'px';v.style.top=y+'px';e.append(v);try{v.animate([{transform:'none',opacity:1},{transform:'translateY('+(-y-60)+'px)',opacity:1}],{duration:420,easing:'cubic-bezier(.4,0,.9,.6)'}).onfinish=()=>v.remove()}catch(x){v.remove()}
    const o={id:moi().id,n:moi().n,c:moi().c,k:Date.now()%1e7,u,t:heure()};if(R.opt.tire)try{R.opt.tire(o)}catch(x){}};
  b.addEventListener('pointerdown',ev=>{dep={x:ev.clientX,y:ev.clientY};try{b.setPointerCapture(ev.pointerId)}catch(x){}});
  b.addEventListener('pointerup',ev=>{if(!dep)return;const dy=ev.clientY-dep.y,r=b.getBoundingClientRect();dep=null;if(dy<-30)tire(ev.clientX,ev.clientY);else tire(r.left+r.width/2,r.top)});
  b.addEventListener('pointercancel',()=>{dep=null});b.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){const r=b.getBoundingClientRect();tire(r.left+r.width/2,r.top)}})}
const moi=()=>{let i='',n='',c=0;try{i=localStorage.getItem('cn_id')||'';if(!i){i=Math.random().toString(36).slice(2,10).padEnd(8,'0');localStorage.setItem('cn_id',i)}n=localStorage.getItem('cn_nom')||'';c=+localStorage.getItem('cn_coul')||0}catch(e){}return{id:i,n:n.slice(0,12),c}};
/* ce que l'écran meneur annonce toutes les trois secondes : le plan et son heure ; {n,x:1} : c'est arrêté */
function recoit(o){if(!o||typeof o!=='object'||typeof o.n!=='string'||o.n.length>24)return;
  if(o.x){if(R&&R.P.n===o.n)arrete(true);return}
  pair(o.h,o.hq);if(!(+o.t0>0)||Math.abs(+o.t0-heure())>3*3600e3)return;
  const c=plan(o,{mode:'tel',plein:()=>false,
    /* sa fusée part tout de suite sur son propre téléphone, et sur les écrans par le relais */
    tire(f){fusee(f);const S=window.SALON,A=window.APPLIS;if(!S||!S.dit||!A)return;A.coffre('minuit').then(C=>C&&C.ecrit(f)).then(x=>{if(x)S.dit('f/'+f.id,JSON.stringify({x}))}).catch(()=>{})}});
  if(c&&R)R.vuChef=Date.now()}

window.MINUIT={heure,synchro,plan,fusee,recoit,textes,phaseDe,mmss,voulu,reveillon,ES_AV,ES_FIN,get cours(){return cours()},get occupe(){return!!R&&R.ph!==''&&R.ph!=='veille'},get horloge(){return{th:H.vise,q:H.q,age:H.t?Date.now()-H.t:-1,large:H.large}},pair,
  /* pour les bancs */
  outils:{H,programme,moteur,SONS,table,COUL,get R(){return R},pose}};
})();
