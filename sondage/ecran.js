/* Le sondage en or massif : le déroulé de l'émission, sur la télé ou au mur (au sol : la question est rappelée, retournée, en bas de l'image).
   Deux équipes, les Rubis et les Saphirs. À chaque manche, tout le monde répond d'abord en secret à un sondage sur son téléphone
   (jusqu'à trois réponses). Le tableau garde les réponses que plusieurs invités ont données : une réponse vaut autant de lingots que
   d'invités qui l'ont dite. Puis les équipes proposent à tour de rôle, par la voix d'un des leurs : une bonne réponse retourne son lingot,
   une mauvaise vaut un plomb, et au troisième plomb l'équipe a fini sa manche. Manche « lingot piégé » : la réponse n° 1 fait tout perdre.
   Finale « La minute d'or » : un mot chacun, sans se parler ; ceux qui ont écrit comme la majorité rapportent des lingots à leur équipe.
   Moins de six invités : le public de la régie (inventé) complète le sondage. Une équipe vide : la régie joue à sa place.
   Personne à l'ordinateur : les téléphones règlent, lancent et relancent ; la touche → passe l'étape en cours. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
let decal=0;const now=()=>performance.now()/1000+decal;
const doux=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rebond=x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const POL='px Oswald,"Arial Narrow",system-ui,sans-serif',TIT='px Limelight,Georgia,serif';
const OR='#ffc94d',ORC='#ffe9a8',BLANC='#ffffff',GRIS='#b8b0a0',PLOMB='#9aa0aa',NUIT='rgba(9,7,12,.86)';
const EQ=[{n:'Rubis',les:'Les Rubis',des:'des Rubis',c:'#ff3a55',f:'#3c0812'},{n:'Saphir',les:'Les Saphirs',des:'des Saphirs',c:'#4a94ff',f:'#081a44'}];
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('sg_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('sg_code',code)}

/* ---------- réglages ---------- */
const NMAX=12,NSOND=6,NECL=5,NLIG=6;
/* une manche = [piégée ?, multiplicateur] */
const DUREES=[['Courte',[[0,1],[1,2],[0,3]]],['Normale',[[0,1],[0,2],[1,2],[0,3]]],['Grande soirée',[[0,1],[0,1],[1,2],[0,2],[1,3],[0,3]]]];
const THEMES=[['Mélange','fs'],['Tout public','f'],['Soirée','s']];
const RYTHMES=[['Rapide',{s:30,p:20,e:12}],['Normal',{s:42,p:26,e:15}],['Tranquille',{s:60,p:36,e:20}]];
const REGL={d:clamp(+(ls('sg_duree')??1)|0,0,2),t:clamp(+(ls('sg_theme')??0)|0,0,2),r:clamp(+(ls('sg_rythme')??1)|0,0,2)};
const T_GEN=4.4,T_SUSP=2.3,T_BON=3.5,T_TOC=3.1,T_PIEGE=4.6,T_DEV=1.55,T_SCORES=6.5,T_FANN=8.5,T_FREV=7,T_FIN=50,ECL_PTS=6,BOT=.52;
const MULT=['','','Lingots doubles','Lingots triples'];

/* ---------- joueurs ---------- */
const J=new Map();let relaisOk=-1,complet=false;
const S={ph:'attente',t0:now(),T:1e9,n:0,cle:'0',d:{}};                                   // l'étape en cours
const P={plan:[],m:-1,sc:[0,0],gain:[0,0],pl:[0,0],Q:null,B:[],T:[],voix:[0,0],main:0,prop:null,perles:[],nb:0,ecl:null,ei:0,fin:null,parties:0};
const stats0=()=>({commun:0,seul:0,or:0,plomb:0,accord:0});
const tousJ=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),la=()=>tousJ().filter(p=>!p.abs),equipe=e=>la().filter(p=>p.eq===e);
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
function couleurLibre(c,id){const prises=new Set(tousJ().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const coul=p=>p.c===9?'#7d8496':COULEURS[p.c][1];
const plur=(n,m,ms)=>n+' '+(n>1?(ms||m+'s'):m),MAJ=t=>String(t).toLocaleUpperCase('fr');
const liste=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' et '+L[L.length-1];
/* qui a donné une réponse : les prénoms, puis le public de la régie */
function qui(b,max=4){const N=b.qui.filter(i=>i[0]!=='~').map(i=>J.get(i)?.n).filter(Boolean),pub=b.qui.length-N.length,L=N.slice(0,max);if(N.length>max){L.length=max-1;L.push((N.length-max+1)+' autres')}if(pub)L.push(N.length?plur(pub,'spectateur'):plur(pub,'spectateur')+' de la régie');return liste(L)}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){const v=tousJ().find(q=>q.abs);if(v)J.delete(v.id);else{complet=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'plein'}),{qos:0});return}}
    p={id:m.id,n:nettoieNom(m.n),c:0,cd:-1,eq:equipe(0).length<=equipe(1).length?0:1,vu:T,arr:T,cl:null,abs:false,envoye:0,sale:true,rep:[],fini:false,okT:0,prT:0,goT:0,rgT:0,eqT:0,ret:null,mes:[],st:stats0(),neuf:T};
    p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.joue('entree',.5);DECOR.eclair(EQ[p.eq].c,.3);
    /* on ne rejoue pas un geste fait avant d'arriver ici (page rechargée, partie précédente) */
    p.goT=m.go||0;p.rgT=(m.rg&&m.rg[2])||0;p.prT=(m.pr&&m.pr[1])||0;p.okT=0}
  if(cl)p.cl=cl;p.vu=T;p.abs=false;
  if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.sale=true}if(typeof m.n==='string'){const n=nettoieNom(m.n);if(n!==p.n){p.n=n;p.sale=true}}
  if(Array.isArray(m.eq)&&m.eq[1]>p.eqT){p.eqT=m.eq[1];if(S.ph==='attente'&&p.eq!==(m.eq[0]&1)){p.eq=m.eq[0]&1;SONS.joue('clac',.4);tous()}}
  if(Array.isArray(m.rg)&&m.rg[2]>p.rgT){p.rgT=m.rg[2];if(S.ph==='attente')regle(m.rg[0]|0,m.rg[1]|0)}
  if(m.go>p.goT){p.goT=m.go;if(S.ph==='attente')lance();else if(S.ph==='fin'){rejoue()}}
  if((S.ph==='sondage'||S.ph==='f_question')&&m.k===S.cle&&Array.isArray(m.rep)){const n=S.ph==='sondage'?3:1,R=m.rep.slice(0,n).map(MOTEUR.propre);if(R.join('|')!==p.rep.join('|')){p.rep=R}
    if(m.ok>p.okT&&R.some(Boolean)){p.okT=m.ok;if(!p.fini){p.fini=true;p.finiT=T;p.sale=true;SONS.joue('piece',.45)}}}
  if(S.ph==='tour'&&S.d.voix===p&&m.k===S.cle&&Array.isArray(m.pr)&&m.pr[1]>p.prT){p.prT=m.pr[1];propose(p,m.pr[0])}
  if(p.sale||T-p.envoye>.8)envoie(p)}
