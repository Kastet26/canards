/* Vaisseau en détresse : le déroulé de la partie, sur l'écran projeté au sol, ou au mur et sur une télé (MUR : pas de rappel retourné).
   Chaque téléphone est un poste du vaisseau (machines, boucliers, pilotage, radar…) avec ses commandes, et reçoit des ordres à crier :
   la commande demandée est presque toujours sur le téléphone d'un autre. Chaque ordre fait arriver une menace sur le vaisseau, cerclée de la
   couleur de celui qui doit le crier : exécuté à temps, elle est détruite ; trop tard, elle frappe la coque. Assez d'ordres réussis et le saut
   hyperspatial est prêt : tout le monde garde le doigt sur son levier. Cinq secteurs, des alertes pour tout l'équipage (météores, pirates, éruption).
   Tout tourne seul, sans personne à l'ordinateur ; on peut arriver ou partir en cours de partie. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const now=()=>performance.now()/1000,V=VAISSEAU,PO=V.POSTES,SE=V.SECTEURS,NS=V.NS;
const OX='Oxanium,"Arial Black",Impact,sans-serif',BA='Barlow,"Arial Narrow",system-ui,sans-serif',EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('vs_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('vs_code',code)}
const NMAX=12,BRIEF1=14,BRIEF=8,HYPER=6.4,BOUM=22,FIN=18,ORDRES=[6,7,8,9,10];
const REGL=[['Tranquille',1.3],['Normal',1],['Infernal',.8]];let regl=clamp(+(ls('vs_regl')??1)|0,0,2);
/* les alertes : [annonce, action, résultat] en secondes */
const DUR={meteores:[3.5,9,4],pirates:[5,7,4],eruption:[7.5,2.6,4]};
const AL_TXT={meteores:{ti:'PLUIE DE MÉTÉORES',tx:'Secouez vos téléphones pour faire tourner le bouclier !',bas:'Secouez vos téléphones !',col:'#5cc8ff'},
  pirates:{ti:'PATROUILLE PIRATE',tx:'Plus un geste, plus un bruit : ils ne doivent rien remarquer.',bas:'Plus un geste !',col:'#ff5a4a'},
  eruption:{ti:'ÉRUPTION SOLAIRE',tx:'Retournez vos téléphones, écran vers le sol, avant le passage du feu !',bas:'Écrans vers le sol !',col:'#ffb02e'}};

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,relaisOk=-1,complet=false;
const G={sect:0,pv:1,pvMax:1,charge:0,cible:1,ord:new Map(),ctl:new Map(),nc:0,no:0,al:null,alertes:[],dejaAl:[],record:+(ls('vs_record')||0),nouveauRecord:false,gage:null,victime:null,gagne:false,msg:null,tenu:0,choc:0,passe:false,rates:0,reussis:0,vide:0};
const actifs=()=>[...J.values()];
function nouveau(id,n){return{id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,amp:0,av:0,face:0,cap:0,poste:-1,pan:[],pv:0,o:null,oAtt:0,nbO:0,ok:0,fait:0,rate:0,lent:0,chauffe:0,tChauffe:0,bloque:0,tenu:false,pret:false,cache:false,tapeV:0,touche:0,fb:0,ft:'',envoye:0,exp:0,expN:0,bouge:0,pris:false}}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Matelot';
function couleurLibre(c,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function posteLibre(){const pris=new Set(actifs().map(p=>p.poste));for(const i of[0,1,2,3])if(!pris.has(i))return i;const L=PO.map((_,i)=>i).filter(i=>!pris.has(i));return L.length?hasard(L):Math.random()*PO.length|0}
const enMission=()=>ph==='brief'||ph==='jeu'||ph==='saut'||ph==='hyper';
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){complet=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'att',ti:'L’équipage est au complet',tx:'Douze postes au plus. Tu embarqueras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n));p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.touche(J.size);
    if(ph==='attente'&&departA&&departA-T<8)departA=T+8;
    if(enMission()){p.poste=posteLibre();donne(p);p.oAtt=T+3.5}}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  p.cap=m.cap|0;p.amp=clamp(+m.a||0,0,1);p.face=m.f|0;let change=false;
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;const a=x[2],b=x[3];
    if(a==='L')p.tenu=!!b;else if(a==='P')p.pret=true;else if(a==='C')p.cache=!!b;else if(a==='T')p.tapeV=Math.min(1,p.tapeV+.3);else if(a==='M')p.touche=T;
    else if(typeof a==='number'&&x[1]===p.pv)action(p,a,b,T)}
  if(change||T-p.envoye>.7)envoie(p)}
