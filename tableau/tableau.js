/* Le tableau vivant : la vie du portrait.
   - Le rendu (rendu.js) dessine un état E : regard, paupières, tête, expressions, accessoires.
   - Ici, on décide de cet état à chaque image : l'humeur du moment (H), les gestes joués par-dessus (G),
     le regard qui suit un doigt, la mouche, un visage vu par la caméra, ou rien du tout.
   - Le metteur en scène (regie) fait vivre la soirée : accueil des arrivants, petites manies, sieste,
     et le jeu : un détail change quand personne ne regarde, le premier qui le touche marque des points.
   Réglages et scores : gardés dans ce navigateur (tv_regl, tv_scores). Adresse : ?vite=8 accélère la soirée (essais),
   ?essai=1 saute l'accueil et donne la main à window.__tv. */
(()=>{'use strict';
const RIG=window.TABLEAU_RIG,ACC=window.TABLEAU_ACC||{},V=RENDU.V,T=TEXTES;
const $=id=>document.getElementById(id),Q=new URLSearchParams(location.search),CADRE=window!==parent;
const VITE=Math.max(1,+Q.get('vite')||1),ESSAI=Q.has('essai');
/* l'heure qu'il est : ?date=2026-12-31T23:59:40 fait comme s'il était cette heure-là (essais de minuit et des humeurs) */
const DECAL=Q.get('date')?new Date(Q.get('date')).getTime()-Date.now():0,maintenant=()=>new Date(Date.now()+DECAL);
const alea=(a,b)=>a+Math.random()*(b-a),pioche=L=>L[Math.floor(Math.random()*L.length)],borne=(x,a,b)=>x<a?a:x>b?b:x;
const mem={lit(k,d){try{const v=localStorage.getItem('tv_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},ecrit(k,v){try{localStorage.setItem('tv_'+k,JSON.stringify(v))}catch(e){}}};
const REGL=Object.assign({son:1,camera:0,micro:null,miroir:1,rythme:1,farces:2,cadre:1,bavard:1,piquant:1,invites:''},mem.lit('regl',{}));if(REGL.camera===null)REGL.camera=0;
const garde=()=>mem.ecrit('regl',REGL);

/* ================= le dessin ================= */
const toile=$('toile'),calques=$('calques'),accroche=$('accroche');
let R=null,E=RENDU.ETAT();
const H={},G={},HUM={};                // état du moment, geste (par-dessus) et humeur de la soirée (dessous)
const apres=[],surRegie=[];            // greffes de vie.js : après le calcul d'une image, à chaque tour du metteur en scène
const L={};                            // valeurs lissées
const VIT={sourire:6,sourcilG:9,sourcilD:9,fronce:7,joues:7,moue:7,machoire:8,louche:5,zoom:1.7,yaw:3.2,pitch:3.2,rot:3,tx:4,ty:6,paup:9,clinG:16,clinD:16,irisAlt:1.2};
const v=p=>p in G?G[p]:p in H?H[p]:p in HUM?HUM[p]:0;
const ressort={nezPince:{x:0,v:0},beret:{x:0,v:0}};
let temps=0,dernierDessin=0;

/* ---- les yeux ---- */
const oeil={x:0,y:0,cx:0,cy:0,gigue:[0,0],tGigue:0};
const clign={t:-1,duree:.22,prochain:2,double:false};
function cligne(){if(clign.t<0){clign.t=0;clign.duree=alea(.19,.26)}}
function paupieres(dt){
  let c=0;
  if(clign.t>=0){clign.t+=dt;const p=clign.t/clign.duree;c=p<.32?p/.32:p<.5?1:Math.max(0,1-(p-.5)/.5);if(p>=1){clign.t=-1;if(clign.double){clign.double=false;clign.prochain=temps+.12}}}
  else if(temps>clign.prochain&&!v('fixe')){cligne();clign.double=Math.random()<.14;clign.prochain=temps+alea(2.2,6.5)*(v('reveur')?1.6:1)}
  return c}

/* ---- les accessoires ---- */
const OBJ={};
function objet(nom){return OBJ[nom]||(OBJ[nom]={a:0,c:0,def:ACC[nom]||null,rot:0,dx:0,dy:0})}
function montre(nom,oui,net){const o=objet(nom);o.c=oui?1:0;if(net)o.a=o.c}

/* ---- la toile que l'on tire ---- */
const tirs=[];                         // {x,y,r,dx,dy,vx,vy,tenu}
function tir(x,y,r){const q={x,y,r,dx:0,dy:0,vx:0,vy:0,tenu:true};tirs.push(q);if(tirs.length>4)tirs.shift();return q}

/* ================= le regard ================= */
const doigt={actif:false,x:0,y:0,t:-99,sx:0,sy:0};
const camera={vx:0,vy:0,taille:0,cible:null,change:0,arrivee:0};
const errance={x:0,y:0,suivant:0,balayage:null};
let mouche=null;
function versRegard(tx,ty){return[borne((tx-1376)/620,-1,1),borne((ty-648)/560,-1,1)]}
function attention(dt){
  if('regard'in G)return G.regard;
  if(doigt.actif||temps-doigt.t<1.4){return versRegard(doigt.x,doigt.y)}
  if(mouche&&mouche.vue&&(!presence.regarde||mouche.surNez))return versRegard(mouche.x,mouche.y);
  const ve=VISION.etat;
  if(ve.actif){
    const t=performance.now();
    if(ve.visages.length&&t-ve.vus<1200){
      // on suit un visage, et de temps en temps on passe à un autre
      let f=ve.visages[0];
      if(ve.visages.length>1){if(temps>camera.change){camera.cible=Math.random()<.6?0:1+Math.floor(Math.random()*(ve.visages.length-1));camera.change=temps+alea(2.5,6)}f=ve.visages[Math.min(camera.cible||0,ve.visages.length-1)]}
      const s=REGL.miroir?1:-1;camera.vx=borne((.5-f.x)*2.5*s,-1,1);camera.vy=borne((f.y-.42)*1.5,-1,1);camera.taille=f.s;return[camera.vx,camera.vy]}
    camera.taille=0;
    if(ve.mouv&&t-ve.bouge<900){const s=REGL.miroir?1:-1;camera.vx+=(borne((.5-ve.mouv.x)*2.3*s,-1,1)-camera.vx)*Math.min(1,dt*5);camera.vy+=(borne((ve.mouv.y-.45)*1.2,-1,1)-camera.vy)*Math.min(1,dt*5);return[camera.vx,camera.vy]}
    if(t-ve.vus<4000||t-ve.bouge<4000)return[camera.vx,camera.vy]}
  if(H.pose)return[0,0];
  // personne à suivre : il regarde ici ou là, et parfois suit des yeux un passant imaginaire
  if(errance.balayage){const b=errance.balayage,p=(temps-b.t0)/b.duree;if(p>=1){errance.balayage=null;errance.suivant=temps+alea(1,3)}else return[b.de+(b.a-b.de)*(p*p*(3-2*p)),b.y]}
  if(temps>errance.suivant){
    if(Math.random()<.22){const s=Math.random()<.5?-1:1;errance.balayage={t0:temps,duree:alea(2.6,5),de:-s,a:s,y:alea(-.15,.25)}}
    else{errance.x=Math.random()<.35?0:alea(-.9,.9);errance.y=Math.random()<.35?0:alea(-.5,.5);errance.suivant=temps+alea(1.4,4.5)}}
  return[errance.x,errance.y]}

/* ================= une image ================= */
function calcule(dt){
  temps+=dt;
  const liss=(p,cible)=>{const a=L[p]||0;return L[p]=a+(cible-a)*(1-Math.exp(-dt*(VIT[p]||6)))};
  // le regard : de petits sauts vifs, comme de vrais yeux
  const[cx,cy]=attention(dt);
  if(temps>oeil.tGigue){oeil.gigue=[alea(-.035,.035),alea(-.03,.03)];oeil.tGigue=temps+alea(.5,2.2)}
  const tx=cx+oeil.gigue[0]*(v('fixe')?0:1),ty=cy+oeil.gigue[1]*(v('fixe')?0:1),d=Math.hypot(tx-oeil.x,ty-oeil.y);
  if(d>.45&&clign.t<0&&Math.random()<.5&&!v('fixe'))cligne();
  const k=1-Math.exp(-dt*(d>.06?24:7));oeil.x+=(tx-oeil.x)*k;oeil.y+=(ty-oeil.y)*k;
  E.regard[0]=oeil.x;E.regard[1]=oeil.y;
  E.louche=liss('louche',v('louche'));
  const c=paupieres(dt),base=liss('paup',v('paup')),cg=liss('clinG',v('clinG')),cd=liss('clinD',v('clinD'));
  const ouv=(b,x)=>{const o=b+(1-b)*Math.max(c,x);return o};
  // quand il regarde en bas, les paupières suivent
  const bas=Math.max(0,oeil.y)*.22;
  E.paupG=ouv(base+bas,cg);E.paupD=ouv(base+bas,cd);
  // la tête suit le regard, avec un temps de retard, et ne tient jamais tout à fait en place
  const calme=v('calme')?.25:1,resp=v('dort')?6.2:4.3;
  E.souffle=.5+.5*Math.sin(temps*2*Math.PI/resp)+(G.souffle||0);
  const bal=Math.sin(temps*.37)*.5+Math.sin(temps*.83+1.3)*.3;
  E.yaw=liss('yaw',oeil.x*.62*(1-Math.abs(E.louche>0?E.louche:0))+bal*.16*calme+v('yaw'));
  E.pitch=liss('pitch',oeil.y*.45*(1-Math.max(E.louche,0))+Math.sin(temps*.29+.7)*.1*calme+v('pitch'));
  E.rot=liss('rot',Math.sin(temps*.23)*.007*calme+oeil.x*.012+v('rot'));
  E.tx=liss('tx',Math.sin(temps*.31+2)*1.6*calme+v('tx'));E.ty=liss('ty',v('ty'));
  for(const p of['sourire','sourcilG','sourcilD','fronce','joues','moue','machoire','zoom'])E[p]=liss(p,v(p));
  E.irisAlt=liss('irisAlt',v('irisAlt'));
  // il parle : la mâchoire bat au rythme des syllabes
  if(temps<parole.fin){const b=.5+.5*Math.sin(temps*parole.vit+Math.sin(temps*7.3)*1.4);E.machoire=Math.max(E.machoire,.12+.42*b*b)}
  for(const f of apres)f(dt,E);
  for(const n in ressort){const r=ressort[n],cible=v(n);r.v+=((cible-r.x)*260-r.v*13)*dt;r.x+=r.v*dt;E[n]=r.x}
  // la toile tirée par un doigt revient comme un ressort
  for(let i=tirs.length-1;i>=0;i--){const q=tirs[i];if(q.tenu)continue;
    q.vx+=(-q.dx*190-q.vx*9)*dt;q.vy+=(-q.dy*190-q.vy*9)*dt;q.dx+=q.vx*dt;q.dy+=q.vy*dt;
    if(Math.abs(q.dx)+Math.abs(q.dy)+Math.abs(q.vx)+Math.abs(q.vy)<.25)tirs.splice(i,1)}
  E.secousses=tirs;
  // les accessoires
  E.surTete.length=0;E.surToile.length=0;
  for(const n in OBJ){const o=OBJ[n];if(!o.def)continue;o.a+=(o.c-o.a)*(1-Math.exp(-dt*(o.vite||2.6)));if(o.a<.004){o.a=o.c?o.a:0;if(!o.c)continue}
    const d=o.def,pl=d.p;let x=pl[0]+o.dx,y=pl[1]+o.dy,rot=o.rot;
    if(n==='araignee'){const a=Math.sin(temps*1.3)*.07+Math.sin(temps*.5)*.03;rot=a;x+=-Math.sin(a)*pl[3]*.5;y+=Math.sin(temps*.4)*22-(1-o.a)*pl[3]}
    if(n==='ballon'){y+=Math.sin(temps*.8)*9+(1-o.a)*-40;x+=Math.sin(temps*.47)*5;rot=Math.sin(temps*.6)*.035}
    if(n==='chapeau')rot=E.rot*1.2-.02;
    (d.tete?E.surTete:E.surToile).push({t:d.t,x,y,l:pl[2],h:pl[3],a:Math.min(1,o.a),rot,suit:d.suit||0})}
}
function boucle(ms){
  requestAnimationFrame(boucle);
  if(!R||document.hidden)return;
  const dt=Math.min(.1,(ms-dernierDessin)/1000);
  // trente images par seconde suffisent, et la tablette chauffe moins
  if(dt<1/34)return;
  dernierDessin=ms;calcule(dt);
  if(R.perdu())return;
  R.dessine(E);
  if(mouche)dessineMouche(dt);
  if(penche!==null)accroche.style.transform=`rotate(${penche.toFixed(3)}deg)`;
}
function taille(){if(!R)return;const r=toile.getBoundingClientRect();R.cadre(r.width,r.height,Math.min(window.devicePixelRatio||1,1.5))}
addEventListener('resize',()=>{taille();setTimeout(taille,300)});

/* ================= le cartel ================= */
const cartel=$('cartel'),cTexte=$('cTexte');
let cartelFin=0,cartelPrio=0,cartelMin=0,ambiance=0,cartelTimer=0;
function ecrit(m){cTexte.classList.add('change');clearTimeout(cartelTimer);cartelTimer=setTimeout(()=>{
    const b=document.createElement('b'),s=document.createElement('small');b.textContent=m.b;cTexte.replaceChildren(b);if(m.s){s.textContent=m.s;cTexte.append(s)}
    cTexte.classList.toggle('parle',!m.grave);cTexte.classList.toggle('gros',!!m.gros);cTexte.classList.toggle('long',(m.b||'').length>34);cTexte.classList.remove('change')},cTexte.textContent?380:0)}
/* dit('…') ou dit({b,s}) : durée selon la longueur, au moins six secondes (les textes doivent pouvoir être lus en entier) */
const bulle=$('bulle'),bTexte=$('bTexte'),parole={fin:0,vit:30,cache:0,prio:0,min:0};let bulleTimer=0;
function placeBulle(){if(!R)return;const c=toile.getBoundingClientRect(),debout=c.height>c.width*1.05,[bx,by]=R.versEcran(V.boucheG[0]+80,V.boucheG[1]);
  bulle.classList.toggle('cote',!debout);
  if(debout){const[,y]=R.versEcran(1372,1345);bulle.style.cssText=`left:6%;right:6%;top:${(y/c.height*100).toFixed(1)}%;--qx:${((bx-c.width*.06)/(c.width*.88)*100).toFixed(1)}%`}
  else{const[x]=R.versEcran(1800,0),[,y]=R.versEcran(0,560);bulle.style.cssText=`left:${(x/c.width*100).toFixed(1)}%;right:2.5%;top:${(y/c.height*100).toFixed(1)}%;--qy:${Math.max(12,Math.min(80,(by-y)/c.height*100*2.2)).toFixed(0)}%`}}
/* parle('…') : il le dit lui-même, dans une bulle, la bouche qui bouge et la voix qui marmonne. Même règle de durée que le cartel. */
function parle(txt,prio,o){prio=prio||1;if(prio<parole.prio&&temps<parole.min)return false;
  const mots=txt.trim().split(/\s+/).length,dur=Math.max(6,2.5+mots*.55)*(o&&o.long?1.4:1),voix=Math.min(dur-1.5,.5+mots*.3);
  parole.prio=prio;parole.min=temps+Math.min(3.5,dur*.5);parole.cache=temps+dur;parole.fin=etat.dort?0:temps+voix;parole.vit=alea(26,33);
  placeBulle();bulle.classList.remove('montre');clearTimeout(bulleTimer);bulleTimer=setTimeout(()=>{bTexte.textContent=txt;bulle.classList.toggle('long',txt.length>60);bulle.hidden=false;void bulle.offsetWidth;bulle.classList.add('montre')},bulle.hidden?0:260);
  if(!etat.dort)SON.voix(voix,API.ton||1);
  if(o&&o.alerte){cartel.classList.remove('alerte');void cartel.offsetWidth;cartel.classList.add('alerte')}
  return true}
function tait(){if(!bulle.hidden&&temps>parole.cache){bulle.classList.remove('montre');parole.prio=0;clearTimeout(bulleTimer);bulleTimer=setTimeout(()=>{bulle.hidden=true},500)}}
function dit(m,prio,o){prio=prio||1;if(typeof m==='string')return parle(m,prio,o);
  if(prio<cartelPrio&&temps<cartelMin)return false;
  const mots=((m.b||'')+' '+(m.s||'')).trim().split(/\s+/).length,dur=Math.max(6,2.5+mots*.55)*(o&&o.long?1.5:1);
  cartelPrio=prio;cartelMin=temps+Math.min(3.5,dur*.5);cartelFin=temps+dur;ecrit(m);
  if(o&&o.alerte){cartel.classList.remove('alerte');void cartel.offsetWidth;cartel.classList.add('alerte')}
  return true}
function cartelAmbiance(){
  if(temps<cartelFin)return;cartelPrio=0;
  const liste=REGL.rythme>0?T.ambiance:T.sansJeu,n=ambiance++;
  let m;if(n%3===0)m=T.titre;else if(n%3===2&&meneur())m=meneur();else m=liste[Math.floor(n/3*2+n%3)%liste.length];
  
  ecrit(m);cartelFin=temps+(m===T.titre?9:11)}

/* ================= les gestes ================= */
const STOP={};let scene=0,prioScene=0,nomScene='',sceneObj=[];
/* un geste coupé par un autre ne doit pas laisser sa langue ou ses joues rouges sur le tableau */
function rangeScene(){for(const n of sceneObj)if(!(chg&&chg.c.obj&&chg.c.obj.includes(n)))montre(n,0);sceneObj=[]}
function joue(nom,prio,fn){
  if(prioScene>prio||(prioScene===prio&&nomScene===nom))return Promise.resolve(false);
  const id=++scene;prioScene=prio;nomScene=nom;for(const k in G)delete G[k];rangeScene();
  const a={t:ms=>new Promise((ok,ko)=>setTimeout(()=>id===scene?ok():ko(STOP),ms)),pose:o=>{if(id!==scene)throw STOP;Object.assign(G,o)},ote:(...ks)=>{for(const k of ks)delete G[k]}};
  return fn(a).then(()=>true,e=>{if(e!==STOP)console.error(e);return false}).finally(()=>{if(id===scene){for(const k in G)delete G[k];prioScene=0;nomScene='';rangeScene()}})}
const libre=()=>prioScene===0;
const GESTES={
  clin:a=>async()=>{a.pose({clinD:1,sourire:.7,sourcilG:.5});SON.clin();await a.t(480);a.pose({clinD:0});await a.t(500)},
  oui:a=>async()=>{for(const p of[.9,-.35,.7,-.2,0]){a.pose({pitch:p});await a.t(170)}},
  non:a=>async()=>{a.pose({paup:.3,fronce:.4});for(const y of[-1,1,-.8,.6,0]){a.pose({yaw:y});await a.t(170)}},
  sursaut:a=>async()=>{a.pose({ty:-16,paup:-.6,sourcilG:1.2,sourcilD:1.2,machoire:.4});SON.sursaut();cligne();await a.t(140);a.pose({ty:0});await a.t(700);a.pose({paup:0,sourcilG:.3,sourcilD:.3,machoire:0});await a.t(400)},
  rire:a=>async()=>{a.pose({sourire:1.7,paup:.8,sourcilG:.6,sourcilD:.6,pitch:-.3});SON.rire();for(let i=0;i<7;i++){a.pose({souffle:1.3,ty:-4});await a.t(95);a.pose({souffle:-.3,ty:2});await a.t(95)}a.pose({souffle:0,ty:0,paup:.2,sourire:1});await a.t(700)},
  gonfle:a=>async()=>{a.pose({joues:1,moue:.7,paup:-.35,sourcilG:.8,sourcilD:.8,fixe:1});await a.t(1900);SON.pfff();a.pose({joues:-.15,moue:1,paup:.3});await a.t(500);a.pose({joues:0,moue:0,paup:0,sourcilG:0,sourcilD:0});await a.t(300)},
  louche:a=>async()=>{a.pose({louche:-1,regard:[0,.3],sourcilG:.5,sourcilD:.5,fixe:1});await a.t(1700);cligne();a.pose({louche:0});await a.t(300)},
  dedain:a=>async()=>{a.pose({sourcilG:1.4,paup:.32,sourire:-.35,yaw:.25});await a.t(1900)},
  sourit:a=>async()=>{a.pose({sourire:1.2,paup:.14});await a.t(2200)},
  baille:a=>async()=>{a.pose({machoire:1,paup:.92,sourcilG:1,sourcilD:1,pitch:-.5,moue:.25});await a.t(1700);a.pose({machoire:0,paup:.3,sourcilG:0,sourcilD:0,pitch:0,moue:0});cligne();await a.t(600)},
  langue:a=>async()=>{montre('langue',1);sceneObj.push('langue');objet('langue').vite=14;a.pose({machoire:.45,paup:.25,clinG:1,sourcilD:.9,fixe:1});SON.pop();await a.t(1500);montre('langue',0);a.pose({machoire:0,clinG:0,sourcilD:0,paup:0,sourire:.6});await a.t(600)},
  tournis:a=>async()=>{dit(pioche(T.tournis),3);const t0=temps;while(temps-t0<2.6){const p=(temps-t0)/2.6,an=p*18;a.pose({regard:[Math.cos(an)*(1-p*.4),Math.sin(an)*(1-p*.4)],rot:Math.sin(an*.5)*.05,louche:-.4,fixe:1,paup:.15});await a.t(40)}a.pose({regard:[0,0],rot:0,louche:-1,paup:.3});await a.t(900);a.pose({louche:0});cligne();await a.t(300)},
  boude:a=>async()=>{dit(pioche(T.agace),4,{alerte:1});a.pose({yaw:-1.5,regard:[-1,-.3],paup:.55,fronce:1.1,sourire:-.9,rot:-.03,fixe:1});SON.pfff();await a.t(4200);a.pose({paup:.55,clinD:0,clinG:0,regard:[.6,0]});await a.t(900);a.pose({yaw:0,regard:[0,0],paup:0,fronce:.3,sourire:-.2,rot:0});await a.t(700)},
  rougit:a=>async()=>{montre('rouge',1);sceneObj.push('rouge');a.pose({sourire:.9,paup:.45,regard:[-.5,.7],pitch:.3});await a.t(3800);if(!(chg&&chg.id==='rouge'))montre('rouge',0);a.pose({regard:[0,0]});await a.t(300)},
  innocent:a=>async()=>{a.pose({regard:[.7,-.9],moue:.9,sourcilG:.7,sourcilD:.7,fixe:1});await a.t(2300)},
  alerte:a=>async()=>{a.pose({regard:[1,-.25],yaw:.6,paup:-.6,sourcilG:1.3,sourcilD:1.3,machoire:.5,fixe:1});SON.sursaut();await a.t(5200)},
  bravo:a=>async()=>{a.pose({sourire:1.3,paup:.15});for(const p of[.9,-.3,.7,0]){a.pose({pitch:p});await a.t(170)}a.pose({clinD:1});await a.t(420);a.pose({clinD:0});await a.t(900)},
  reveil:a=>async()=>{a.pose({ty:-14,paup:-.6,sourcilG:1.2,sourcilD:1.2});SON.sursaut();await a.t(160);a.pose({ty:0});await a.t(500);a.pose({yaw:-.8,regard:[-1,0]});await a.t(380);a.pose({yaw:.8,regard:[1,0]});await a.t(420);a.pose({yaw:0,regard:[0,0],paup:0,sourcilG:0,sourcilD:0});cligne();await a.t(500)},
  indice:(a,x,y)=>async()=>{const r=versRegard(x,y);for(let i=0;i<2;i++){a.pose({regard:r,sourcilG:.8,fixe:1});await a.t(900);a.pose({regard:[0,0],sourcilG:0});await a.t(500)}},
  pince:a=>async()=>{a.pose({nezPince:1,louche:-1,regard:[0,.4],sourcilG:.9,sourcilD:.9,fixe:1});await a.t(160);a.pose({nezPince:0});await a.t(900);a.pose({louche:0});await a.t(200)},
  oeilTouche:(a,cote)=>async()=>{a.pose(cote==='g'?{clinG:1,fronce:.9,sourire:-.5,yaw:.5}:{clinD:1,fronce:.9,sourire:-.5,yaw:-.5});await a.t(1300);a.pose({clinG:0,clinD:0,fronce:.5});await a.t(500)},
  beret:a=>async()=>{a.pose({beret:1,regard:[0,-1],sourcilG:1,sourcilD:1,paup:-.3,fixe:1});SON.boing();await a.t(170);a.pose({beret:0});await a.t(1100)},
  penche:a=>async()=>{a.pose({zoom:1,fronce:.5,paup:.22,sourcilG:.4,fixe:1});await a.t(2600);let n=0;while((doigt.actif&&doigt.long||camera.taille>.4)&&n++<28){await a.t(250)}a.pose({zoom:0,fronce:0,paup:0});await a.t(900)},
  recule:a=>async()=>{a.pose({zoom:0,ty:-8,paup:-.6,sourcilG:1.2,sourcilD:1.2,pitch:-.5,fixe:1});await a.t(1600)},
  duel:a=>async()=>{dit(pioche(T.duel),3);a.pose({fixe:1,zoom:.85,paup:-.2,fronce:.3});const t0=temps;while(temps-t0<9&&camera.taille>.2){await a.t(200)}if(temps-t0>=9){dit(pioche(T.duelGagne),3);a.pose({sourire:1,zoom:0,paup:.1});SON.ding()}else a.pose({zoom:0});await a.t(1500)},
};
const geste=(nom,prio,...arg)=>joue(nom,prio||2,a=>GESTES[nom](a,...arg)());

/* ================= la mouche ================= */
let elMouche=null;
function lacheMouche(){
  if(mouche||!elMouche)return;const v0=R.vue;
  mouche={x:v0[0]-60,y:v0[1]+v0[3]*alea(.2,.6),cap:0,etat:'vole',but:null,fin:temps+alea(38,60),pause:0,vue:true,surNez:false,essais:0};
  choisitBut();elMouche.hidden=false;SON.bzz(.7);if(presence.present)dit(pioche(T.mouche),1)}
function choisitBut(sortie){const m=mouche,v0=R.vue;
  if(sortie){m.but=[v0[0]+v0[2]+120,v0[1]+v0[3]*alea(.1,.5)];m.etat='part';return}
  if(Math.random()<.3&&!m.surNez){m.but=[V.nez[0]+4,V.nez[1]-14];m.versNez=true}
  else{m.but=[v0[0]+v0[2]*alea(.12,.88),v0[1]+v0[3]*alea(.08,.8)];m.versNez=false}
  m.etat='vole';m.surNez=false}
function dessineMouche(dt){const m=mouche;
  if(m.etat==='vole'||m.etat==='part'){const dx=m.but[0]-m.x,dy=m.but[1]-m.y,d=Math.hypot(dx,dy),vit=m.etat==='part'?1500:900;
    m.cap=Math.atan2(dy,dx)+Math.sin(temps*23)*.5;const pas=Math.min(d,vit*dt);m.x+=Math.cos(m.cap)*pas;m.y+=Math.sin(m.cap)*pas;
    if(d<14){if(m.etat==='part'){mouche=null;elMouche.hidden=true;return}m.etat='posee';m.pause=temps+alea(1.5,4);m.surNez=!!m.versNez;
      if(m.surNez&&libre()){geste('louche',2);dit(T.mouche[2],2)}}}
  else if(m.etat==='posee'){
    if(temps>m.fin){choisitBut(true);SON.bzz(.5)}
    else if(temps>m.pause){if(Math.random()<.45){choisitBut();SON.bzz(.4)}else{m.etat='marche';m.cap+=alea(-1.2,1.2);m.pause=temps+alea(.3,.9)}}}
  else if(m.etat==='marche'){m.x+=Math.cos(m.cap)*140*dt;m.y+=Math.sin(m.cap)*140*dt;m.surNez=false;if(temps>m.pause){m.etat='posee';m.pause=temps+alea(.6,2.5)}}
  const[ex,ey]=R.versEcran(m.x,m.y),k=m.etat==='vole'||m.etat==='part'?1.25:1;
  elMouche.style.transform=`translate(${ex.toFixed(1)}px,${ey.toFixed(1)}px) rotate(${(m.cap+Math.PI/2).toFixed(2)}rad) scale(${k})`;
  elMouche.classList.toggle('vol',k>1)}
function chasseMouche(){if(!mouche||mouche.etat==='part')return;choisitBut(true);SON.bzz(.6);if(libre())geste('sourit',2);dit(pioche(T.moucheChassee),2);mouche.fin=0}

/* ================= le toucher ================= */
const zone=(x,y,z,m)=>{m=m||0;const dx=(x-z[0])/(z[2]+m),dy=(y-z[1])/((z[3]||z[2])+m);return dx*dx+dy*dy<=1};
const Z={nez:[1372,790,60],oeilG:[1260,650,66,52],oeilD:[1492,646,66,52],bouche:[1371,897,100,44],beret:[1445,345,410,150],visage:[1400,745,255,335],cou:[1440,1130,260,150],buste:[1470,1900,640,760]};
let appui=null,pokes=[],frotte=[],tour={a:0,dernier:null,t:0},dernierToucher=-99,penche=null,penchC=0,penchV=0;
function auToucher(ev){
  if(ev.target!==toile)return;ev.preventDefault();SON.init();
  const r=toile.getBoundingClientRect(),[x,y]=R.versToile(ev.clientX-r.left,ev.clientY-r.top);
  dernierToucher=temps;presence.touche=temps;
  // la mouche d'abord
  {const dm=mouche&&mouche.etat!=='part'?Math.hypot(x-mouche.x,y-mouche.y):1e9;if(dm<(chg&&chg.pret&&dansChangement(x,y)?45:130)){chasseMouche();return}}
  appui={id:ev.pointerId,x0:x,y0:y,x,y,t0:temps,q:null,bouge:0,ex:ev.clientX-r.left,ey:ev.clientY-r.top};
  doigt.actif=true;doigt.x=x;doigt.y=y;doigt.t=temps;doigt.long=false;
  try{toile.setPointerCapture(ev.pointerId)}catch(e){}
  if(etat.dort){reveille();if(!(chg&&chg.pret&&dansChangement(x,y)))appui.muet=true}}     // le premier doigt le réveille, sauf s'il vient de trouver le changement
function auGlisser(ev){
  if(!appui||ev.pointerId!==appui.id)return;const r=toile.getBoundingClientRect(),[x,y]=R.versToile(ev.clientX-r.left,ev.clientY-r.top);
  const pas=Math.hypot(x-appui.x,y-appui.y);appui.bouge+=pas;
  // il suit le doigt des yeux ; tourner autour de son visage lui donne le tournis
  const a=Math.atan2(y-700,x-1400);if(tour.dernier!==null){let da=a-tour.dernier;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;if(temps-tour.t>4){tour.a=0;tour.t=temps}tour.a+=da;
    if(Math.abs(tour.a)>Math.PI*5.2){tour.a=0;geste('tournis',3)}}
  tour.dernier=a;
  // frotter vite au même endroit : des chatouilles
  frotte.push({t:temps,x,y});while(frotte.length&&temps-frotte[0].t>1.1)frotte.shift();
  if(frotte.length>10){let chemin=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=1;i<frotte.length;i++){chemin+=Math.hypot(frotte[i].x-frotte[i-1].x,frotte[i].y-frotte[i-1].y)}
    for(const p of frotte){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
    if(chemin>900&&x1-x0<420&&y1-y0<420&&(zone(x,y,Z.cou,60)||zone(x,y,Z.buste)||zone(x,y,Z.visage))){frotte.length=0;if(nomScene!=='rire'){dit(pioche(T.chatouille),3);geste('rire',3)}}}
  appui.x=x;appui.y=y;doigt.x=x;doigt.y=y;doigt.t=temps;
  if(appui.bouge>26&&!appui.q&&!appui.muet){appui.q=tir(appui.x0,appui.y0,zone(appui.x0,appui.y0,Z.visage)?95:150)}
  if(appui.q){let dx=x-appui.x0,dy=y-appui.y0;const d=Math.hypot(dx,dy),lim=zone(appui.x0,appui.y0,Z.visage)?85:130,k=d>0?lim*Math.tanh(d/lim)/d:0;appui.q.dx=dx*k;appui.q.dy=dy*k;
    if(d>70&&zone(appui.x0,appui.y0,Z.visage)&&libre()){G.sourcilG=.9;G.sourcilD=.9;G.paup=-.3}}}
function auLacher(ev){
  if(!appui||ev.pointerId!==appui.id)return;const p=appui;appui=null;doigt.actif=false;doigt.t=temps;tour.dernier=null;
  if(libre()){delete G.sourcilG;delete G.sourcilD;delete G.paup}
  if(p.q){p.q.tenu=false;const d=Math.hypot(p.q.dx,p.q.dy);if(d>30){SON.boing();if(zone(p.x0,p.y0,Z.visage)&&Math.random()<.6)dit(pioche(T.joue),2);else if(!zone(p.x0,p.y0,Z.visage)&&Math.random()<.3)dit(pioche(T.toile),1)}return}
  if(p.muet||ev.type==='pointercancel')return;
  touche(p.x0,p.y0,p.ex,p.ey,temps-p.t0)}
function marque(cls,ex,ey,taille){const d=document.createElement('i');d.className=cls;d.style.left=ex+'px';d.style.top=ey+'px';if(taille){d.style.width=d.style.height=taille+'px';d.style.margin=(-taille/2)+'px'}calques.append(d);setTimeout(()=>d.remove(),1700);return d}
function touche(x,y,ex,ey,duree){
  // 1. le jeu : a-t-on touché ce qui a changé ?
  if(chg&&chg.pret&&dansChangement(x,y)){trouve(ex,ey);return}
  if(prioScene>=4)return;                                       // il boude : il ne répond plus
  // 2. le visage
  const t=temps;pokes=pokes.filter(q=>t-q<7);
  let reaction=true;
  if(zone(x,y,Z.nez)){SON.pouet();geste('pince',3);dit(pioche(T.nez),2);pokes.push(t)}
  else if(zone(x,y,Z.oeilG)||zone(x,y,Z.oeilD)){SON.toc();geste('oeilTouche',3,zone(x,y,Z.oeilG)?'g':'d');dit(pioche(T.oeil),2);pokes.push(t,t)}
  else if(zone(x,y,Z.bouche)){SON.bisou();geste('rougit',3);dit(pioche(T.bouche),2)}
  else if(zone(x,y,Z.beret)){geste('beret',3);dit(pioche(T.beret),2);pokes.push(t)}
  else if(zone(x,y,Z.visage)){SON.toc();const q=tir(x,y,90);q.tenu=false;q.vx=(x<1400?1:-1)*420;q.vy=-160;if(libre())geste(Math.random()<.5?'dedain':'sursaut',2);pokes.push(t)}
  else{reaction=false;SON.toc();const q=tir(x,y,150);q.tenu=false;q.vy=520;q.vx=alea(-200,200)}
  if(pokes.length>=6){pokes=[];geste('boude',4);return}
  // 3. sinon, un essai manqué
  if(chg&&chg.pret){marque('rate',ex,ey);chg.rates++;if(!reaction){SON.rate();if(chg.rates%2===1)dit(pioche(T.rate),2);if(libre())geste('non',2)}}
  else if(!reaction&&REGL.rythme>0&&Math.random()<.35)dit(pioche(T.rien),1)}
toile.addEventListener('pointerdown',auToucher);toile.addEventListener('pointermove',auGlisser);toile.addEventListener('pointerup',auLacher);toile.addEventListener('pointercancel',auLacher);
toile.addEventListener('contextmenu',e=>e.preventDefault());

/* ================= le jeu : un détail change ================= */
/* zone : ellipse [cx, cy, rx, ry] sur le tableau ; obj : accessoires à montrer ; fige : expression tenue tant que le changement est là. */
const CH={
  nez:{obj:['nez'],zone:[1372,792,75,75]},
  lunettes:{obj:['lunettes'],zone:[1390,650,250,85]},
  moustache:{obj:['moustache'],zone:[1372,858,125,55]},
  chapeau:{obj:['chapeau'],zone:[1450,165,125,150]},
  perle:{obj:['perle'],zone:[1697,828,70,80]},
  baiser:{obj:['baiser'],zone:[1262,792,78,68]},
  pirate:{obj:['pirate'],zone:[1470,620,190,110]},
  yeux:{fige:{irisAlt:1},zone:[1376,648,200,70]},
  clin:{fige:{clinD:1},zone:[1492,646,90,65]},
  langue:{obj:['langue'],fige:{machoire:.4},zone:[1371,930,95,80]},
  beret:{obj:['beretRouge'],zone:[1445,345,420,160]},
  col:{obj:['colRose'],zone:[1470,1070,280,180]},
  ballon:{obj:['ballon'],zone:[880,470,140,300]},
  craie:{obj:['craie'],zone:[2021,715,160,170]},
  araignee:{obj:['araignee'],zone:[2075,330,110,200]},
  confettis:{obj:['confettis','confettis2'],zone:[1450,345,430,170],zone2:[1560,1420,640,300]},
  montre:{obj:['montre'],zone:[1716,2826,90,150]},
  travers:{zone:'tout'},
  sourire:{fige:{sourire:1.6,paup:.16},zone:[1371,880,150,85]},
  joues:{fige:{joues:1,moue:.5,paup:-.2},zone:[1380,850,260,130]},
  rouge:{obj:['rouge'],zone:[1380,800,250,90]},
  sourcil:{fige:{sourcilG:1.6},zone:[1288,572,120,70]},
};
let chg=null,prochainChg=0,sac=[],faits=0,attenteRegard=0;
const visibleCh=id=>{const c=CH[id];if(API.interdit&&API.interdit(id))return false;if(c.obj&&c.obj.some(n=>!ACC[n]))return false;if(c.zone==='tout')return!document.body.classList.contains('nu')||true;const v0=R.cadre0;return c.zone[0]>v0[0]+v0[2]*.04&&c.zone[0]<v0[0]+v0[2]*.96&&c.zone[1]>v0[1]+10&&c.zone[1]<v0[1]+v0[3]*.93};
function suivantCh(){
  const ok=id=>visibleCh(id)&&T.changements[id].farce<=REGL.farces;
  if(faits===0){const faciles=['nez','lunettes','chapeau','moustache'].filter(ok);if(faciles.length)return pioche(faciles)}
  if(!sac.length){sac=Object.keys(CH).filter(ok);for(let i=sac.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sac[i],sac[j]]=[sac[j],sac[i]]}}
  let id;while((id=sac.pop())&&!ok(id));return id||null}
function poseCh(id,net){
  if(chg)oteCh(true);const c=CH[id];if(!c)return;
  chg={id,c,depuis:temps,pret:false,rates:0,indices:0,prochainIndice:temps+150/VITE};
  for(const n of c.obj||[]){objet(n).vite=net?40:1.1;montre(n,1,net)}
  if(c.fige)Object.assign(H,c.fige);
  if(id==='travers'){penchC=(Math.random()<.5?-1:1)*alea(4.2,6);if(penche===null)penche=0;SON.grince()}
  setTimeout(()=>{if(chg&&chg.id===id)chg.pret=true},net?150:1300)}
function oteCh(net){
  if(!chg)return;const c=chg.c;for(const n of c.obj||[]){objet(n).vite=net?40:1.6;montre(n,0,net)}
  if(c.fige)for(const k in c.fige)delete H[k];
  if(chg.id==='travers'){penchC=0}
  chg=null}
function dansChangement(x,y){const z=chg.c.zone;if(z==='tout')return true;return zone(x,y,z,45)||!!chg.c.zone2&&zone(x,y,chg.c.zone2,30)}
function trouve(ex,ey){
  const id=chg.id,info=T.changements[id],rapide=temps-chg.depuis<45;
  const pts=info.pts+(rapide?1:0);
  SON.trouve();const h=marque('halo',ex,ey);h.style.width=h.style.height='22vmin';h.style.margin='-11vmin';
  for(let i=0;i<16;i++){const e=marque('eclat',ex,ey),a=Math.PI*2*i/16+Math.random()*.4,d=alea(8,22);e.style.setProperty('--dx',Math.cos(a)*d+'vmin');e.style.setProperty('--dy',Math.sin(a)*d+'vmin')}
  if(id==='travers')SON.grince();
  oteCh(false);faits++;geste('bravo',5);
  dit({b:pioche(T.trouve),s:info.mot},5,{long:1,alerte:1});
  prochainChg=temps+delaiCh();
  setTimeout(()=>signe(info,pts),1500)}
const delaiCh=()=>240*REGL.rythme*alea(.7,1.15)/VITE;

/* ---- les scores ---- */
let scores=mem.lit('scores',{j:{},t:0});
if(Date.now()-(scores.t||0)>14*3600e3)scores={j:{},t:Date.now()};       // une nouvelle soirée
const classe=()=>Object.entries(scores.j).map(([n,s])=>({n,p:s.p,k:s.k})).sort((a,b)=>b.p-a.p||b.k-a.k);
function meneur(){const c=classe();if(!c.length)return null;return{b:'En tête : '+c[0].n,s:c[0].p+' point'+(c[0].p>1?'s':'')+' · '+c[0].k+' trouvaille'+(c[0].k>1?'s':'')}}
function note(nom,pts){const s=scores.j[nom]||(scores.j[nom]={p:0,k:0});s.p+=pts;s.k++;scores.t=Date.now();mem.ecrit('scores',scores)}
const signature=$('signature');let enSigne=null,minuteurSigne=0;
function signe(info,pts){
  enSigne={info,pts,nom:''};$('sQuoi').textContent='Bien vu : '+info.quoi+' ! '+pts+' point'+(pts>1?'s':'');
  const noms=classe().map(c=>c.n).slice(0,12);$('sNoms').replaceChildren(...noms.map(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>finSigne(n);return b}));
  $('sSaisie').hidden=noms.length>0;$('sNoms').hidden=!noms.length;$('sNouveau').hidden=!noms.length;$('sOK').hidden=true;$('sNom').textContent='';
  signature.hidden=false;clearTimeout(minuteurSigne);minuteurSigne=setTimeout(()=>finSigne(''),35e3)}
function finSigne(nom){
  if(!enSigne)return;clearTimeout(minuteurSigne);nom=(nom||'').trim();signature.hidden=true;const s=enSigne;enSigne=null;
  if(nom){note(nom,s.pts);dit({b:nom+' a l’œil !',s:s.pts+' point'+(s.pts>1?'s':'')+' pour '+s.info.quoi+'.'},4,{long:1});const c=classe();if(c[0].n===nom&&c.length>1)setTimeout(()=>SON.fanfare(),600)}
  presence.touche=temps}
{const cl=$('clavier'),touches='AZERTYUIOPQSDFGHJKLMWXCVBNÉÈ-'.split('');
  for(const k of touches){const b=document.createElement('button');b.type='button';b.textContent=k;b.dataset.t=k;b.onclick=()=>{if(!enSigne||enSigne.nom.length>=12)return;enSigne.nom+=enSigne.nom?k.toLowerCase():k;majNom()};cl.append(b)}
  const eff=document.createElement('button');eff.type='button';eff.className='large';eff.textContent='Effacer';eff.onclick=()=>{if(enSigne){enSigne.nom=enSigne.nom.slice(0,-1);majNom()}};cl.append(eff);
  const majNom=()=>{$('sNom').textContent=enSigne.nom;$('sOK').hidden=enSigne.nom.length<2;clearTimeout(minuteurSigne);minuteurSigne=setTimeout(()=>finSigne(''),45e3)};
  $('sNouveau').onclick=()=>{$('sSaisie').hidden=false;$('sNouveau').hidden=true;$('sNoms').hidden=true;clearTimeout(minuteurSigne);minuteurSigne=setTimeout(()=>finSigne(''),45e3)};
  $('sOK').onclick=()=>finSigne(enSigne&&enSigne.nom);$('sPasse').onclick=()=>finSigne('')}

/* ================= le metteur en scène ================= */
const presence={present:false,regarde:false,touche:-99,depuis:0,absentDepuis:0,vuDepuis:0};
const etat={dort:false,pose:false,manie:0,mouche:0,accueilli:-99,sieste:0};
function reveille(){if(!etat.dort)return;etat.dort=false;delete H.paup;delete H.pitch;delete H.rot;delete H.dort;delete H.calme;delete H.reveur;geste('reveil',4);dit(pioche(T.reveil),3)}
function endort(){etat.dort=true;Object.assign(H,{paup:1,pitch:.95,rot:.045,dort:1,calme:1});dit(pioche(T.dort),1)}
function regie(){
  if(!R)return;
  const ve=VISION.etat,t=performance.now(),cam=ve.actif;
  presence.regarde=cam&&ve.visages.length>0&&t-ve.vus<2500;
  const avant=presence.present;
  presence.present=(cam&&(t-ve.vus<12e3||t-ve.bouge<6e3))||temps-presence.touche<25;
  if(presence.present){if(!avant){presence.depuis=temps;arrivee(temps-presence.absentDepuis)}presence.absentDepuis=temps}
  if(presence.regarde){if(!presence.vuDepuis)presence.vuDepuis=temps}else presence.vuDepuis=0;
  const seul=temps-presence.absentDepuis;
  const bloque=!signature.hidden||!$('carnet').hidden||!$('accueil').hidden;
  if(bloque){tait();return}
  /* seul : il reprend la pose du tableau, puis s'endort */
  if(cam){
    const pose=!presence.present&&seul>18/Math.min(VITE,3);if(pose!==etat.pose){etat.pose=pose;if(pose){H.pose=1;H.louche=1;H.calme=1}else{delete H.pose;delete H.louche;if(!etat.dort)delete H.calme}}
    if(!etat.dort&&!presence.present&&seul>240/VITE)endort();
    if(etat.dort&&presence.present)reveille()}
  else{
    // sans caméra : il vit sa vie, et pique un petit somme de temps en temps
    if(!etat.sieste)etat.sieste=temps+alea(420,700)/VITE;
    if(!etat.dort&&temps>etat.sieste&&temps-presence.touche>90/VITE&&libre()&&!chg)endort();
    if(etat.dort&&temps>etat.sieste+alea(50,80)/VITE){etat.sieste=temps+alea(420,700)/VITE;reveille()}}
  if(etat.dort){tait();if(Math.random()<.04){SON.ronfle();const r=calques.getBoundingClientRect(),[ex,ey]=R.versEcran(1560,560);const z=marque('zzz',ex,ey);z.textContent='z';setTimeout(()=>z.remove(),3200)}return}
  /* tout près : il se penche, puis trouve qu'on exagère */
  if(cam&&libre()){if(camera.taille>.62){geste('recule',3);dit(pioche(T.pres),3)}else if(camera.taille>.42&&presence.vuDepuis&&temps-presence.vuDepuis>1.2){geste('penche',2);if(Math.random()<.5)dit(pioche(T.pres),2)}
    else if(presence.vuDepuis&&temps-presence.vuDepuis>40&&Math.random()<.02)geste('duel',2)}
  if(doigt.actif&&appui&&!appui.q&&temps-appui.t0>.7&&appui.bouge<20&&zone(appui.x0,appui.y0,Z.visage)&&libre()){doigt.long=true;appui.muet=true;geste('penche',2);dit(pioche(T.pres),2)}
  /* ses petites manies */
  if(!etat.manie)etat.manie=temps+alea(9,20);
  if(libre()&&temps>etat.manie&&(presence.present||!cam)&&!doigt.actif){etat.manie=temps+alea(14,34);
    const tard=maintenant().getHours()<5,L=(API.manies||['clin','sourit','dedain','gonfle','louche','sourit','clin']).slice();if(tard)L.push('baille','baille');if(REGL.farces>1&&ACC.langue)L.push('langue');
    const g=pioche(L);geste(g,1);if(g==='clin'&&Math.random()<.5)dit(pioche(T.clin),1);if(g==='langue')dit(pioche(T.langue),1)}
  /* la mouche */
  if(!etat.mouche)etat.mouche=temps+alea(100,200)/VITE;
  if(!mouche&&temps>etat.mouche&&(presence.present||!cam)){etat.mouche=temps+alea(260,480)/VITE;lacheMouche()}
  /* le jeu */
  if(REGL.rythme>0){
    if(!prochainChg)prochainChg=temps+Math.min(75,75*REGL.rythme+20)/VITE;
    if(!chg&&temps>prochainChg&&!attenteRegard&&libre()){
      const tranquille=temps-presence.touche>10/Math.min(VITE,2);
      if(!cam){
        // sans caméra, il ne sait pas si on le regarde : une fois sur deux il fait diversion (« Derrière vous ! »), sinon le détail change tout doucement
        if(tranquille){if(temps-presence.touche<300&&faits>0&&Math.random()<.5)diversion();else{const id=suivantCh();if(id)poseCh(id)}}}
      else if(!presence.regarde&&tranquille){const id=suivantCh();if(id)poseCh(id,true)}
      else if(presence.regarde&&temps-prochainChg>40/VITE)diversion()}      // on le regarde sans arrêt
    // pendant la diversion, dès que les regards se détournent (ou au bout de quelques secondes), le détail change d'un coup
    if(attenteRegard&&!chg&&(temps-attenteRegard>(cam?4.2:3.2)||(cam&&!presence.regarde&&temps-attenteRegard>.8))){attenteRegard=0;const id=suivantCh();if(id){poseCh(id,true);geste('innocent',4)}}
    if(attenteRegard&&chg)attenteRegard=0;
    if(chg&&chg.pret){
      const age=temps-chg.depuis;
      if(temps>chg.prochainIndice&&libre()&&presence.present){chg.prochainIndice=temps+alea(35,60)/VITE;const m=T.indice[Math.min(chg.indices,2)];chg.indices++;dit(m,2);
        if(chg.indices>=2&&chg.c.zone!=='tout')geste('indice',2,chg.c.zone[0],chg.c.zone[1])}
      if(age>600/VITE&&!presence.regarde&&temps-presence.touche>20){const q=T.changements[chg.id].quoi;oteCh(false);dit(T.perdu(q),2);prochainChg=temps+delaiCh()*.5}}}
  for(const f of surRegie)f();
  tait();cartelAmbiance()}
function diversion(){attenteRegard=temps;dit(pioche(T.derriere),4,{alerte:1});geste('alerte',4)}
function arrivee(absence){
  if(etat.dort)return;
  if(absence>20&&temps-etat.accueilli>40&&VISION.etat.actif){etat.accueilli=temps;if(libre())geste(pioche(['sourit','dedain','clin']),2);dit(pioche(T.arrive),2)}}

/* ================= le tableau de travers ================= */
function balance(dt){if(penche===null)return;penchV+=((penchC-penche)*28-penchV*2.2)*dt;penche+=penchV*dt;if(!penchC&&Math.abs(penche)<.02&&Math.abs(penchV)<.02){penche=null;accroche.style.transform=''}}
setInterval(()=>balance(.033),33);

/* ================= le carnet : classement et réglages ================= */
const carnet=$('carnet');
function ouvreCarnet(){
  const c=classe(),ol=$('classement');ol.replaceChildren();
  if(!c.length){const li=document.createElement('li');li.className='vide';li.textContent=REGL.rythme>0?'Personne n’a encore rien trouvé.':'Le jeu des changements est arrêté.';ol.append(li)}
  c.slice(0,8).forEach((j,i)=>{const li=document.createElement('li'),r=document.createElement('i'),n=document.createElement('b'),p=document.createElement('span'),k=document.createElement('small');
    r.textContent=(i+1)+'.';n.textContent=j.n;p.textContent=j.p+' pt'+(j.p>1?'s':'');k.textContent=j.k+' trouvaille'+(j.k>1?'s':'');li.append(r,n,k,p);ol.append(li)});
  $('rSon').value=REGL.son?'1':'0';$('rCam').value=REGL.camera?'1':'0';$('rMiroir').value=REGL.miroir?'1':'0';$('rRythme').value=String(REGL.rythme);$('rInvites').value=REGL.invites||'';$('rPiquant').value=REGL.piquant?'1':'0';$('rBavard').value=String(REGL.bavard);$('rMicro').value=REGL.micro?'1':'0';etatMicro();$('rFarces').value=String(REGL.farces);$('rCadre').value=REGL.cadre?'1':'0';
  etatCam();carnet.hidden=false;document.documentElement.classList.add('tv-carnet')}
function fermeCarnet(){carnet.hidden=true;document.documentElement.classList.remove('tv-carnet')}
function etatCam(){const e=VISION.etat;$('etatCam').textContent=e.erreur||(e.actif?(e.visages.length?'Il voit '+e.visages.length+' visage'+(e.visages.length>1?'s':'')+'.':'La caméra tourne. Il ne voit personne de face pour l’instant.')+' L’image reste dans la tablette.':'La caméra est éteinte.')}
cartel.onclick=()=>{SON.init();SON.tic();ouvreCarnet()};
$('bFerme').onclick=()=>{fermeCarnet();presence.touche=temps};
carnet.addEventListener('pointerdown',e=>{if(e.target===carnet){fermeCarnet()}});
$('rSon').onchange=e=>{REGL.son=+e.target.value;SON.regle(REGL.son);garde()};
$('rCam').onchange=async e=>{REGL.camera=+e.target.value;garde();if(REGL.camera){await VISION.demarre();if(!VISION.etat.actif){REGL.camera=0;e.target.value='0';garde()}}else VISION.arrete();etatCam()};
function etatMicro(){const e=OREILLES.etat;$('etatMicro').textContent=e.erreur||(e.actif?'Le micro écoute'+(e.musique?' : il entend de la musique.':'.')+' Il mesure le bruit, rien n’est enregistré.':'Le micro est éteint.')}
$('rMicro').onchange=async e=>{REGL.micro=+e.target.value;garde();if(REGL.micro){await OREILLES.demarre();if(!OREILLES.etat.actif){REGL.micro=0;e.target.value='0';garde()}}else OREILLES.arrete();etatMicro()};
$('rInvites').onchange=e=>{REGL.invites=e.target.value.trim();garde()};
$('rPiquant').onchange=e=>{REGL.piquant=+e.target.value;garde()};
$('rBavard').onchange=e=>{REGL.bavard=+e.target.value;garde()};
$('rMiroir').onchange=e=>{REGL.miroir=+e.target.value;garde()};
$('rRythme').onchange=e=>{REGL.rythme=+e.target.value;garde();if(!REGL.rythme&&chg)oteCh(false);prochainChg=0};
$('rFarces').onchange=e=>{REGL.farces=+e.target.value;garde();sac=[]};
$('rCadre').onchange=e=>{REGL.cadre=+e.target.value;garde();document.body.classList.toggle('nu',!REGL.cadre);taille()};
$('bPlein').onclick=()=>{plein();fermeCarnet()};
$('bFarce').onclick=()=>{fermeCarnet();const id=suivantCh();if(id){poseCh(id);prochainChg=temps}};
$('bZero').onclick=()=>{scores={j:{},t:Date.now()};mem.ecrit('scores',scores);ouvreCarnet()};
function plein(){if(CADRE)return;const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}

/* ================= le départ ================= */
const image=s=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error(s));i.src=s});
async function charge(){
  document.body.classList.toggle('nu',!REGL.cadre);
  const[toileI,tete,yeux,acc]=await Promise.all([image('img/toile.webp'),image('img/tete.webp'),image('img/yeux.webp'),ACC&&Object.keys(ACC).length?image('img/accessoires.webp').catch(()=>null):null]);
  R=RENDU.cree(toile,RIG,{toile:toileI,tete,yeux,acc});
  if(!R){dit({b:'Ce navigateur ne sait pas animer le tableau.',s:'Essayez avec Chrome.'},9);return}
  const cadre=R.cadre;R.cadre=(l,h,d)=>{R.cadre0=cadre(l,h,d);return R.cadre0};taille();
  toile.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),1500)});
  elMouche=document.createElement('i');elMouche.id='mouche';elMouche.hidden=true;calques.append(elMouche);
  H.louche=1;H.pose=1;H.calme=1;                                 // avant qu'on l'accroche : la pose du tableau, telle que Bronzino l'a peinte
  requestAnimationFrame(boucle);setInterval(regie,250)}