function regle(i,v){const k='dtr'[i];if(!k)return;REGL[k]=clamp(v,0,2);ls({d:'sg_duree',t:'sg_theme',r:'sg_rythme'}[k],REGL[k]);boutons();tous()}
const tous=()=>{for(const p of J.values())p.sale=true};
const reste=()=>Math.max(0,S.t0+S.T-now());
/* ce que chaque téléphone doit montrer */
function pour(p){const m={ph:S.ph,cle:S.cle,t:S.T>1e6?0:Math.round(reste()*10)/10,n:p.n,co:p.c,eq:p.eq,sc:P.sc,np:la().length},d=S.d,Q=P.Q;
  switch(S.ph){
  case'attente':m.rg=[REGL.d,REGL.t,REGL.r];m.eqs=[0,1].map(e=>equipe(e).map(q=>q.n));break;
  case'generique':case'annonce':case'f_annonce':m.ti=d.ti;m.tx=d.tx;break;
  case'sondage':case'f_question':m.q=d.q;m.fait=p.fini;m.nb=[la().filter(q=>q.fini).length,la().length];m.n3=S.ph==='sondage'?3:1;break;
  case'depouille':m.q=Q.q;break;
  case'tour':case'suspense':case'bon':case'toc':case'piege':m.q=Q.q;m.main=P.main;m.vx=d.voix?d.voix.n:'La Régie';m.role=d.voix===p?'voix':p.eq===P.main?'eq':'autre';m.mes=p.mes;m.pl=P.pl;m.pg=P.piege?1:0;
    if(P.prop&&S.ph!=='tour'){m.pr=P.prop.txt;m.res=S.ph==='suspense'?'':S.ph;m.pe=P.prop.eq;m.pts=P.prop.pts||0}
    if(p.ret&&now()-p.ret.t<5)m.ret=p.ret.lab;break;
  case'devoile':case'perles':case'scores':m.q=Q?Q.q:'';m.tx=d.tx||'';m.gain=P.gain;break;
  case'f_reveal':m.q=d.q;m.top=d.tops;m.moi=d.gagne.has(p.id)?1:0;m.lab=d.dit[p.id]||'';m.g=d.gain;break;
  case'fin':m.v=P.fin.v;m.gage=P.fin.gage;m.prix=P.fin.prix.filter(x=>x.id===p.id).map(x=>x.t);break}
  return m}
function envoie(p){if(!p.cl)return;p.envoye=now();p.sale=false;try{p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(pour(p)),{qos:0})}catch(e){}}
let clients=[];
function relie(){for(const c of clients)try{c.end(true)}catch(e){}clients=[];relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}

/* ---------- le déroulé ---------- */
function etape(ph,T,d){S.ph=ph;S.t0=now();S.T=T;S.d=d||{};S.cle=(++S.n)+code;tous();if(window.GEOGAME&&GEOGAME.maj)GEOGAME.maj()}
const lumEq=()=>DECOR.lumiere(P.main?'tourD':'tourG');
function attente(){P.m=-1;P.sc=[0,0];P.gain=[0,0];P.pl=[0,0];P.T=[];P.Q=null;P.fin=null;etape('attente',1e9);DECOR.lumiere('attente');SONS.boucle('attente',.42);titre(now())}
function titre(t){DECOR.rangs(2,6);DECOR.texte(0,{mode:'titre',lab:'LE SONDAGE',taille:124});DECOR.texte(1,{mode:'titre',lab:'EN OR MASSIF',taille:124});DECOR.entre(0,t+.2,true);DECOR.entre(1,t+.5,true)}
function lance(){if(S.ph!=='attente'||!la().length)return;P.plan=DUREES[REGL.d][1];P.m=-1;P.sc=[0,0];P.voix=[Math.random()*9|0,Math.random()*9|0];P.parties++;for(const p of J.values()){p.st=stats0();p.mes=[]}
  SONS.demarre();SONS.boucle(null);SONS.joue('generique',.9);DECOR.lumiere('generique',5);DECOR.eclair('#ffd76a',.8);DECOR.brille(0);etape('generique',T_GEN,{ti:'Le sondage en or massif',tx:'Ce soir, le sondage, c’est vous.'})}
function rejoue(){attente();setTimeout(lance,60)}
/* une question que cette maison n'a pas encore vue */
function pioche(L,cle){let vus=[];try{vus=JSON.parse(ls(cle)||'[]')}catch(e){}let C=L.filter(q=>!vus.includes(q.q));if(!C.length){vus=[];C=L}const q=hasard(C);vus.push(q.q);ls(cle,JSON.stringify(vus.slice(-400)));return q}
function manche(){P.m++;if(P.m>=P.plan.length)return finaleAnnonce();const[pg,mu]=P.plan[P.m];P.piege=!!pg;P.mult=mu;P.gain=[0,0];P.pl=[0,0];P.T=[];P.prop=null;
  P.Q=pioche(SONDAGES.filter(q=>THEMES[REGL.t][1].includes(q.t)),'sg_vus');DECOR.cache();DECOR.lumiere('scores');SONS.boucle(null);SONS.joue('annonce',.8);
  const ti='Manche '+(P.m+1)+' sur '+P.plan.length+(pg?' · Le lingot piégé':mu>1?' · '+MULT[mu]:''),
    tx=pg?'Attention : la réponse n° 1 du sondage est piégée. L’équipe qui la trouve perd ses gains de la manche !':P.m===0?'Répondez d’abord au sondage, chacun pour soi. Puis retrouvez ce que les autres ont répondu.':mu===3?'Dernière manche avant la finale : chaque réponse vaut trois fois ses lingots.':'Chaque réponse vaut '+(mu===2?'deux':mu)+' fois ses lingots.';
  etape('annonce',window.GEOGAME?GEOGAME.annonce(tx):5.5,{ti,tx})}