/* ce que voit un téléphone */
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),n=J.size,m={ph:'att',e:+T.toFixed(2),ack:p.ack,co:p.c,fb:p.fb,ft:p.ft};
  const poste=()=>{m.po=p.poste;m.pv=p.pv;m.pan=p.pan.map(id=>{const k=G.ctl.get(id);return V.fiche(id,k.d,k.v)});m.q=Math.round(100*clamp(G.pv/G.pvMax,0,1));m.s=Math.round(100*clamp(G.charge/G.cible,0,1));m.n=G.sect+1};
  if(ph==='attente'){m.ti='Bienvenue à bord, '+p.n+' !';m.tx=departA?'Décollage dans '+Math.max(1,Math.ceil(departA-T))+' s.':'Décollage imminent.';m.np=n;m.pr=p.pret?1:0;m.npr=actifs().filter(q=>q.pret).length}
  else if(p.poste<0||!p.pan.length){m.ti='Tu embarques au prochain secteur';m.tx='Regarde la grande image en attendant.'}
  else if(ph==='brief'){m.ph='brief';poste();m.sec=SE[G.sect].nom;m.r=+Math.max(0,(G.sect?BRIEF:BRIEF1)-(T-t0)).toFixed(1)}
  else if(ph==='jeu'&&G.al){const a=G.al,D=DUR[a.type];m.ph='al';m.al={t:a.type,e:a.e,r:+Math.max(0,a.e===0?D[0]-(T-a.t0):a.e===1?D[1]-(T-a.t1):0).toFixed(1),j:+a.j.toFixed(2),ok:a.ok?1:0,pr:p.pris?1:0}}
  else if(ph==='jeu'){m.ph='jeu';poste();m.o=p.o?{k:p.o.k,x:p.o.x,r:+Math.max(0,p.o.fin-T).toFixed(2),d:+p.o.d.toFixed(2)}:null;m.bl=+Math.max(0,p.bloque-T).toFixed(1)}
  else if(ph==='saut'){m.ph='saut';m.te=p.tenu?1:0;m.nt=actifs().filter(q=>q.tenu).length;m.np=n}
  else if(ph==='hyper'){m.ph='hyper';m.ti='Saut hyperspatial !';m.tx='Accrochez-vous.'}
  else if(ph==='boum'){m.ti='Vaisseau détruit';m.tx=G.victime===p?'Regarde la grande image : tu as un gage.':'Regarde la grande image : il y a un gage.'}
  else{m.ti=G.gagne?'Sauvés !':'Fin de la mission';m.tx='Ordres bien criés : '+p.ok+'. Commandes exécutées : '+p.fait+'. Ordres perdus : '+p.rate+'. Garde cette page ouverte, ça repart tout seul.'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
const signale=(p,t)=>{p.fb++;p.ft=t;envoie(p)};

/* ---------- postes, commandes, ordres ---------- */
function donne(p){for(const id of p.pan)G.ctl.delete(id);p.pan=[];p.pv++;const n=J.size,k=n<=2?6:n<=5?5:4,L=PO[p.poste].cmd.map((_,i)=>i).sort(()=>Math.random()-.5).slice(0,k).sort((a,b)=>a-b);
  for(const i of L){const d=PO[p.poste].cmd[i],id=++G.nc,t=d[1],v=t==='b'?0:t==='i'?(Math.random()<.5?1:0):t==='n'?d[2]+(Math.random()*(d[3]-d[2]+1)|0):Math.random()*d[2].length|0;G.ctl.set(id,{id,p:p.id,d,v});p.pan.push(id)}}
function annule(o){G.ord.delete(o.k);const g=J.get(o.p);if(g&&g.o===o){g.o=null;g.oAtt=now()+.6}}
function videOrdres(){for(const o of G.ord.values()){const g=J.get(o.p);if(g)g.o=null}G.ord.clear()}
function nouvelOrdre(p,T){const pris=new Set([...G.ord.values()].map(o=>o.c)),n=J.size,C=[...G.ctl.values()].filter(k=>!pris.has(k.id)&&J.has(k.p));if(!C.length)return;
  const soi=C.filter(k=>k.p===p.id),aut=C.filter(k=>k.p!==p.id);let L=aut.length&&Math.random()>=(n===2?.2:.1)?aut:soi.length?soi:aut;
  /* on charge d'abord les postes les moins sollicités */
  const ch=new Map();for(const o of G.ord.values()){const k=G.ctl.get(o.c);if(k)ch.set(k.p,(ch.get(k.p)||0)+1)}const mn=Math.min(...L.map(k=>ch.get(k.p)||0));L=L.filter(k=>(ch.get(k.p)||0)===mn);
  const k=hasard(L),d=k.d,t=d[1];let v=1;if(t==='i')v=1-k.v;else if(t==='n'){do v=d[2]+(Math.random()*(d[3]-d[2]+1)|0);while(v===k.v)}else if(t==='s'){do v=Math.random()*d[2].length|0;while(v===k.v)}
  const x=V.ordre(d,v),dur=SE[G.sect].temps*REGL[regl][1]*(1+.04*Math.max(0,x.split(' ').length-4))*(p.nbO<1&&G.sect===0?1.4:1)*(n<2?.8:1);
  /* la menace vise un point de la coque libre de voisines */
  /* elle part d'un bord, le plus loin possible des autres (à plus de six, certaines partent d'un peu plus près), et vise un point libre de la coque */
  const vol=[...SCENE.MEN.values()].filter(m=>m.etat==='vol'),bord=SCENE.LW/2;let best=null,bs=-9;
  for(let i=0;i<24;i++){const cote=Math.random()<.5?-1:1,ty=rnd(-2.55,2.05),sy=clamp(ty+rnd(-2.6,2.6),-3.2,2.7),sx=cote*(bord+.35-(vol.length>=6&&i%2?1.5:0));let s=9;
    for(const m of vol){s=Math.min(s,Math.hypot(m.x-sx,m.y-sy));if(m.cote===cote&&Math.abs(m.ty-ty)<.45)s-=1.2}if(s>bs){bs=s;best=[cote,ty,sx,sy]}}
  const o={k:++G.no,p:p.id,c:k.id,v,x,t0:T,d:dur,fin:T+dur};G.ord.set(o.k,o);p.o=o;p.nbO++;SCENE.menace(o.k,{t0:T,d:dur,cote:best[0],ty:best[1],sx:best[2],sy:best[3],coul:COULEURS[p.c][1]});envoie(p)}
function action(p,id,val,T){const k=G.ctl.get(id);if(!k||k.p!==p.id||ph!=='jeu'||G.al||T<p.bloque)return;const t=k.d[1];
  if(t==='i')val=val?1:0;else if(t==='n')val=clamp(val|0,k.d[2],k.d[3]);else if(t==='s')val=clamp(val|0,0,k.d[2].length-1);else val=1;if(t!=='b'){if(k.v===val)return;k.v=val}
  let o=null;for(const q of G.ord.values())if(q.c===id&&(t==='b'||q.v===val)){o=q;break}
  if(o)reussi(o,p,T);else{/* geste inutile : à force de tripoter au hasard, le poste surchauffe */p.chauffe++;p.tChauffe=T;if(p.chauffe>=4){p.chauffe=0;p.bloque=T+4;signale(p,'chauffe')}}}
function reussi(o,q,T){G.ord.delete(o.k);const g=J.get(o.p);if(g){g.o=null;g.oAtt=T+1.2;g.ok++;signale(g,'ok')}q.fait++;if(q!==g)signale(q,'fait');G.charge++;G.reussis++;SCENE.tir(o.k);SONS.tir();if(G.charge>=G.cible)pretSaut()}
function rate(o,T){G.ord.delete(o.k);const g=J.get(o.p);if(g){g.o=null;g.oAtt=T+1.8;g.rate++;signale(g,'rate')}const k=G.ctl.get(o.c),q=k&&J.get(k.p);if(q)q.lent++;G.rates++;SCENE.impact(o.k);SONS.impact();degat(1,T)}
function degat(n,T){G.pv-=n;G.choc=T;if(G.pv<=0&&enMission())detruit()}
function depart(p){J.delete(p.id);for(const o of[...G.ord.values()]){const k=G.ctl.get(o.c);if(o.p===p.id||!k||k.p===p.id){SCENE.ote(o.k);annule(o)}}for(const id of p.pan)G.ctl.delete(id);tous()}

/* ---------- déroulé ---------- */
function phase(n){ph=n;t0=now();tous()}
function mission(){const n=Math.max(1,J.size);G.sect=0;G.pvMax=2*n+5;G.pv=G.pvMax;G.gagne=false;G.nouveauRecord=false;G.dejaAl=[];G.rates=G.reussis=0;G.gage=null;G.ctl.clear();videOrdres();
  for(const p of J.values()){p.ok=p.fait=p.rate=p.lent=p.nbO=0;p.poste=-1;p.pan=[];p.pret=false;p.bloque=0;p.chauffe=0}for(const p of actifs().sort(()=>Math.random()-.5))p.poste=posteLibre();
  SCENE.neuf();SCENE.cadre('jeu');SCENE.secteur(0,true);brief()}
function brief(){const n=Math.max(1.5,J.size),S=SE[G.sect];SCENE.cadre('brief');G.charge=0;G.cible=Math.round(n*ORDRES[G.sect]);G.al=null;G.passe=false;G.msg=null;
  G.alertes=S.alertes.map((type,i,L)=>({type,a:L.length>1?[.33,.68][i]:.5}));for(const p of J.values()){if(p.poste<0)p.poste=posteLibre();donne(p);p.o=null;p.tenu=false}SONS.alerte();phase('brief')}
function demarre(){const T=now();SCENE.cadre('jeu');for(const p of J.values())p.oAtt=T+rnd(.4,2.6);phase('jeu')}
function lanceAlerte(type,T){if(type==='hasard'){const L=['meteores','pirates','eruption'].filter(a=>!G.dejaAl.includes(a));type=hasard(L.length?L:['meteores','pirates','eruption'])}G.dejaAl.push(type);videOrdres();SCENE.pulse();
  G.al={type,t0:T,t1:0,t2:0,e:0,j:0,niv:0,pris:0,ok:false,dern:'',tPris:0};for(const p of J.values()){p.pris=false;p.bouge=0;p.exp=p.expN=0;p.cache=false;p.tapeV=0;p.touche=0}if(type==='pirates')SCENE.coupPirate(Math.random()<.5?-1:1);SONS.alerte();tous()}
function finAlerte(ok,T){const a=G.al;a.e=2;a.t2=T;a.ok=ok;if(ok)SONS.ok();else if(a.type==='meteores'){SCENE.grele(2);SONS.impact();degat(2,T)}if(ph==='jeu')tous()}
function tickAlerte(T,dt){const a=G.al,D=DUR[a.type];
  if(a.e===0&&T-a.t0>=D[0]){a.e=1;a.t1=T;tous()}
  if(a.e===1){const u=(T-a.t1)/D[1];
    if(a.type==='meteores'){let s=0,n=0;for(const p of J.values()){n++;s+=Math.max(p.av,p.tapeV)}a.niv=n?s/n:0;a.j=Math.min(1,a.j+dt*a.niv*.4);if(a.j>=1)finAlerte(true,T);else if(u>=1)finAlerte(false,T)}
    else if(a.type==='pirates'){for(const p of J.values()){if(p.pris)continue;if(p.av>.2||T-p.touche<.5)p.bouge+=dt;else p.bouge=Math.max(0,p.bouge-dt*.5);
        if(p.bouge>.3&&a.pris<3&&T-a.t1>.7){p.pris=true;a.pris++;a.dern=p.n;a.tPris=T;SCENE.tirPirate();SONS.repere();SONS.impact();signale(p,'pris');degat(1,T);if(ph!=='jeu')return}}if(u>=1)finAlerte(a.pris===0,T)}
    else if(u>=1){let n=0;for(const p of J.values())if(p.expN<=0||p.exp/p.expN>.45){if(n<3){p.pris=true;n++;signale(p,'grille')}}a.pris=n;if(n){SCENE.grele(n);SONS.impact();degat(n,T)}if(ph==='jeu')finAlerte(n===0,T)}
    else for(const p of J.values()){p.expN+=dt;if(!(p.face===1||p.cache))p.exp+=dt}}
  if(a.e===2&&T-a.t2>=D[2]&&ph==='jeu'){G.al=null;for(const p of J.values())p.oAtt=T+rnd(.5,2.2);tous()}}
function pretSaut(){videOrdres();SCENE.cadre('saut');SCENE.pulse();G.tenu=0;for(const p of J.values())p.tenu=false;SONS.pret();phase('saut')}
function hyper(){G.passe=false;SCENE.cadre('jeu');SCENE.saut(now());SONS.saut();phase('hyper')}
function detruit(){videOrdres();G.al=null;SCENE.oteTout();SCENE.detruit(now());SONS.boum();const L=actifs().filter(p=>p.rate+p.lent>0).sort((a,b)=>(b.rate+b.lent)-(a.rate+a.lent)||Math.random()-.5);G.victime=L[0]||hasard(actifs())||null;
  let g;do g=hasard(V.GAGES);while(V.GAGES.length>1&&g===G.gage);G.gage=g;if(G.sect>G.record){G.record=G.sect;ls('vs_record',G.record);G.nouveauRecord=G.sect>0}phase('boum')}
function victoire(){G.gagne=true;G.nouveauRecord=G.record<NS;G.record=NS;ls('vs_record',NS);SONS.victoire();confettis();phase('fin')}
function accueil(){SCENE.neuf();SCENE.cadre('attente');SCENE.secteur(0);G.ctl.clear();videOrdres();G.al=null;for(const p of J.values()){p.pan=[];p.poste=-1;p.pret=false;p.o=null}departA=J.size?now()+8:0;phase('attente')}
let derTic=-1;
function tick(dt){const T=now();for(const p of actifs()){p.av+=((T-p.vu<1.3?p.amp:0)-p.av)*Math.min(1,dt*12);p.tapeV=Math.max(0,p.tapeV-dt*1.1);if(T-p.tChauffe>2.5&&p.chauffe>0){p.chauffe--;p.tChauffe=T}if(T-p.vu>8)depart(p)}complet=J.size>=NMAX;
  if(!J.size&&ph!=='attente'&&!window.__banc){if(!G.vide)G.vide=T;if(T-G.vide>15){G.vide=0;accueil()}}else G.vide=0;
  if(ph==='attente'){const L=actifs(),n=L.length;if(!n)departA=0;else{if(!departA)departA=T+(n>1?25:40);if(n>1&&departA-T>30)departA=T+30;if(n>1&&L.every(p=>p.pret)&&departA-T>3)departA=T+3;
      const r=Math.ceil(departA-T);if(r!==derTic&&r<=5&&r>0){derTic=r;SONS.tic(r===1)}if(T>=departA)mission()}}
  else if(ph==='brief'){if(T-t0>(G.sect?BRIEF:BRIEF1))demarre()}
  else if(ph==='jeu'){
    if(G.al)tickAlerte(T,dt);
    else{for(const o of[...G.ord.values()])if(T>=o.fin){rate(o,T);if(ph!=='jeu')return}
      for(const p of J.values())if(!p.o&&p.pan.length&&T>=p.oAtt)nouvelOrdre(p,T);
      if(G.alertes.length&&G.charge/G.cible>=G.alertes[0].a)lanceAlerte(G.alertes.shift().type,T)}}
  else if(ph==='saut'){const L=actifs(),n=L.filter(p=>p.tenu).length;if(L.length&&n===L.length)G.tenu+=dt;else G.tenu=Math.max(0,G.tenu-dt*2);if(G.tenu>=1.3||T-t0>20)hyper()}
  else if(ph==='hyper'){if(!G.passe&&T-t0>2.4){G.passe=true;G.sect++;SCENE.secteur(G.sect,true);G.pv=Math.min(G.pvMax,G.pv+Math.ceil(G.pvMax*.3));SCENE.repare(.65)}if(T-t0>HYPER){if(G.sect>=NS)victoire();else brief()}}
  else if(ph==='boum'){if(T-t0>BOUM)phase('fin')}
  else if(ph==='fin'){if(T-t0>FIN)accueil()}
  const k=enMission()?clamp(G.pv/G.pvMax,0,1):1;SONS.ambiance(dt,{actif:enMission(),puiss:SCENE.E.puiss/1.6,danger:enMission()&&ph!=='hyper'&&k<.5?1-k*2:0})}
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- textes et jauges par-dessus le décor ---------- */
const hud=$('hud'),c=hud.getContext('2d');let qrUrl=null,qrCv=null;
function taille(){SCENE.taille(innerWidth,innerHeight);hud.width=innerWidth;hud.height=innerHeight}addEventListener('resize',taille);
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#06101c';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}
function ecrit(s,x,y,z,col,max,f=OX,al='center'){const g=f===OX?'700 ':'600 ';c.font=g+z+'px '+f;if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font=g+z+'px '+f}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);return z}
/* coupe un texte en lignes de largeur voisine, à la mesure du panneau */
function coupe(s,max,z){c.font='600 '+z+'px '+BA;s=String(s);const lg=x=>c.measureText(x).width,tot=lg(s),nb=Math.ceil(tot/max),cible=Math.min(max,tot/nb*1.12),L=[];let l='';
  if(nb===2){/* deux lignes : on coupe de préférence entre deux phrases */let mieux=null;for(const m of s.matchAll(/[.!?…] /g)){const a=s.slice(0,m.index+1),b=s.slice(m.index+2),v=Math.max(lg(a),lg(b));if(v<=max&&(!mieux||v<mieux[0]))mieux=[v,a,b]}if(mieux)return[mieux[1],mieux[2]]}for(const m of s.split(' ')){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>cible){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
function lignes(s,n){const L=[];let l='';for(const m of String(s).split(' ')){if(l&&(l+' '+m).length>n){L.push(l);l=m}else l=l?l+' '+m:m}if(l)L.push(l);return L}
/* panneau de verre sombre à coins coupés */
function verre(x,y,w,h,col='#5cc8ff',a=.9){const k=Math.min(w,h)*.1,H=hud.height;c.beginPath();c.moveTo(x+k,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-k);c.lineTo(x+w-k,y+h);c.lineTo(x,y+h);c.lineTo(x,y+k);c.closePath();c.fillStyle='rgba(4,9,18,'+a+')';c.fill();c.lineWidth=Math.max(1.5,H*.0026);c.strokeStyle=col;c.globalAlpha*=.7;c.stroke();c.globalAlpha/=.7;c.fillStyle=col;c.fillRect(x+k,y,w*.16,Math.max(3,H*.007));c.fillRect(x+w-w*.16-k,y+h-Math.max(3,H*.007),w*.16,Math.max(3,H*.007))}
function jauge(x,y,w,h,k,col,n=16){const p=w/n,e=p*.72;for(let i=0;i<n;i++){const v=clamp(k*n-i,0,1);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+i*p,y,e,h);if(v>0){c.fillStyle=col;c.globalAlpha*=.35+.65*v;c.fillRect(x+i*p,y,e,h);c.globalAlpha/=.35+.65*v}}}
/* grand panneau du haut (titre, lignes), rappel retourné en bas pour ceux d'en face */
function panneau(titre,lg,rappel,o={}){const W=hud.width,H=hud.height,w=Math.min(W*.96,H*1.6),col=o.col||'#5cc8ff',zt=H*(o.zt||.082),zl=H*.045,L=lg.filter(Boolean).flatMap(l=>coupe(l,w*.92,zl)),h=H*.035+zt*1.22+L.length*zl*1.26+(o.emo?H*.115:0)+(o.k!==undefined?H*.012:0),e=clamp((now()-(o.depuis??t0)-(o.apres||0))*3,0,1);if(e<=0)return 0;
  c.save();c.globalAlpha=e;const x0=(W-w)/2,y0=H*.016;verre(x0,y0,w,h,col);let y=y0+H*.022;if(o.emo){c.font=H*.095+'px '+EMO;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(o.emo,W/2,y+H*.055);y+=H*.115}
  ecrit(titre,W/2,y+zt*.55,zt,col,w*.92);y+=zt*1.2;L.forEach((l,i)=>ecrit(l,W/2,y+zl*(.5+i*1.26),zl,'#eef6ff',w*.94,BA));
  if(o.k!==undefined){c.fillStyle='rgba(255,255,255,.14)';c.fillRect(x0+w*.1,y0+h-H*.012,w*.8,H*.006);c.fillStyle=col;c.fillRect(x0+w*.1,y0+h-H*.012,w*.8*clamp(o.k,0,1),H*.006)}
  if(rappel&&!MUR){const h2=H*.092,w2=w*.72;c.translate(W/2,H-h2/2-H*.016);c.rotate(PI);verre(-w2/2,-h2/2,w2,h2,col);ecrit(rappel,0,H*.004,H*.054,col,w2*.92)}c.restore();return y0+h}
/* pendant la partie : secteur, coque et charge du saut, en haut ; rappel des jauges en bas */
function bandeau(T){const W=hud.width,H=hud.height,w=Math.min(W*.96,H*1.6),h=H*.132,x0=(W-w)/2,y0=H*.016,k=clamp(G.pv/G.pvMax,0,1),s=clamp(G.charge/G.cible,0,1),colC=k>.5?'#48e08a':k>.25?'#ffb02e':'#ff4a3a',alerte=k<=.25&&T%1<.5;
  verre(x0,y0,w,h,alerte?'#ff4a3a':'#5cc8ff');const xg=x0+w*.045,f=G.msg&&T-G.msg.t<2.6;
  ecrit('SECTEUR '+(G.sect+1)+' / '+NS,xg,y0+h*.28,H*.033,'#5cc8ff',w*.4,OX,'left');ecrit(f?G.msg.x:SE[G.sect].nom.toUpperCase(),xg,y0+h*.66,H*.056,f?'#ff6a5a':'#fff',w*.43,OX,'left');
  const xj=x0+w*.6,wj=w*.255,hj=h*.2;ecrit('COQUE',xj-w*.015,y0+h*.3,H*.031,colC,0,OX,'right');jauge(xj,y0+h*.3-hj/2,wj,hj,k,colC);ecrit(Math.round(k*100)+' %',x0+w*.965,y0+h*.3,H*.036,colC,0,OX,'right');
  ecrit('SAUT',xj-w*.015,y0+h*.7,H*.031,'#5cc8ff',0,OX,'right');jauge(xj,y0+h*.7-hj/2,wj,hj,s,'#5cc8ff');ecrit(Math.round(s*100)+' %',x0+w*.965,y0+h*.7,H*.036,'#5cc8ff',0,OX,'right');
  if(MUR)return; // au mur, les jauges du haut suffisent
  const h2=H*.08,w2=w*.62;c.save();c.translate(W/2,H-h2/2-H*.016);c.rotate(PI);verre(-w2/2,-h2/2,w2,h2,alerte?'#ff4a3a':'#5cc8ff');ecrit('COQUE '+Math.round(k*100)+' %',-w2*.04,H*.003,H*.044,colC,w2*.42,OX,'right');ecrit('SAUT '+Math.round(s*100)+' %',w2*.04,H*.003,H*.044,'#5cc8ff',w2*.42,OX,'left');c.restore()}
/* chaque menace porte l'anneau et le prénom de celui qui doit crier l'ordre */
/* le noir ne se voit pas sur le ciel : son anneau est noir liseré de blanc, son prénom en blanc */
const NOIR=COULEURS.findIndex(x=>x[0]==='Noir'),CLAIR='#f4f1ea';
function anneaux(T){const H=hud.height;for(const m of SCENE.MEN.values()){if(m.etat!=='vol')continue;const o=G.ord.get(m.k),p=o&&J.get(o.p);if(!p)continue;const[x,y]=SCENE.xy(m.x,m.y),r=(m.ray+.3)*SCENE.PXU,u=m.u,col=COULEURS[p.c][1],press=u>.72&&T*4%1<.5;
    c.lineWidth=H*.0075;c.strokeStyle='rgba(4,9,18,.55)';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.lineCap='round';if(p.c===NOIR){c.lineWidth=H*.0125;c.strokeStyle=CLAIR;c.beginPath();c.arc(x,y,r,-PI/2,-PI/2+TAU*(1-u));c.stroke();c.lineWidth=H*.0065}c.strokeStyle=press?'#fff':p.c===NOIR?'#17171d':col;c.beginPath();c.arc(x,y,r,-PI/2,-PI/2+TAU*(1-u));c.stroke();c.lineCap='butt';
    const z=H*.031;c.font='600 '+z+'px '+BA;const w=c.measureText(p.n).width+z*.9,yy=y+r+z*.95,xe=clamp(x,w/2+H*.008,hud.width-w/2-H*.008);c.fillStyle='rgba(4,9,18,.8)';c.beginPath();c.roundRect(xe-w/2,yy-z*.62,w,z*1.24,z*.3);c.fill();if(p.c===NOIR){c.lineWidth=H*.002;c.strokeStyle=CLAIR;c.stroke()}ecrit(p.n,xe,yy+z*.04,z,p.c===NOIR?CLAIR:col,0,BA)}}
/* autour du vaisseau : l'anneau du saut. Pendant la partie il se remplit ; au moment du saut, chacun y allume son segment. */
function anneauSaut(T){const H=hud.height,[x,y]=SCENE.xy(SCENE.E.nx,SCENE.E.ny),r=3.08*SCENE.E.ns*SCENE.PXU;
  if(ph==='jeu'||ph==='brief'){const s=clamp(G.charge/G.cible,0,1);c.lineWidth=H*.004;c.strokeStyle='rgba(92,200,255,.16)';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();if(s>0){c.strokeStyle='rgba(92,200,255,.85)';c.lineWidth=H*.007;c.beginPath();c.arc(x,y,r,-PI/2,-PI/2+TAU*s);c.stroke()}}
  else if(ph==='saut'){const L=actifs().sort((a,b)=>a.arr-b.arr),n=L.length||1,g=n>1?.05:0;L.forEach((p,i)=>{const a0=-PI/2+TAU*i/n+g/2,a1=-PI/2+TAU*(i+1)/n-g/2,col=COULEURS[p.c][1];c.lineWidth=H*.02;c.strokeStyle='rgba(4,9,18,.6)';c.beginPath();c.arc(x,y,r,a0,a1);c.stroke();
      c.globalAlpha=p.tenu?1:.45+.3*Math.sin(T*7);if(p.c===NOIR){c.lineWidth=H*(p.tenu?.022:.01);c.strokeStyle=CLAIR;c.beginPath();c.arc(x,y,r,a0,a1);c.stroke()}c.lineWidth=H*(p.tenu?.016:.005);c.strokeStyle=p.c===NOIR?'#17171d':col;c.beginPath();c.arc(x,y,r,a0,a1);c.stroke();c.globalAlpha=1;
      const am=(a0+a1)/2,z=H*.03,tx=x+Math.cos(am)*(r+z*1.3),ty=y+Math.sin(am)*(r+z*1.3);c.font='600 '+z+'px '+BA;const w=c.measureText(p.n).width+z;c.fillStyle='rgba(4,9,18,.8)';c.beginPath();c.roundRect(tx-w/2,ty-z*.65,w,z*1.3,z*.3);c.fill();ecrit(p.n,tx,ty+z*.04,z,p.tenu||p.c===NOIR?'#fff':col,0,BA)})}}
/* l'accueil : QR code à gauche, équipage à côté, vaisseau à droite */
function ecranAccueil(T){const W=hud.width,H=hud.height,n=J.size,t=departA?Math.max(0,Math.ceil(departA-T)):0,large=W/H>1.25,L=actifs().sort((a,b)=>a.arr-b.arr);
  const bas=panneau('VAISSEAU EN DÉTRESSE',[!SONS.ac&&T%9<3?'Cliquez sur « Plein écran et son »':'Chaque téléphone devient un poste du vaisseau. Criez vos ordres : c’est un autre qui a la commande !'],n?(n>1?'Décollage dans '+t+' s':'Un équipier de plus ?'):'Scannez pour embarquer',{zt:.074});
  const ph_=H*.6,pw=large?Math.min(W*.5,H*.92):W*.56,x0=large?W*.045:W*.03,y0=bas+H*.03,q=qr(),qs=n?Math.min(ph_*.62,pw*.5):Math.min(ph_*.69,pw*.8);verre(x0,y0,pw,ph_,'#5cc8ff',.88);
  const qx=n?x0+pw*.05:x0+(pw-qs)/2,qy=y0+ph_*.15;ecrit('SCANNEZ POUR EMBARQUER',n?qx+qs/2:x0+pw/2,y0+ph_*.075,H*.034,'#5cc8ff',(n?qs:pw*.9),OX);
  c.fillStyle='#f2f7ff';c.beginPath();c.roundRect(qx-qs*.04,qy-qs*.04,qs*1.08,qs*1.08,qs*.03);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,qx,qy,qs,qs);c.imageSmoothingEnabled=true;
  ecrit(relaisOk<0?'Connexion au relais…':'Code '+code+' · sans compte ni application',n?qx+qs/2:x0+pw/2,qy+qs*1.04+H*.034,H*.028,'#cfe2f5',n?qs*1.1:pw*.9,BA);
  if(n){const lx=qx+qs*1.12,lw=x0+pw-lx-pw*.04,cols=L.length>6&&lw>H*.34?2:1,rg=Math.ceil(L.length/cols),z=Math.min(H*.036,ph_*.7/Math.max(6,rg)/1.5),cw=(lw-(cols-1)*z*.4)/cols;ecrit(n>1?'ÉQUIPAGE · '+n:'ÉQUIPAGE',lx+lw/2,y0+ph_*.075,H*.034,'#5cc8ff',lw,OX);
    /* au-delà de six, l'équipage se range sur deux colonnes ; « prêt » devient une coche */
    L.forEach((p,i)=>{const x=lx+(i/rg|0)*(cw+z*.4),y=qy+z*.8+(i%rg)*z*1.5,e=Math.min(1,(T-p.arr)*4);c.save();c.globalAlpha=e;c.fillStyle='rgba(255,255,255,.07)';c.beginPath();c.roundRect(x,y-z*.62,cw,z*1.24,z*.25);c.fill();c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(x+z*.75,y,z*.36,0,TAU);c.fill();if(p.c===NOIR){c.lineWidth=z*.07;c.strokeStyle=CLAIR;c.stroke()}ecrit(p.n,x+z*1.45,y+z*.05,z,'#fff',cw-z*(p.pret?(cols>1?2.5:3.2):1.8),BA,'left');
      if(p.pret){if(cols>1){c.strokeStyle='#48e08a';c.lineWidth=z*.16;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x+cw-z*.95,y);c.lineTo(x+cw-z*.7,y+z*.26);c.lineTo(x+cw-z*.3,y-z*.28);c.stroke()}else ecrit('PRÊT',x+cw-z*.4,y+z*.05,z*.62,'#48e08a',0,OX,'right')}c.restore()});
    ecrit(n<2?'Seul, on peut s’entraîner. À plusieurs, c’est le chaos !':complet?'Équipage au complet':'Tout le monde prêt ? Touchez « Prêt » pour décoller tout de suite',x0+pw/2,y0+ph_*.94,H*.026,'#9fb6cc',pw*.84,BA)}}