async function accrocher(avecMicro){
  SON.init();SON.regle(REGL.son);plein();$('accueil').hidden=true;document.documentElement.classList.add('tv-vivant');
  if(avecMicro!==undefined){REGL.micro=avecMicro?1:0;REGL.invites=$('aInvites').value.trim();garde()}
  if(REGL.camera){const ok=await VISION.demarre();if(!ok){REGL.camera=0;garde()}}
  if(REGL.micro){const ok=await OREILLES.demarre();if(!ok){REGL.micro=0;garde();dit({b:'Je n’ai pas accès au micro.',s:'On peut le rallumer dans les réglages.'},3,{long:1})}}
  delete H.louche;delete H.pose;delete H.calme;presence.touche=temps;presence.absentDepuis=temps;
  setTimeout(()=>{cligne();geste('sourit',2)},700);SON.ding()}
$('bAvec').onclick=()=>accrocher(true);$('bSans').onclick=()=>accrocher(false);$('bAccroche').onclick=()=>accrocher();
if(REGL.micro!==null){$('choixCam').hidden=true;$('reprise').hidden=false}
if(CADRE)$('noteAccueil').textContent='Touchez le cartel doré, en bas, pour le classement et les réglages.';
charge().then(()=>{if(ESSAI){$('accueil').hidden=true;document.documentElement.classList.add('tv-vivant');delete H.louche;delete H.pose;delete H.calme}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dernierDessin=performance.now()});
const API=window.TABLEAU=window.__tv={HUM,apres,surRegie,GESTES,parle,libre,pioche,alea,maintenant,VITE,mem,garde,marque,calques,reveille,classe,get bulle(){return bulle.hidden?'':bTexte.textContent},get dort(){return etat.dort},get occupe(){return!signature.hidden||!carnet.hidden||!$('accueil').hidden},get parleJusqu(){return parole.cache},get attente(){return attenteRegard},E,H,G,REGL,OBJ,CH,geste,dit,poseCh,oteCh,montre,lacheMouche,presence,etat,get chg(){return chg},get scene(){return nomScene},get mouche(){return mouche},get cartel(){return cTexte.textContent},visibleCh,get R(){return R},get temps(){return temps},avance(s){for(let i=0;i<s*30;i++)calcule(1/30);R.dessine(E)},scores:()=>scores,touche,signe,finSigne};
})();