function sondage(){for(const p of J.values()){p.rep=[];p.fini=false;p.ret=null}DECOR.lumiere('sondage');SONS.boucle('sondage',.5);etape('sondage',RYTHMES[REGL.r][1].s,{q:P.Q.q})}
/* les sondés : les invités qui ont répondu, dans l'ordre, puis le public de la régie s'ils sont moins de six */
function sondes(Q,n){const R=la().filter(p=>p.rep.some(Boolean)).sort((a,b)=>(a.finiT||9e9)-(b.finiT||9e9)).map(p=>({id:p.id,rep:p.rep.filter(Boolean)}));P.nbVrais=R.length;return[...R,...MOTEUR.public(Q,Math.max(0,NSOND-R.length),n)]}
function depouille(){const t=now(),S_=sondes(P.Q,3);P.nb=S_.length;P.B=MOTEUR.range(P.Q,S_);const T=MOTEUR.tableau(P.B,{max:NLIG,min:4});P.T=T.map(b=>({b,rev:false,par:-1}));
  for(const p of J.values()){p.mes=[];for(const b of P.B)if(b.qui.includes(p.id)){p.mes.push(b.lab);if(b.qui.length>1)p.st.commun++;else p.st.seul++}}
  DECOR.rangs(T.length);T.forEach((b,i)=>{DECOR.texte(i,{mode:'rep',rang:i+1,lab:MAJ(b.lab),pts:b.qui.length*P.mult});DECOR.entre(i,t+.9+i*.32)});
  /* qui commence : l'équipe en retard, sinon chacune son tour */
  P.main=P.sc[0]===P.sc[1]?(P.m+P.parties)%2:P.sc[0]<P.sc[1]?0:1;P.total=T.reduce((s,b,i)=>s+(P.piege&&i===0?0:b.qui.length*P.mult),0);
  DECOR.lumiere('tableau');SONS.boucle('jeu',.4);SONS.joue('roulement',.5);etape('depouille',2.3+T.length*.32+1.6,{})}
function tour(){const L=equipe(P.main),v=L.length?L[P.voix[P.main]++%L.length]:null;P.prop=null;DECOR.candidat(null);lumEq();SONS.boucle('jeu',.4);
  etape('tour',RYTHMES[REGL.r][1].p,{voix:v,botT:v?0:now()+rnd(3.2,5.5)});if(v)SONS.joue('tour',.5)}
function propose(j,txt){txt=MOTEUR.propre(txt);if(!txt||S.ph!=='tour')return;const r=MOTEUR.juge(P.Q,P.B,txt),L=r.b?P.T.findIndex(x=>x.b===r.b):-1;
  if(L>=0&&P.T[L].rev){if(j){j.ret={lab:P.T[L].b.lab,t:now()};j.sale=true}SONS.joue('tic',.6);return}
  P.prop={txt,j,eq:P.main,b:r.b,L,att:r.att,pts:0};DECOR.candidat('attend',now(),MAJ(txt));DECOR.lumiere('suspense',6);SONS.boucle(null);SONS.joue('roulement',.9);etape('suspense',T_SUSP,{voix:S.d.voix})}
function verdict(){const p=P.prop,t=now(),e=p.eq,v=S.d.voix;
  if(p.L>=0&&P.piege&&p.L===0){const x=P.T[0];x.rev=true;x.piege=true;p.perdu=P.gain[e];P.sc[e]-=P.gain[e];P.gain[e]=0;P.pl[e]=3;if(p.j)p.j.st.plomb+=2;
    DECOR.look(0,'piege');DECOR.retourne(0,t+.15);DECOR.candidat('piege',t);DECOR.lumiere('piege',9);DECOR.eclair('#ff5a1e',1.2);DECOR.secoue(1.4);SONS.joue('piege',1);return etape('piege',T_PIEGE,{voix:v})}
  if(p.L>=0){const x=P.T[p.L];x.rev=true;x.par=e;x.tR=t;p.pts=x.b.qui.length*P.mult;P.gain[e]+=p.pts;P.sc[e]+=p.pts;if(p.j)p.j.st.or+=p.pts;
    DECOR.retourne(p.L,t+.12);DECOR.brille(p.L,1);DECOR.candidat('bon',t,null,DECOR.rang(p.L).yV);DECOR.lumiere('bon',9);DECOR.eclair(EQ[e].c,.5);SONS.joue('bon',1);SONS.joue('clac',.7);G.pluie=t;return etape('bon',T_BON,{voix:v})}
  P.pl[e]++;if(p.j)p.j.st.plomb++;p.motif=p.tard?'tard':p.b?'seul':p.att>=0?'personne':'inconnu';
  DECOR.candidat('toc',t);DECOR.lumiere('toc',9);DECOR.secoue(.5);SONS.joue('toc',1);etape('toc',T_TOC,{voix:v})}
const cachees=()=>P.T.map((x,i)=>i).filter(i=>!P.T[i].rev);
function suite(){const C=cachees().filter(i=>!(P.piege&&i===0));if(!C.length)return devoile();const a=1-P.main;if(P.pl[a]<3)P.main=a;else if(P.pl[P.main]>=3)return devoile();tour()}
function devoile(){const C=cachees().reverse();DECOR.candidat(null);DECOR.lumiere('tableau');SONS.boucle(null);SONS.joue('gong',.7);etape('devoile',C.length?C.length*T_DEV+1.5:1.2,{reste:C,fait:0,tx:'Fin de la manche'})}
function perles(){const sur=new Set(P.T.map(x=>x.b));P.perles=melange(P.B.filter(b=>!sur.has(b)&&b.qui.length===1&&b.qui[0][0]!=='~'&&b.att<0)).slice(0,4).map(b=>({lab:b.lab,n:J.get(b.qui[0])?.n||'?'}));
  if(!P.perles.length)return scores();SONS.joue('annonce',.5);etape('perles',4.5+P.perles.length*1.6,{tx:'Ils étaient seuls à y penser'})}