let conf=[];function confettis(){const H=hud.height;conf=[...Array(170)].map((_,i)=>({x:Math.random()*hud.width,y:-Math.random()*H,v:H*rnd(.12,.3),r:Math.random()*6,w:rnd(.7,1.4),c:COULEURS[i%9][1]}))}
function dessineConf(dt){const H=hud.height;for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;if(q.y>H+20)continue;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.007*q.w,-H*.012*q.w,H*.014*q.w,H*.024*q.w);c.restore()}}
const plur=(n,x)=>n+' '+x+(n>1?'s':'');
function textes(T,dt){const W=hud.width,H=hud.height;c.clearRect(0,0,W,H);
  /* éclair rouge sur les bords quand la coque encaisse */
  const ch=G.choc?Math.max(0,1-(T-G.choc)*1.6):0;if(ch>0&&enMission()){const g=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,Math.hypot(W,H)*.55);g.addColorStop(0,'rgba(255,40,20,0)');g.addColorStop(1,'rgba(255,40,20,'+ch*.5+')');c.fillStyle=g;c.fillRect(0,0,W,H)}
  if(ph==='attente')ecranAccueil(T);
  else if(ph==='brief'){const S=SE[G.sect],D=G.sect?BRIEF:BRIEF1;anneauSaut(T);
    panneau('SECTEUR '+(G.sect+1)+' / '+NS+' · '+S.nom.toUpperCase(),G.sect===0?['Un ordre s’affiche sur ton téléphone : crie-le ! La commande est sur le téléphone d’un autre.','Exécuté à temps, le rocher cerclé de ta couleur est pulvérisé. Trop tard, il frappe la coque.','Quand l’anneau est plein, on saute dans le secteur suivant.']:[S.txt,'Les commandes ont changé : regardez bien votre poste.'],'Regardez votre poste',{k:(T-t0)/D,zt:.066})}
  else if(ph==='jeu'){anneauSaut(T);anneaux(T);const a=G.al;
    if(a){const X=AL_TXT[a.type],D=DUR[a.type];let ti=X.ti,lg=[X.tx],k,bas=X.bas,col=X.col;
      if(a.e===0){k=1-(T-a.t0)/D[0];if(a.type==='eruption'){const r=Math.ceil(D[0]-(T-a.t0));ti='ÉRUPTION SOLAIRE DANS '+r+' S'}else if(a.type==='pirates'){lg=['Dans '+Math.ceil(D[0]-(T-a.t0))+' s : plus un geste, plus un bruit. Ils ne doivent rien remarquer.']}}
      else if(a.e===1){k=1-(T-a.t1)/D[1];if(a.type==='meteores'){lg=['Secouez, secouez ! Bouclier : '+Math.round(a.j*100)+' %'];k=a.j}else if(a.type==='pirates'){ti='CHUT…';lg=[a.pris&&T-a.tPris<2.5?a.dern+' a bougé ! Les pirates tirent.':'Plus un geste. Ils passent juste à côté.']}else{ti='ÉCRANS VERS LE SOL !';lg=['Ne regardez pas : le feu passe.']}}
      else{k=undefined;col=a.ok?'#48e08a':'#ff4a3a';if(a.type==='meteores'){ti=a.ok?'BOUCLIER TENU !':'LE BOUCLIER A CÉDÉ';lg=[a.ok?'Pas une égratignure. On reprend les ordres.':'Les météores ont touché la coque. On reprend les ordres.']}else if(a.type==='pirates'){ti=a.ok?'ILS N’ONT RIEN VU':'REPÉRÉS !';lg=[a.ok?'Des statues parfaites. On reprend les ordres.':plur(a.pris,'tir')+' dans la coque. On reprend les ordres.']}else{const L=actifs().filter(p=>p.pris).map(p=>p.n);ti=a.ok?'ÉCRANS SAUVÉS !':'ÉCRANS GRILLÉS';lg=[a.ok?'Tout le monde était à l’abri. On reprend les ordres.':(L.join(', ')||'Quelqu’un')+(L.length>1?' ont':' a')+' pris le feu en pleine face. On reprend les ordres.'];bas=a.ok?'Écrans sauvés !':'Écrans grillés'}}
      panneau(ti,lg,a.e===2?(a.ok?'Bien joué !':bas):bas,{col,k,zt:.076,depuis:a.t0})}
    else bandeau(T)}
  else if(ph==='saut'){anneauSaut(T);const L=actifs(),n=L.filter(p=>p.tenu).length;panneau('SAUT HYPERSPATIAL PRÊT',['Tout le monde garde le doigt sur son levier, en même temps !',n+' sur '+L.length+(n===L.length&&n?' : on y va !':' : il manque '+L.filter(p=>!p.tenu).map(p=>p.n).slice(0,4).join(', '))],'Doigt sur le levier !',{col:'#48e08a',k:G.tenu/1.3,zt:.074})}
  else if(ph==='hyper'){const t=T-t0;if(t>2.6)panneau(G.sect>=NS?'DERNIER SAUT RÉUSSI !':'SECTEUR TRAVERSÉ !',[G.sect>=NS?'La maison est droit devant.':'Coque réparée en vol. Prochain secteur : '+SE[G.sect].nom+'.'],'',{col:'#48e08a',apres:2.6,zt:.074})}
  else if(ph==='boum'){const g=G.gage,v=G.victime,seul=g[1].includes('{n}');panneau('VAISSEAU DÉTRUIT',[g[1].replace('{n}',v?v.n:'Le plus jeune'),'Vous avez tenu jusqu’au secteur '+(G.sect+1)+' sur '+NS+'.'],seul&&v?'Gage pour '+v.n:'Gage pour l’équipage',{emo:g[0],col:'#ff6a3c',apres:3.6,k:(T-t0-3.6)/(BOUM-3.6),zt:.074})}
  else if(ph==='fin'){if(G.gagne)dessineConf(dt);const L=actifs(),voix=[...L].sort((a,b)=>b.ok-a.ok)[0],main=[...L].sort((a,b)=>b.fait-a.fait)[0],lune=[...L].sort((a,b)=>(b.rate+b.lent)-(a.rate+a.lent))[0],tot=G.reussis+G.rates;
    panneau(G.gagne?'SAUVÉS !':'FIN DE LA MISSION',[G.gagne?'Les cinq secteurs traversés : l’équipage rentre à la maison.'+(G.nouveauRecord?' Première fois !':''):'Secteur atteint : '+(G.sect+1)+' sur '+NS+'. '+(G.nouveauRecord?'Nouveau record de la maison !':'Record de la maison : '+(G.record>=NS?'mission réussie':'secteur '+(G.record+1))+'.'),
      tot?plur(G.reussis,'ordre')+' exécuté'+(G.reussis>1?'s':'')+' sur '+tot+'.':'',[voix&&voix.ok?'Voix qui porte : '+voix.n:'',main&&main.fait?'Mains d’éclair : '+main.n:'',lune&&lune.rate+lune.lent&&L.length>1?'Dans la lune : '+lune.n:''].filter(Boolean).join('   ·   '),
      'Nouvelle mission dans '+Math.max(0,Math.ceil(FIN+8-(T-t0)))+' s. On peut encore scanner et embarquer.'],G.gagne?'Sauvés !':'Secteur '+(G.sect+1)+' sur '+NS,{col:G.gagne?'#48e08a':'#5cc8ff',zt:.074})}}