function scores(){DECOR.lumiere('scores');SONS.boucle('attente',.4);etape('scores',T_SCORES,{tx:'Les scores'})}
/* ---------- la finale : la minute d'or ---------- */
function finaleAnnonce(){P.ei=-1;P.Q=null;P.T=[];DECOR.cache();DECOR.lumiere('finale');SONS.boucle(null);SONS.joue('generique',.8);
  etape('f_annonce',T_FANN,{ti:'Finale · La minute d’or',tx:NECL+' questions éclair. Un seul mot chacun, sans se parler : écrivez ce que la majorité va écrire.'})}
function eclairQ(){P.ei++;if(P.ei>=NECL)return fin();for(const p of J.values()){p.rep=[];p.fini=false}P.ecl=pioche(ECLAIRS,'sg_vus_e');DECOR.cache();DECOR.lumiere('finale');SONS.boucle('finale',.5);etape('f_question',RYTHMES[REGL.r][1].e,{q:P.ecl.q})}
function eclairR(){const t=now(),Q=P.ecl,S_=sondes(Q,1),B=MOTEUR.range(Q,S_),tri=B.slice().sort((a,b)=>b.qui.length-a.qui.length),max=tri.length?tri[0].qui.length:0,tops=max>=2?tri.filter(b=>b.qui.length===max):[];
  const gagne=new Set(tops.flatMap(b=>b.qui)),dit={},gain=[0,0],pts=Math.max(ECL_PTS,S_.length);for(const b of B)for(const i of b.qui)dit[i]=b.lab;
  for(const e of[0,1]){const L=equipe(e);if(L.length){const n=L.filter(p=>gagne.has(p.id)).length;gain[e]=Math.round(pts*n/L.length);for(const p of L)if(gagne.has(p.id))p.st.accord++}else gain[e]=tops.length&&Math.random()<BOT?pts:0;P.sc[e]+=gain[e]}
  const L4=tri.slice(0,4);DECOR.rangs(L4.length,4);L4.forEach((b,i)=>{DECOR.texte(i,{mode:'rep',rang:i+1,lab:MAJ(b.lab),pts:b.qui.length});DECOR.entre(i,t+.15+i*.22,true);DECOR.look(i,tops.includes(b)?'or':'eteint')});
  if(tops.length){DECOR.lumiere('bon',8);SONS.joue('bon',.9);G.pluie=t+.4}else{DECOR.lumiere('toc',8);SONS.joue('toc',.8)}SONS.boucle(null);
  etape('f_reveal',T_FREV,{q:Q.q,tops:tops.map(b=>b.lab),gagne,dit,gain,B:tri,max,pts})}
function fin(){const[a,b]=P.sc,v=a===b?-1:a>b?0:1,J_=la(),prix=[];
  const meilleur=(k,t,min=1)=>{const L=J_.filter(p=>p.st[k]>=min).sort((x,y)=>y.st[k]-x.st[k]||x.arr-y.arr);if(L.length&&!prix.some(x=>x.id===L[0].id))prix.push({id:L[0].id,n:L[0].n,t})};
  if(J_.length>1){meilleur('commun','L’esprit de la salle',2);meilleur('or','Le nez creux');meilleur('seul','L’électron libre',2);meilleur('accord','La voix du peuple');meilleur('plomb','Le plombier',2)}
  P.fin={v,gage:v>=0&&equipe(1-v).length?hasard(GAGES):'',prix:prix.slice(0,4)};DECOR.cache();DECOR.lumiere('fete',5);DECOR.eclair('#ffd76a',1);SONS.boucle('attente',.35);SONS.joue('victoire',1);G.pluie=now();
  const t=now();DECOR.rangs(P.fin.prix.length,Math.max(4,P.fin.prix.length));P.fin.prix.forEach((x,i)=>{DECOR.texte(i,{mode:'prix',lab:MAJ(x.t),nom:MAJ(x.n)});DECOR.entre(i,t+2.2+i*.5,true)});
  etape('fin',T_FIN,{})}
/* la suite, quand le temps d'une étape est écoulé */
function echeance(){switch(S.ph){
  case'generique':return manche();case'annonce':return sondage();case'sondage':return depouille();case'depouille':return tour();
  case'tour':P.prop={txt:'…',j:S.d.voix,eq:P.main,b:null,L:-1,att:-1,tard:1,pts:0};return verdict();
  case'suspense':return verdict();case'bon':case'toc':case'piege':return suite();case'devoile':return perles();case'perles':return scores();case'scores':return manche();
  case'f_annonce':return eclairQ();case'f_question':return eclairR();case'f_reveal':return eclairQ();case'fin':return attente()}}
let derTic=0;
function avance(){const t=now();
  for(const p of J.values()){const a=t-p.vu>8;if(a!==p.abs){p.abs=a;tous()}if(t-p.vu>900)J.delete(p.id)}
  if(S.ph==='sondage'||S.ph==='f_question'){const L=la();if(L.length&&L.every(p=>p.fini)&&t-S.t0>2.5&&reste()>1.2){S.T=t-S.t0+1.2}}
  if(S.ph==='tour'){const d=S.d;if(d.voix&&d.voix.abs&&t-S.t0>3){P.voix[P.main]--;return tour()}
    if(!d.voix&&t>=d.botT){d.botT=1e9;const C=cachees().filter(i=>!(P.piege&&i===0&&Math.random()<.8));let txt;if(C.length&&Math.random()<BOT)txt=P.T[hasard(C)].b.lab;else{const sur=new Set(P.T.map(x=>x.b.att)),A=MOTEUR.prepare(P.Q).filter(a=>!sur.has(a.i));txt=A.length?hasard(A).lab:'Aucune idée'}propose(null,txt)}}
  if(S.ph==='devoile'){const d=S.d,k=Math.floor((t-S.t0-.7)/T_DEV);while(d.fait<=k&&d.fait<d.reste.length){const i=d.reste[d.fait++],x=P.T[i];x.rev=true;if(P.piege&&i===0){x.piege=true;DECOR.look(0,'piege')}else DECOR.look(i,'eteint');DECOR.retourne(i,t);SONS.joue('clac',.7)}}
  const r=reste();if((S.ph==='sondage'||S.ph==='tour'||S.ph==='f_question')&&r<5.5&&r>.3&&Math.ceil(r)!==derTic){derTic=Math.ceil(r);SONS.joue('tic',.5)}
  if(t-S.t0>=S.T)echeance();
  for(const p of J.values())if(p.sale&&p.cl)envoie(p)}

/* ---------- le dessin ---------- */
const hud=$('hud'),c=hud.getContext('2d');let g=null,u=1,DPR=1;
const G={pluie:-9,vus:{}};
function ecrit(t,x,y,z,col,o={}){c.font=(o.w||700)+' '+z+(o.tit?TIT:POL);c.textAlign=o.al||'center';c.textBaseline='middle';if(o.max){const w=c.measureText(t).width;if(w>o.max){z*=Math.max(.55,o.max/w);c.font=(o.w||700)+' '+z+(o.tit?TIT:POL)}}
  if(o.ombre){c.shadowColor='rgba(0,0,0,.8)';c.shadowBlur=z*.25;c.shadowOffsetY=z*.05}c.fillStyle=col;c.fillText(t,x,y,o.max);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;return z}
const colle=t=>String(t).replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d) (s|à|sur)\b/g,'$1\u00a0$2').replace(/n° /g,'n°\u00a0');
function lignes(M,max){const L=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* coupe en lignes, sans laisser un mot seul sur la dernière : on resserre tant que le nombre de lignes ne change pas */
function coupe(t,z,max,w=700,nl=3){c.font=w+' '+z+POL;const M=colle(t).split(' ');let L=lignes(M,max);if(L.length>nl)return null;if(L.length>1)for(let k=.6;k<1;k+=.05){const L2=lignes(M,max*k);if(L2.length===L.length){L=L2;break}}return L}
/* un texte sur une ou plusieurs lignes, à la plus grande taille qui tient */
function bloc(t,x,y,max,hmax,z0,col,o={}){let z=z0,L;for(;;){L=coupe(t,z,max,o.w||700,o.nl||3);if(L&&L.length*z*1.16<=hmax)break;z*=.93;if(z<z0*.4){L=L||[t];break}}
  const h=L.length*z*1.16;L.forEach((l,i)=>ecrit(l,x,y-h/2+z*.58+i*z*1.16,z,col,{...o,max}));return h}
function rr(x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function panneau(x,y,w,h,col=OR,fond=NUIT){c.fillStyle=fond;rr(x,y,w,h,u*.09);c.fill();c.strokeStyle=col;c.lineWidth=Math.max(2,u*.022);rr(x,y,w,h,u*.09);c.stroke();c.globalAlpha=.45;c.lineWidth=Math.max(1,u*.008);rr(x+u*.05,y+u*.05,w-u*.1,h-u*.1,u*.06);c.stroke();c.globalAlpha=1}
function anneau(x,y,r,k,n,col=OR){c.lineWidth=r*.2;c.strokeStyle='rgba(255,255,255,.16)';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.strokeStyle=k<.25?'#ff5a4a':col;c.lineCap='round';c.beginPath();c.arc(x,y,r,-TAU/4,-TAU/4+TAU*clamp(k,0,1));c.stroke();c.lineCap='butt';ecrit(String(n),x,y+r*.06,r*1.05,BLANC)}
/* le bandeau du haut : une ligne d'étiquette, le texte principal, un chrono à droite s'il y en a un */
function bandeau(etq,txt,o={}){const x=g.X(-4.95),w=g.X(4.95)-x,y=Math.max(u*.06,g.Y(6.64)),h=g.Y(5.7)-y,ch=o.chrono;panneau(x,y,w,h,o.col||OR);
  const mg=u*.3,wd=w-2*mg-(ch?u*.95:0);ecrit(etq,x+mg+wd/2,y+h*.2,u*.2,o.ce||o.col||OR,{w:600,max:wd});
  bloc(txt,x+mg+wd/2,y+h*.62,wd,h*.62,o.z||u*.36,o.ct||BLANC,{nl:2});
  if(ch)anneau(x+w-mg-u*.3,y+h/2,u*.3,ch[0],ch[1],o.col||OR);
  /* au sol, le texte principal est rappelé en bas, retourné, pour ceux d'en face */
  if(!MUR&&o.rappel!==false){c.save();c.translate(g.W/2,g.H-u*.08-h*.35);c.rotate(Math.PI);panneau(-w*.36,-h*.35,w*.72,h*.7,o.col||OR);bloc(txt,0,0,w*.68,h*.6,u*.26,o.ct||BLANC,{nl:2});c.restore()}}
function miniLingot(x,y,w,h,plein,col){c.beginPath();c.moveTo(x+w*.1,y);c.lineTo(x+w*.9,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();if(plein){const d=c.createLinearGradient(0,y,0,y+h);d.addColorStop(0,col[0]);d.addColorStop(1,col[1]);c.fillStyle=d;c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.stroke()}else{c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=Math.max(1,u*.012);c.stroke()}}
/* les deux totems : nom de l'équipe, lingots, plombs de la manche, prénoms */
function totems(T){const jeu=!['attente','generique'].includes(S.ph),enJeu=['tour','suspense','bon','toc','piege','depouille','devoile'].includes(S.ph);
  [0,1].forEach(e=>{const r=SCENE.totems[e],x=g.X(r[0]),w=g.X(r[2])-x,cx=x+w/2,Y=z=>g.Y(z),E=EQ[e],L=equipe(e),actif=['tour','suspense'].includes(S.ph)&&P.main===e;
    if(actif){c.save();c.globalAlpha=.16+.1*Math.sin(T*5);c.fillStyle=E.c;c.fillRect(x,Y(r[3]),w,Y(r[1])-Y(r[3]));c.restore()}
    ecrit(MAJ(E.n),cx,Y(4.22),u*.36,E.c,{tit:1,max:w*.96,ombre:1});
    if(jeu){G.vus[e]=mix(G.vus[e]??P.sc[e],P.sc[e],.12);const n=Math.round(G.vus[e]);ecrit(String(n),cx,Y(3.5),u*.84,BLANC,{max:w*.92,ombre:1});ecrit(n>1?'LINGOTS':'LINGOT',cx,Y(2.97),u*.15,OR,{w:600});
      if(S.ph==='fin'&&P.fin&&(P.fin.v===e||P.fin.v<0)){const pw=w*.86,ph=u*.3,py=Y(2.55);c.fillStyle=OR;rr(cx-pw/2,py-ph/2,pw,ph,ph/2);c.fill();ecrit(P.fin.v<0?'ÉGALITÉ':'VAINQUEURS',cx,py+u*.012,u*.19,'#2a1a02',{max:pw*.9})}
      if(enJeu){if(P.gain[e])ecrit('+'+P.gain[e]+' cette manche',cx,Y(2.7),u*.15,ORC,{w:600,max:w*.94});
        for(let i=0;i<3;i++)miniLingot(cx-u*.78+i*u*.54,Y(2.42),u*.48,u*.22,i<P.pl[e],['#c9ced6','#5d636d']);ecrit(P.pl[e]>=3?'PLOMBÉS !':'PLOMBS',cx,Y(2.02),u*.13,P.pl[e]>=3?'#ff7a6a':GRIS,{w:600})}}
    else ecrit(L.length?plur(L.length,'joueur'):'personne',cx,Y(3.72),u*.17,GRIS,{w:600});
    const z0=jeu?(enJeu?1.82:S.ph==='fin'?2.15:2.6):3.4,dz=Math.min(.24,(z0-.98)/Math.max(1,L.length-1||1)),tz=Math.min(.2,dz*.88);
    if(!L.length)ecrit('La Régie',cx,Y(z0),u*.19,GRIS,{w:600});
    L.forEach((p,i)=>{const y=Y(z0-i*dz),v=S.d.voix===p&&['tour','suspense','bon','toc','piege'].includes(S.ph);c.font='700 '+u*tz+POL;const tw=Math.min(w*.74,c.measureText(p.n).width);
      if(v){c.fillStyle=E.c;rr(cx-w*.47,y-u*tz*.62,w*.94,u*tz*1.24,u*.05);c.fill()}
      c.fillStyle=coul(p);c.beginPath();c.arc(cx-tw/2-u*.12,y,u*.055,0,TAU);c.fill();ecrit(p.n,cx+u*.05,y+u*.01,u*tz,v?'#fff':(p.fini&&(S.ph==='sondage'||S.ph==='f_question'))?OR:'#e8e2d6',{max:w*.74})})})}
/* à gauche de chaque lingot trouvé, la couleur de l'équipe qui l'a gagné */
function marquesEquipes(T){P.T.forEach((x,i)=>{if(x.par<0||!x.rev||T-(x.tR||0)<.7)return;const b=DECOR.rang(i);if(!b||b.s<.9)return;const h=u*DECOR.LH*.8,y=g.Y(b.y)-h/2,xx=g.X(-DECOR.LW/2)-u*.16;c.fillStyle=EQ[x.par].c;rr(xx,y,u*.09,h,u*.045);c.fill()})}
function marquePiege(T){if(!P.piege||!P.T.length||P.T[0].rev)return;const b=DECOR.rang(0);if(!b||b.chute||b.s<.9)return;const x=g.X(-DECOR.LW/2),w=g.X(DECOR.LW/2)-x,h=u*DECOR.LH,y=g.Y(b.y+DECOR.LH/2);
  c.save();c.globalAlpha=.55+.35*Math.sin(T*4);c.strokeStyle='#ff8a3a';c.lineWidth=u*.035;rr(x-u*.03,y-u*.03,w+u*.06,h+u*.06,u*.04);c.stroke();c.globalAlpha=1;
  const pw=u*.95,ph=u*.3,px=x+w-pw-u*.14,py=y+h/2-ph/2;c.fillStyle='#ff8a3a';rr(px,py,pw,ph,ph/2);c.fill();ecrit('PIÉGÉ',px+pw/2,py+ph/2+u*.012,u*.2,'#2a0a02');c.restore()}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),url=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(url===qrU)return qrC;qrU=url;const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#0c0a06';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}
/* des pastilles de prénoms centrées sur une ou plusieurs lignes */
function pastilles(L,cx,y,z,max){c.font='700 '+z+POL;const ws=L.map(p=>c.measureText(p.n).width+z*1.7),R=[[]];let l=0;ws.forEach((w,i)=>{if(l+w>max&&R[R.length-1].length){R.push([]);l=0}R[R.length-1].push(i);l+=w+z*.4});
  R.forEach((Rg,k)=>{let x=cx-Rg.reduce((a,i)=>a+ws[i]+z*.4,-z*.4)/2;for(const i of Rg){const p=L[i],ok=p.ok;c.fillStyle=ok?OR:'rgba(255,255,255,.1)';rr(x,y+k*z*1.75-z*.72,ws[i],z*1.44,z*.72);c.fill();c.fillStyle=p.col;c.beginPath();c.arc(x+z*.7,y+k*z*1.75,z*.3,0,TAU);c.fill();ecrit(p.n,x+z*1.2,y+k*z*1.75+z*.04,z,ok?'#2a1a02':'#e8e2d6',{al:'left'});x+=ws[i]+z*.4}});return R.length}
function pluie(T){const e=T-G.pluie;if(e<0||e>3.2)return;c.save();for(let i=0;i<70;i++){const s=i*127.1,x=((Math.sin(s)*43758.5)%1+1)%1,v=.5+((Math.sin(s*1.7)*9631.3)%1+1)%1*.7,y=(e*v*.62-((Math.sin(s*2.3)*731.7)%1+1)%1*.35),a=clamp(1.3-e/2.4,0,1);if(y<0)continue;
    c.globalAlpha=a;c.fillStyle=i%3?OR:ORC;c.translate(x*g.W,y*g.H);c.rotate(e*4*v+i);c.fillRect(-u*.07,-u*.03,u*.14,u*.06);c.setTransform(DPR,0,0,DPR,0,0)}c.restore()}
function image(T){g=DECOR.geo();u=g.s;const W=g.W,H=g.H;DPR=Math.min(window.devicePixelRatio||1,window.__banc?1:2)*Math.min(1,2200/W);if(hud.width!==Math.round(W*DPR)||hud.height!==Math.round(H*DPR)){hud.width=Math.round(W*DPR);hud.height=Math.round(H*DPR)}
  c.setTransform(DPR,0,0,DPR,0,0);c.clearRect(0,0,W,H);const e=T-S.t0,r=reste(),d=S.d,Q=P.Q,cxA=g.X(0),a=SCENE.alcove,wA=g.X(a[2])-g.X(a[0]);
  totems(T);
  switch(S.ph){
  case'attente':{const L=la();bandeau('DEUX ÉQUIPES · DE 2 À 12 TÉLÉPHONES',L.length?'Choisissez votre équipe, puis touchez « Lancer la partie » sur un téléphone':'Ce soir, le sondage, c’est vous : scannez le code pour jouer',{z:u*.3,rappel:false});
    const q=u*2.55,x0=g.X(-2.95),y0=g.Y(3.72);c.fillStyle='#fff';rr(x0,y0,q,q,u*.08);c.fill();c.imageSmoothingEnabled=false;c.drawImage(qr(),x0+u*.08,y0+u*.08,q-u*.16,q-u*.16);c.imageSmoothingEnabled=true;
    const x=g.X(-.15),w=g.X(3.0)-x;ecrit('SCANNEZ POUR JOUER',x,g.Y(3.5),u*.34,OR,{al:'left',max:w});
    [['1','Répondez en secret au sondage.'],['2','Retrouvez les réponses des autres.'],['3','Juste : de l’or. Faux : du plomb.']].forEach(([n,t],i)=>{const y=g.Y(2.93-i*.56);c.fillStyle=OR;c.beginPath();c.arc(x+u*.17,y,u*.17,0,TAU);c.fill();ecrit(n,x+u*.17,y+u*.01,u*.22,'#2a1a02');bloc(t,x+u*.48,y,w-u*.5,u*.52,u*.2,'#f4ecdc',{w:600,nl:2,al:'left'})});
    ecrit(relaisOk<0?'connexion…':'code '+code,x,g.Y(1.3),u*.19,GRIS,{al:'left',w:600});break}
  case'generique':bandeau('BIENVENUE DANS',d.tx,{z:u*.4});break;
  case'annonce':case'f_annonce':bandeau(MAJ(d.ti),d.tx,{z:u*.3,col:P.piege&&S.ph==='annonce'?'#ff8a3a':OR});
    if(S.ph==='annonce'){ecrit(P.piege?'☠':'×'+P.mult,cxA,g.Y(3.35),u*1.7,P.piege?'#ff8a3a':OR,{ombre:1});ecrit(P.piege?'LA RÉPONSE N° 1 EST PIÉGÉE':P.mult>1?MAJ(MULT[P.mult]):'CHAQUE INVITÉ QUI L’A DIT = 1 LINGOT',cxA,g.Y(2.1),u*.26,BLANC,{w:600,max:wA*.9,ombre:1})}
    else{ecrit('1 MOT',cxA,g.Y(3.4),u*1.5,OR,{ombre:1});ecrit('COMME LA MAJORITÉ',cxA,g.Y(2.15),u*.3,BLANC,{w:600,ombre:1})}break;
  case'sondage':case'f_question':{const fq=S.ph==='f_question',L=la();bandeau(fq?'LA MINUTE D’OR · QUESTION '+(P.ei+1)+' SUR '+NECL:'LE SONDAGE · '+MAJ(d.ti||('Manche '+(P.m+1))),d.q,{chrono:[r/S.T,Math.ceil(r)]});
    ecrit(fq?'UN SEUL MOT, SANS VOUS PARLER':'RÉPONDEZ SUR VOS TÉLÉPHONES',cxA,g.Y(4.75),u*.3,OR,{max:wA*.92,ombre:1});ecrit(String(Math.ceil(r)),cxA,g.Y(3.62),u*1.55,r<5.5?'#ff6a5a':BLANC,{ombre:1});
    ecrit(fq?'Écrivez ce que la majorité va écrire':'Jusqu’à trois réponses, chacun pour soi',cxA,g.Y(2.62),u*.2,'#f4ecdc',{w:600,max:wA*.9,ombre:1});
    pastilles(L.map(p=>({n:p.n,col:coul(p),ok:p.fini})),cxA,g.Y(2.05),u*.19,wA*.94);break}
  case'depouille':bandeau('DÉPOUILLEMENT · '+MAJ(plur(P.nb,'sondé'))+(P.nbVrais<P.nb?' DONT '+MAJ(plur(P.nb-P.nbVrais,'spectateur'))+' DE LA RÉGIE':''),Q.q,{});break;
  case'tour':{const E=EQ[P.main],v=d.voix;bandeau(v?'AU TOUR '+MAJ(E.des)+' · '+MAJ(v.n)+' PROPOSE SUR SON TÉLÉPHONE':'AU TOUR '+MAJ(E.des)+' · LA RÉGIE RÉFLÉCHIT',Q.q,{col:E.c,chrono:[r/S.T,Math.ceil(r)]});break}
  case'suspense':{const E=EQ[P.prop.eq];bandeau((P.prop.j?MAJ(P.prop.j.n):'LA RÉGIE')+' PROPOSE « '+MAJ(P.prop.txt)+' »…',Q.q,{col:E.c});break}
  case'bon':{const p=P.prop,E=EQ[p.eq];bandeau('OR MASSIF ! +'+MAJ(plur(p.pts,'lingot'))+' POUR '+MAJ(E.les)+' · DIT PAR '+MAJ(qui(P.T[p.L].b)),Q.q,{col:OR,ce:ORC});break}
  case'toc':{const p=P.prop,E=EQ[p.eq],m=p.motif;bandeau(m==='tard'?'TROP TARD : UN PLOMB POUR '+MAJ(E.les):'« '+MAJ(p.txt)+' » : DU PLOMB ! '+(m==='seul'?(p.b.qui.length>1?'PAS ASSEZ CITÉ POUR LE TABLEAU':'SEUL '+MAJ(qui(p.b))+' Y A PENSÉ'):m==='personne'?'PERSONNE NE L’A DIT':'PAS AU TABLEAU'),Q.q,{col:PLOMB});
    if(e>.9&&e<2.9){c.save();c.globalAlpha=clamp((e-.9)*5,0,1)*clamp((2.9-e)*3,0,1);c.translate(cxA,g.Y(3.1));c.rotate(-.12);const k=rebond((e-.9)*3.2);c.scale(k,k);c.strokeStyle='#cfd5dd';c.lineWidth=u*.07;rr(-u*1.5,-u*.48,u*3,u*.96,u*.08);c.stroke();ecrit(P.pl[p.eq]>=3?'PLOMBÉS !':'DU PLOMB',0,u*.03,u*.6,'#cfd5dd',{ombre:1});c.restore()}break}
  case'piege':{const p=P.prop,E=EQ[p.eq];bandeau('LE LINGOT PIÉGÉ ! '+MAJ(E.les)+' PERDENT '+(p.perdu?MAJ(plur(p.perdu,'lingot')):'LEUR MANCHE'),Q.q,{col:'#ff8a3a'});
    c.save();c.globalAlpha=clamp(e*5,0,1)*clamp((3.6-e)*2,0,1);c.translate(cxA,g.Y(3.1));c.rotate(-.1);const k=rebond(e*3);c.scale(k,k);ecrit('PIÉGÉ !',0,0,u*1.2,'#ff8a3a',{ombre:1});c.restore();break}
  case'devoile':bandeau(P.piege&&cachees().includes(0)?'FIN DE LA MANCHE · LA RÉPONSE N° 1 ÉTAIT PIÉGÉE':'FIN DE LA MANCHE · CE QU’IL RESTAIT AU TABLEAU',Q.q,{});break;
  case'perles':{bandeau('ILS ÉTAIENT SEULS À Y PENSER',Q.q,{});const n=P.perles.length;c.fillStyle='rgba(6,5,9,.88)';rr(g.X(a[0]),g.Y(a[3]),wA,g.Y(a[1])-g.Y(a[3]),0);c.fill();
    P.perles.forEach((x,i)=>{const y=g.Y(3.1+((n-1)/2-i)*.95),k=doux((e-.4-i*.9)*2.2);if(k<=0)return;c.globalAlpha=k;ecrit('« '+x.lab+' »',cxA,y-u*.12,u*.42,ORC,{max:wA*.9,ombre:1});ecrit(x.n,cxA,y+u*.3,u*.2,GRIS,{w:600});c.globalAlpha=1});break}
  case'scores':{const dern=P.m>=P.plan.length-1;bandeau('APRÈS LA MANCHE '+(P.m+1)+' SUR '+P.plan.length,P.sc[0]===P.sc[1]?'Égalité parfaite : '+P.sc[0]+' partout':EQ[P.sc[0]>P.sc[1]?0:1].les+' mènent '+Math.max(...P.sc)+' à '+Math.min(...P.sc)+(dern?'. Place à la finale !':''),{z:u*.36});break}
  case'f_reveal':{const n=d.tops.length;bandeau(n?'LA MAJORITÉ : '+d.tops.map(t=>'« '+MAJ(t)+' »').join(' ET ')+' · '+[0,1].map(q=>MAJ(EQ[q].n)+' +'+d.gain[q]).join(' · '):'AUCUNE MAJORITÉ : PAS UN LINGOT',d.q,{col:n?OR:PLOMB});break}
  case'fin':{const f=P.fin,v=f.v,gage=f.gage&&e>8;bandeau(gage?'GAGE POUR '+MAJ(EQ[1-v].les):v<0?'ÉGALITÉ PARFAITE':'VICTOIRE '+MAJ(EQ[v].des)+' · '+Math.max(...P.sc)+' À '+Math.min(...P.sc),gage?f.gage:v<0?'Le coffre est partagé : '+P.sc[0]+' lingots chacun':EQ[v].les+' remportent le coffre !',{col:v<0?OR:gage?EQ[1-v].c:EQ[v].c,z:gage?u*.3:u*.4});
    if(!f.prix.length)ecrit(v<0?'ÉGALITÉ':'BRAVO',cxA,g.Y(3.2),u*1.1,OR,{tit:1,ombre:1,max:wA*.9});
    ecrit(r<40?'Rejouez depuis un téléphone · retour à l’accueil dans '+Math.ceil(r)+' s':'',cxA,g.Y(1.02),u*.17,GRIS,{w:600,ombre:1});break}}
  if(['depouille','tour','suspense','bon','toc'].includes(S.ph))marquePiege(T);
  if(['tour','suspense','bon','toc','piege','devoile','scores'].includes(S.ph))marquesEquipes(T);
  pluie(T);
  if(complet&&S.ph==='attente')ecrit('Le plateau est complet : douze invités au plus',cxA,g.Y(1.08),u*.17,'#ff9a8a',{w:600})}

/* ---------- commandes de l'écran ---------- */
function boutons(){$('duree').textContent='Partie : '+DUREES[REGL.d][0].toLowerCase();$('theme').textContent='Questions : '+THEMES[REGL.t][0].toLowerCase();$('rythme').textContent='Rythme : '+RYTHMES[REGL.r][0].toLowerCase()}
$('duree').onclick=()=>regle(0,(REGL.d+1)%3);$('theme').onclick=()=>regle(1,(REGL.t+1)%3);$('rythme').onclick=()=>regle(2,(REGL.r+1)%3);
$('nouveau').onclick=()=>{code=gen();ls('sg_code',code);J.clear();complet=false;relie();attente()};
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>document.body.classList.add('calme'),3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
$('plein').onclick=()=>{SONS.demarre();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
addEventListener('pointerdown',()=>SONS.demarre(),{once:true});addEventListener('keydown',()=>SONS.demarre(),{once:true});
const saute=()=>{if(S.ph==='attente')return lance();if(S.ph==='fin')return rejoue();S.T=Math.min(S.T,now()-S.t0)};
const PASSE='generique annonce sondage depouille tour suspense bon toc piege devoile perles scores f_annonce f_question f_reveal fin';
const geogame=()=>{if(window.GEOGAME&&GEOGAME.salon)GEOGAME.salon({ph:()=>S.ph,n:()=>la().length,passe:PASSE,lance,saute})};geogame();addEventListener('load',geogame,{once:true});
DECOR.sons.pose=()=>SONS.joue('pose',.55);
function boucle(){const T=now();try{avance();DECOR.dessine(T);image(T)}catch(e){console.error(e)}if(!window.__fige)requestAnimationFrame(boucle)}
window.__ecran={get T(){return now()},J,S,P,REGL,G,recoit,lance,saute,avance,image,boucle,avanceHorloge:d=>{decal+=d},get code(){return code},get reste(){return reste()}};
boutons();
DECOR.charge().then(ok=>{$('charge').hidden=true;if(!ok){$('charge').hidden=false;$('charge').textContent='Ce navigateur ne sait pas afficher le plateau (WebGL). Essayez Chrome ou Edge.';return}relie();attente();boucle()}).catch(e=>{$('charge').textContent='Le plateau ne s’est pas chargé : '+e.message;console.error(e)});
}