/* ---------- boucle ---------- */
let derT=now(),nImg=0,fin3D=1,lent=0;
/* ordinateur modeste : si l'image saccade, la 3D est calculée un peu moins finement */
function allege(d){if(d>.5)return;lent=d>.03?lent+1:Math.max(0,lent-2);if(lent>50&&fin3D>.5){lent=0;fin3D=Math.max(.5,fin3D-.17);SCENE.finesse(fin3D)}}
function image(){const T=now(),dt=clamp(T-derT,0,.1);if(!window.__banc)allege(T-derT);derT=T;tick(dt);nImg++;textes(T,dt);
  const k=enMission()?clamp(G.pv/G.pvMax,0,1):1,a=G.al,o={alarme:ph==='boum'?0:enMission()?clamp(1.15-k*1.6,0,1):0,panne:enMission()&&k<.3,tremble:enMission()&&k<.3?1:0};
  if(ph==='saut'){o.puiss=.8+.6*clamp(G.tenu/1.3,0,1);o.vit=.6}
  if(a&&ph==='jeu'){if(a.type==='meteores'){o.meteores=a.e===2?0:a.e===0?.4:1;o.bouclier=a.e===1?clamp(a.niv*2,0,1):a.e===2&&a.ok?1:.2}
    else if(a.type==='pirates'){const D=DUR.pirates;o.pirates=clamp((T-a.t0)/(D[0]+D[1]+D[2]*.6),0,1);o.repere=a.pris&&T-a.tPris<1.2;o.vit=.12;o.puiss=.12}
    else{const D=DUR.eruption;o.eruption=a.e===0?-2+Math.min(1,(T-a.t0)/D[0]):a.e===1?(T-a.t1)/D[1]:1+(T-a.t2)*.9;if(o.eruption>2)o.eruption=undefined}}
  SCENE.rendu(T,dt,o)}
function boucle(){if(!window.__pause)image();requestAnimationFrame(boucle)}
taille();relais();requestAnimationFrame(boucle);
Promise.all(['700 20px Oxanium','600 20px Barlow'].map(f=>document.fonts.load(f))).catch(()=>{});
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const majN=()=>$('niveau').textContent='Rythme : '+REGL[regl][0].toLowerCase();majN();$('niveau').onclick=()=>{regl=(regl+1)%3;ls('vs_regl',regl);majN()};
$('nouveau').onclick=()=>{code=gen();ls('vs_code',code);J.clear();accueil();departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>J.size,passe:'brief hyper boum fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,G,recoit,mission,brief,demarre,detruit,victoire,hyper,pretSaut,lanceAlerte,accueil,phase,image,tick,nouveau,donne,nouvelOrdre,action,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},avance(s){t0-=s;if(departA)departA-=s}};
}
