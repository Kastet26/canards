/* Meurtre au manoir : l'écran projeté au sol, ou au mur et sur une télé (MUR : pas de rappel retourné). Le manoir vu du dessus est le plateau commun ; chaque invité a sa fiche secrète sur son téléphone.
   Personne n'est à l'ordinateur : les actes s'enchaînent seuls, et les joueurs peuvent passer à la suite depuis leur téléphone.
   Les images (manoir éclairé, manoir de nuit, suspects, pièces à conviction) ont été calculées en 3D avec Blender. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,lisse=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},TAU=Math.PI*2,now=()=>performance.now()/1000;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ma_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ma_code',code)}
const NMAX=12,NMIN=4,RY=[['rapide',.7],['normal',1],['tranquille',1.5]];let ry=clamp(+(ls('ma_rythme')??1)||0,0,2);
const OR='#e6bb62',CREME='#f8efd9',ENCRE='#081614',TITRE='Limelight,Georgia,serif',TXT='Josefin,"Trebuchet MS",sans-serif';

/* ---------- joueurs ---------- */
const J=new Map();let jeu=[],A=null,avant={},departA=0,relaisOk=-1,qrUrl=null,seulDepuis=0;
let P={k:'attente',n:0,t0:now(),dur:0,d:{}},file=[],num=Date.now()%100000;
const humains=()=>[...J.values()],vivant=p=>now()-p.vu<25,connectes=()=>jeu.filter(p=>!p.bot&&vivant(p));
const net=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
function suspectLibre(id,sauf=-1){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.ci));if(sauf>=0){for(let i=1;i<=12;i++){const c=(sauf+i)%12;if(!pris.has(c))return c}return sauf}const L=SUSPECTS.map((_,i)=>i).filter(i=>!pris.has(i));return L.length?hasard(L):-1}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/i.test(m.id)||!t.endsWith('/'+m.id))return;let p=J.get(m.id);const T=now();
  if(!p){if(J.size>=30)return;p={id:m.id,n:net(m.n),ci:J.size<NMAX?suspectLibre(m.id):-1,vu:T,arr:T,pts:0,ok:-1,ch:m.ch|0,v:null,vs:-1,envoi:0};J.set(m.id,p);SONS.arrive();if(P.k==='attente')departA=Math.max(T+(humains().length>=3?50:75),departA?Math.min(departA,T+60):0)}
  p.vu=T;p.n=net(m.n);p.ok=m.ok|0;if(typeof m.v==='number'&&m.v>=0&&m.v<12){p.v=m.v|0;p.vs=m.vs|0}else p.v=null;
  if(P.k==='attente'&&p.ci>=0&&(m.ch|0)!==p.ch){p.ch=m.ch|0;p.ci=suspectLibre(p.id,p.ci)}}
const choix=p=>p.vs===P.n?p.v:null,nomJ=i=>SUSPECTS[jeu[i].ci],qui=i=>jeu[i].bot?nomJ(i).n:nomJ(i).c+' ('+jeu[i].n+')';

/* ---------- déroulé ---------- */
const mots=t=>t.split(/\s+/).length,lec=(...t)=>Math.max(7,t.join(' ').split(/\s+/).length*.6+2)*Math.max(.85,RY[ry][1]);
function etape(k,dur,d={}){return{k,dur,d}}
function va(e){P={...e,n:++num,t0:now(),dits:0};
  const d=P.d;if(P.k==='intro'){SONS.carillon(3)}
  if(P.k==='indice'){A.vus=d.q+1;SONS.indice()}
  if(P.k==='alibi'||P.k==='lampe')SONS.parole();
  if(P.k==='lampe'&&d.i===undefined){const S=scrutin(P.d.prec);d.i=S[d.r]??S[0]}
  if(P.k==='vote'){for(const p of J.values())p.v=null}
  if(P.k==='suspense')compteVotes();
  if(P.k==='verdict')SONS.revele(A.demasque);
  if(P.k==='secret')SONS.pose();
  diffuse(true);prives(true)}
const DEB={duo:55,lampe:50,debat:100,vote:50};
function partie(){let H=humains().filter(p=>p.ci>=0&&vivant(p)).sort((a,b)=>a.arr-b.arr).slice(0,NMAX);if(!H.length)return;
  jeu=H.map(p=>({id:p.id,ci:p.ci,get n(){return J.get(p.id)?.n||p.n},get vu(){return J.get(p.id)?.vu||0},bot:0}));
  const libres=melange(SUSPECTS.map((_,i)=>i).filter(i=>!jeu.some(p=>p.ci===i)));while(jeu.length<NMIN)jeu.push({id:'manoir'+jeu.length,ci:libres.pop(),n:'le manoir',bot:1});jeu=melange(jeu);
  A=nouvelleAffaire(jeu,avant);A.alibi=jeu.map(()=>-1);A.dep=[];A.vus=0;avant={i:-1,v:A.victime.n,a:A.arme,id:jeu[A.coupable].id};
  const N=jeu.length,r=RY[ry][1],q=melange(jeu.map((_,i)=>i)),hum=melange(jeu.map((_,i)=>i).filter(i=>!jeu[i].bot));
  const duos=k=>{const L=hum.map((_,i)=>hum[i]),G=[];if(L.length<2)return G;/* rotation : on change de partenaire au second tour */const f=L[0],R=L.slice(1);for(let i=0;i<k;i++)R.push(R.shift());const M=[f,...R];while(M.length>3||M.length===2)G.push([M.shift(),M.pop()]);if(M.length===3)G.push(M);return G};
  const pieces=melange([0,1,2,3,5,6,7,8]);
  file=[etape('intro',27),etape('lecture',55*r)];
  file.push(etape('indice',17,{q:0}));for(const i of q)file.push(etape('alibi',(jeu[i].bot?11:20)*Math.max(.85,r),{i}));
  file.push(etape('indice',17,{q:1}));for(let k=0;k<2;k++){const G=duos(k);if(G.length&&(k===0||hum.length>3))file.push(etape('duo',DEB.duo*r,{g:G.map((g,i)=>({g,p:pieces[(i+k*3)%8]})),r:k}))}
  if(hum.length<2)file.push(etape('debat',45*r,{court:1}));
  file.push(etape('indice',17,{q:2}));if(hum.length>2){file.push(etape('choix',22));for(let k=0;k<(N>=6?2:1);k++)file.push(etape('lampe',DEB.lampe*r,{r:k}))}
  file.push(etape('indice',17,{q:3}),etape('debat',DEB.debat*r),etape('vote',DEB.vote*r),etape('suspense',13),etape('verdict',13),etape('mobile',20),etape('temoins',20));
  for(let i=0;i<N;i++)if(i!==A.coupable)file.push(etape('secret',9,{i}));file.push(etape('scores',32));suite()}
function suite(){const fin=P;
  if(fin.k==='alibi'){const i=fin.d.i;if(A.alibi[i]<0)A.alibi[i]=jeu[i].bot||i===A.coupable?(i===A.coupable?(jeu[i].bot?A.choixAlibi.find(p=>p!==A.vide)??A.vide:hasard(A.choixAlibi)):A.lieux[i]):A.lieux[i]}
  if(fin.k==='choix'){const S=scrutin();for(const e of file)if(e.k==='lampe'&&e.d.i===undefined)e.d.i=S[e.d.r]??S[0]}
  if(!file.length)return salle();const e=file.shift();
  if(e.k==='indice')for(let i=0;i<jeu.length;i++)if(jeu[i].bot&&e.d.q>0)A.dep.push(deposition(A,i,e.d.q));
  va(e)}
function scrutin(){const C=jeu.map(()=>0);for(const p of J.values()){const v=choix(p);if(v!==null&&C[v]!==undefined)C[v]++}return jeu.map((_,i)=>i).filter(i=>!jeu[i].bot).sort((a,b)=>C[b]-C[a]||Math.random()-.5)}
function compteVotes(){const prec=P.n-1;A.votes=[];for(const p of J.values())if(p.vs===prec&&p.v!==null&&p.v<jeu.length)A.votes.push({id:p.id,n:p.n,ci:jeu.find(q=>q.id===p.id)?.ci??-1,v:p.v});
  const C=jeu.map((_,i)=>A.votes.filter(v=>v.v===i).length),m=Math.max(...C);A.compte=C;A.demasque=m>0&&C[A.coupable]===m&&C.filter(c=>c===m).length===1;
  for(const v of A.votes)if(v.v===A.coupable&&v.id!==jeu[A.coupable].id){const p=J.get(v.id);if(p){p.pts+=2;p.gain=2}}
  const c=J.get(jeu[A.coupable].id);if(c&&!A.demasque)c.pts+=3;A.peine=A.demasque&&!jeu[A.coupable].bot?hasard(PEINES):A.demasque?null:hasard(PEINES_TOUS)}
function salle(){file=[];A=null;jeu=[];for(const[id,p]of J){if(!vivant(p))J.delete(id);else if(p.ci>=0)p.ci=-1}for(const p of J.values())if([...J.values()].filter(q=>q.ci>=0).length<NMAX)p.ci=suspectLibre(p.id);
  departA=J.size?now()+45:0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};diffuse(true);prives(true)}
const PASSE={lecture:1,alibi:1,duo:1,lampe:1,debat:1,vote:1,choix:1,mobile:1,temoins:1,secret:1};
function besoin(){const c=connectes();if(P.k==='alibi')return[J.get(jeu[P.d.i].id)].filter(Boolean).filter(p=>p.ok===P.n).length?[1,1]:[0,1];
  const L=P.k==='vote'||P.k==='choix'?[...J.values()].filter(vivant):c.map(p=>J.get(p.id)),ok=L.filter(p=>p&&(P.k==='vote'||P.k==='choix'?choix(p)!==null:p.ok===P.n)).length;
  return[ok,P.k==='lecture'||P.k==='vote'||P.k==='choix'?L.length:Math.floor(L.length/2)+1]}
let sec=-1;
function tick(){const T=now(),a=T-P.t0;
  if(P.k==='attente'){for(const[id,p]of J)if(!vivant(p))J.delete(id);const H=humains();for(const p of H)if(p.ci<0&&H.filter(q=>q.ci>=0).length<NMAX)p.ci=suspectLibre(p.id);if(!H.length){departA=0;return diffuse()}
    const ok=H.filter(p=>p.ok===P.n).length;if(ok>=Math.floor(H.length/2)+1&&departA-T>6)departA=T+6;if(!departA)departA=T+75;if(T>=departA)partie();return diffuse(),prives()}
  if(P.k==='alibi'&&A.alibi[P.d.i]<0){const i=P.d.i;if(jeu[i].bot&&a>3){A.alibi[i]=i===A.coupable?(A.choixAlibi.find(p=>p!==A.vide)??A.vide):A.lieux[i];A.dep.push(deposition(A,i,0));SONS.pose();diffuse(true)}
    else if(!jeu[i].bot){const v=choix(J.get(jeu[i].id)||{});if(v!==null&&v<9&&(i===A.coupable||v===A.lieux[i])){A.alibi[i]=v;SONS.pose();diffuse(true)}}}
  const[ok,b]=besoin();if(PASSE[P.k]&&b>0&&ok>=b&&a>(P.k==='alibi'?1.5:3)&&P.dur-a>1.2)P.dur=a+1.2;
  const r=Math.ceil(P.dur-a);if(r!==sec){sec=r;if(r<=5&&r>0&&['duo','debat','vote','lampe','lecture','choix'].includes(P.k))SONS.tic(r%2)}
  if(connectes().length)seulDepuis=T;else if(T-seulDepuis>100)return salle();
  if(a>=P.dur)return suite();diffuse();prives()}

/* ---------- ce que l'écran envoie ---------- /e : public, pour tous ; /p/<id> : la fiche secrète d'un seul téléphone */
const clients=[];let derD=0,derP=0;
const publie=(s,m)=>{const t=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+s,t,{qos:0})};
function diffuse(force){const T=now();if(!force&&T-derD<.5)return;derD=T;const[ok,b]=P.k==='attente'?[humains().filter(p=>p.ok===P.n).length,Math.floor(humains().length/2)+1]:besoin(),d=P.d;
  publie('/e',{ph:P.k,n:P.n,t:+(P.k==='attente'?(departA?departA-T:0):P.dur-(T-P.t0)).toFixed(1),ok,b,
    j:P.k==='attente'?humains().filter(p=>p.ci>=0).map(p=>[p.id,p.n,p.ci,p.pts]):jeu.map((p,i)=>[p.id,p.n,p.ci,J.get(p.id)?.pts||0,p.bot,A.alibi[i]]),
    ind:A?A.indices.slice(0,A.vus).map(q=>[q.k,q.v,q.p]):[],i:d.i??-1,g:d.g?d.g.map(x=>[x.g,x.p]):undefined,
    v:A&&A.vus!==undefined?{v:A.victime.n,a:A.arme,p:A.crime}:undefined,c:['verdict','mobile','temoins','secret','scores'].includes(P.k)?A.coupable:-1,dm:A?.demasque?1:0,pe:P.k==='scores'?A.peine||'':undefined})}
function prives(force){const T=now();if(!force&&T-derP<2.5)return;derP=T;for(const p of J.values()){const i=jeu.findIndex(q=>q.id===p.id),m={n:P.n,ci:i>=0?jeu[i].ci:p.ci,joue:i>=0?1:0,dep:A?A.dep.map(d=>[d.ci,d.t]):[]};
    if(i>=0&&A){const c=i===A.coupable,s=nomJ(i);Object.assign(m,{c:c?1:0,l:A.lieux[i],seul:A.seul[i]?1:0,tr:A.ordre.map(k=>[k,A.T[i][k]]).sort(),s:s.s[A.S[i]][0],mo:c?s.m.replace('{V}',A.victime.n):'',ax:c?A.choixAlibi:[],so:A.V[i].slice(0,P.k==='intro'?0:P.k==='lecture'?1:Math.max(1,A.vus)).flat()})}
    publie('/p/'+p.id,m)}}
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}})))}
relais();

/* ---------- images ---------- */
const IM={};const charge=(k,src)=>{const i=new Image();i.src=src;i.decode?.().catch(()=>{});IM[k]=i};
charge('jour','img/manoir-jour.webp');charge('nuit','img/manoir-nuit.webp');SUSPECTS.forEach(s=>charge(s.cle,'img/p_'+s.cle+'.webp'));for(const k in ARMES)charge(k,'img/e_'+k+'.webp');for(const t in TRAITS)for(const v in TRAITS[t].v)charge(v,'img/e_'+v+'.webp');
const pret=i=>i&&i.complete&&i.naturalWidth>0;
document.fonts?.load('40px Limelight');document.fonts?.load('600 40px Josefin');document.fonts?.load('700 40px Josefin');

/* ---------- mise en page ---------- */
const cv=$('vue'),c=cv.getContext('2d');let W=0,H=0,G={};
const u2=x=>.5+x/32,v2=y=>.5+(1.44-y)/18;
function mesure(){W=cv.width=innerWidth;H=cv.height=innerHeight;const r=W/H,etroit=r<1.5,h=etroit?Math.min(H*.89,W/.985):Math.max(H,W*9/16),w=h*16/9;
  G={w,h,x:(W-w)/2,y:etroit?0:H-h+(h>H?(h-H)*.35:0),etroit,cache:{}};G.g=G.x+u2(-8.9)*w;G.dr=G.x+u2(8.9)*w;G.haut=G.y+v2(6.62)*h;G.bas=G.y+v2(-6.62)*h;
  for(const k of['jour','nuit'])if(pret(IM[k])){const o=document.createElement('canvas');o.width=Math.round(w);o.height=Math.round(h);const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(IM[k],0,0,o.width,o.height);G.cache[k]=o}}
addEventListener('resize',mesure);
const cam={k:0,p:4,cible:0};
const px=(x,y)=>{const a=G.x+u2(x)*G.w,b=G.y+v2(y)*G.h;return[a*cam.z+cam.tx,b*cam.z+cam.ty]};
const COL=[-8.98,-2.89,2.89,8.98],LIG=[6.66,2.14,-2.14,-6.66],CEN=[[-5.55,4.1],[0,4.1],[5.55,4.1],[-5.55,0],[0,0],[5.55,0],[-5.55,-4.1],[0,-4.1],[5.55,-4.1]],
  CRAIE=[[.2,-.35,24],[-1.35,-1.05,8],[1.45,-.55,70],[.9,-1.2,-8],[1.45,.75,-35],[-.4,1.35,4],[1.75,-.45,82],[0,-1.45,3],[-1.35,.45,-20]];
const li=Array(9).fill(1),liC=Array(9).fill(1);let flash=0,flashV=0,prochain=now()+6;

/* ---------- dessin : outils ---------- */
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function coupe(t,w){const L=[];for(const par of t.split('\n')){let l='';for(const m of par.split(' ')){const q=l?l+' '+m:m;if(c.measureText(q).width>w&&l){L.push(l);l=m}else l=q}L.push(l)}return L}
function texte(t,x,y,w,h,taille,col=CREME,f=TXT,gras=700,al='center',int=1.16){let s=taille,L;for(;;s*=.95){c.font=gras+' '+s+'px '+f;L=coupe(t,w);if(L.length*s*int<=h&&L.every(l=>c.measureText(l).width<=w*1.01)||s<6)break}
  if(L.length>1)for(let k=.55;k<1;k+=.05){const M=coupe(t,w*k);if(M.length===L.length){L=M;break}}
  c.fillStyle=col;c.textAlign=al;c.textBaseline='alphabetic';const y0=y+h/2-L.length*s*int/2+s*.86;L.forEach((l,i)=>c.fillText(l,x,y0+i*s*int));return{s,n:L.length,h:L.length*s*int}}
function laiton(x,y,w,h){const g=c.createLinearGradient(x,y,x+w*.6,y+h);g.addColorStop(0,'#fbe3a2');g.addColorStop(.3,'#b98534');g.addColorStop(.55,'#f0cb7c');g.addColorStop(.8,'#8d6122');g.addColorStop(1,'#e2b867');return g}
function panneau(x,y,w,h,e=H*.004){c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=H*.03;const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(13,38,34,.97)');g.addColorStop(1,'rgba(5,18,17,.97)');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
  c.strokeStyle=laiton(x,y,w,h);c.lineWidth=e;c.strokeRect(x+e/2,y+e/2,w-e,h-e);c.lineWidth=Math.max(1,e*.35);const m=e*2.6,q=Math.min(h*.2,H*.03);
  /* filet intérieur à angles en escalier, façon Art déco */
  c.beginPath();const X=x+m,Y=y+m,X2=x+w-m,Y2=y+h-m;c.moveTo(X+q,Y);c.lineTo(X2-q,Y);c.lineTo(X2-q,Y+q/2);c.lineTo(X2-q/2,Y+q/2);c.lineTo(X2-q/2,Y+q);c.lineTo(X2,Y+q);c.lineTo(X2,Y2-q);c.lineTo(X2-q/2,Y2-q);c.lineTo(X2-q/2,Y2-q/2);c.lineTo(X2-q,Y2-q/2);c.lineTo(X2-q,Y2);c.lineTo(X+q,Y2);c.lineTo(X+q,Y2-q/2);c.lineTo(X+q/2,Y2-q/2);c.lineTo(X+q/2,Y2-q);c.lineTo(X,Y2-q);c.lineTo(X,Y+q);c.lineTo(X+q/2,Y+q);c.lineTo(X+q/2,Y+q/2);c.lineTo(X+q,Y+q/2);c.closePath();c.stroke()}
function couvre(im,x,y,w,h,vy=.35,z=1){const r=Math.max(w/im.naturalWidth,h/im.naturalHeight)*z,sw=w/r,sh=h/r;c.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)*vy,sw,sh,x,y,w,h)}
function portrait(ci,x,y,w,h,o={}){const s=SUSPECTS[ci],e=Math.max(2,w*.035);c.save();if(o.lueur){c.shadowColor=o.lueur;c.shadowBlur=w*(.22+.08*Math.sin(now()*4))}else{c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=w*.09;c.shadowOffsetY=w*.03}c.fillStyle=laiton(x,y,w,h);c.fillRect(x-e,y-e,w+e*2,h+e*2);c.restore();c.fillStyle='#0a0f0e';c.fillRect(x-e*.35,y-e*.35,w+e*.7,h+e*.7);
  if(pret(IM[s.cle])){c.save();c.globalAlpha*=o.sombre?.28:1;couvre(IM[s.cle],x,y,w,h,.3);c.restore()}
  if(o.croix){c.save();c.globalAlpha=.55;c.fillStyle='#0a0f0e';c.fillRect(x,y,w,h);c.restore()}}
function jeton(ci,x,y,r,o={}){const s=SUSPECTS[ci];c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=r*.5;c.shadowOffsetY=r*.14;c.fillStyle=laiton(x-r,y-r,r*2,r*2);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore();c.save();c.beginPath();c.arc(x,y,r*.88,0,TAU);c.fillStyle=s.k;c.fill();c.clip();if(pret(IM[s.cle]))couvre(IM[s.cle],x-r,y-r,r*2,r*2,.42,1.25);c.restore();
  if(o.nom){c.font='700 '+r*.5+'px '+TXT;const w=Math.min(r*3.2,c.measureText(o.nom).width+r*.5);rr(x-w/2,y+r*.72,w,r*.66,r*.16);c.fillStyle='rgba(6,16,15,.93)';c.fill();c.strokeStyle=OR;c.lineWidth=Math.max(1,r*.04);c.stroke();texte(o.nom,x,y+r*.76,w*.94,r*.62,r*.5)}}
function photo(k,x,y,t,o={}){const e=t*.035;c.save();c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=t*.14;c.shadowOffsetY=t*.04;c.fillStyle=laiton(x,y,t,t);c.fillRect(x-e,y-e,t+e*2,t+e*2);c.restore();c.fillStyle='#04100e';c.fillRect(x-e*.3,y-e*.3,t+e*.6,t+e*.6);if(pret(IM[k]))couvre(IM[k],x,y,t,t,.5,o.z||1)}

/* ---------- le manoir ---------- */
function manoir(dt){const jour=G.cache.jour,nuit=G.cache.nuit;if(!jour||!nuit){if(pret(IM.jour)&&pret(IM.nuit)&&W)mesure();c.fillStyle='#050b0a';c.fillRect(0,0,W,H);return}
  const T=now();cam.k+=(cam.cible-cam.k)*Math.min(1,dt*1.7);const k=lisse(cam.k),Z=2.15,f=CEN[cam.p],fx=G.x+u2(f[0])*G.w,fy=G.y+v2(f[1])*G.h;cam.z=1+(Z-1)*k;const cx=W/2,cy=(G.haut+Math.min(H,G.bas))/2;cam.tx=(cx-fx*Z)*k;cam.ty=(cy-fy*Z)*k;
  const gros=k>.02,a=gros?IM.jour:jour,b=gros?IM.nuit:nuit,sw=gros?a.naturalWidth:a.width,sh=gros?a.naturalHeight:a.height;
  c.fillStyle='#04100c';c.fillRect(0,0,W,H);c.save();c.setTransform(cam.z,0,0,cam.z,cam.tx,cam.ty);c.drawImage(b,0,0,sw,sh,G.x,G.y,G.w,G.h);
  for(let i=0;i<9;i++){li[i]+=(liC[i]-li[i])*Math.min(1,dt*(liC[i]>li[i]?5:9));const v=li[i]*(1-.05*Math.max(0,Math.sin(T*7.3+i*2)*Math.sin(T*3.1+i*5)));if(v<.01)continue;const x0=u2(COL[i%3]),x1=u2(COL[i%3+1]),y0=v2(LIG[i/3|0]),y1=v2(LIG[(i/3|0)+1]);
    c.globalAlpha=Math.min(1,v);c.drawImage(a,x0*sw,y0*sh,(x1-x0)*sw,(y1-y0)*sh,G.x+x0*G.w,G.y+y0*G.h,(x1-x0)*G.w,(y1-y0)*G.h)}
  c.globalAlpha=1;c.restore();if(flash>.02){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=flash*.55;c.setTransform(cam.z,0,0,cam.z,cam.tx,cam.ty);c.drawImage(b,0,0,sw,sh,G.x,G.y,G.w,G.h);c.setTransform(1,0,0,1,0,0);c.globalAlpha=flash*.1;c.fillStyle='#9fc0ff';c.fillRect(0,0,W,H);c.restore()}
  pluie(T);flash=Math.max(0,flash+flashV*dt);if(flash>1){flash=1;flashV=-3}
  if(T>prochain){prochain=T+9+Math.random()*16;eclair(.7)}}
function eclair(f=1){flash=.15;flashV=14;setTimeout(()=>{flashV=9},170);setTimeout(()=>SONS.tonnerre(f),250+Math.random()*500)}
const GOU=[...Array(150)].map(()=>({x:Math.random(),y:Math.random(),p:Math.random(),v:.8+Math.random()*.7}));
/* la pluie tombe loin de nous, vers le sol : les traits filent vers le centre de l'image, et font des ronds sur la terrasse */
function pluie(T){const[x0,y0]=px(-8.6,6.35),[x1,y1]=px(8.6,-6.35);c.save();c.beginPath();c.rect(0,0,W,H);c.rect(x0,y0,x1-x0,y1-y0);c.clip('evenodd');c.lineCap='round';for(const g of GOU){const t=(T*g.v+g.p)%1,x=g.x*W,y=g.y*H,dx=(W/2-x)*.05,dy=(H/2-y)*.05;
    if(t<.55){const q=t/.55;c.globalAlpha=.32*q;c.strokeStyle='#cfe0ff';c.lineWidth=H*.0014;c.beginPath();c.moveTo(x-dx*(1-q)*2.2,y-dy*(1-q)*2.2);c.lineTo(x-dx*(1-q)*2.2+dx*.55,y-dy*(1-q)*2.2+dy*.55);c.stroke()}
    else{const q=(t-.55)/.45;c.globalAlpha=.3*(1-q);c.strokeStyle='#bcd0ee';c.lineWidth=H*.0012;c.beginPath();c.arc(x,y,H*.013*q+1,0,TAU);c.stroke()}}c.restore()}
function craie(i,k=1){const f=CRAIE[i],[x,y]=px(CEN[i][0]+f[0],CEN[i][1]+f[1]),s=G.h/18*cam.z*.92;c.save();c.translate(x,y);c.rotate(f[2]*Math.PI/180);c.scale(s,s);c.lineJoin=c.lineCap='round';
  const S=new Path2D('M-.95 -.1C-.98 -.32 -.66 -.36 -.6 -.16C-.56 -.14 -.5 -.2 -.42 -.24C-.4 -.4 -.52 -.62 -.46 -.72C-.38 -.8 -.28 -.66 -.24 -.5C-.2 -.38 -.16 -.3 .08 -.24C.3 -.24 .52 -.34 .74 -.36C.9 -.38 .98 -.5 1.06 -.44C1.1 -.34 1.02 -.2 .9 -.17C.66 -.12 .46 -.06 .3 -.02C.42 .1 .56 .3 .72 .42C.84 .46 .94 .56 .88 .64C.76 .7 .62 .62 .54 .54C.38 .4 .2 .26 .02 .2C-.12 .2 -.22 .26 -.26 .38C-.2 .56 -.12 .66 -.2 .74C-.32 .76 -.4 .56 -.46 .36C-.5 .2 -.54 .08 -.62 .08C-.74 .16 -.93 .08 -.95 -.1Z');
  for(const[l,a]of[[.1,.18],[.045,.95]]){c.globalAlpha=a*k;c.strokeStyle='#fdfcf4';c.lineWidth=l;c.stroke(S)}c.restore()}

/* ---------- textes de chaque moment ---------- */
function moment(){const d=P.d,a=now()-P.t0,V=A?.victime,L=(e,t,b)=>({e,t,b});
  switch(P.k){
   case'attente':return J.size?L('Meurtre au manoir',departA?`${J.size} invité${J.size>1?'s':''} au manoir. L’enquête commence dans ${Math.max(0,Math.ceil(departA-now()))} secondes, ou dès que vous appuyez sur « On est au complet ».`:'','Scannez le code pour entrer au manoir'):L('Meurtre au manoir','Scannez le code : chacun reçoit un personnage et un secret. L’un de vous est l’assassin.','Scannez le code pour entrer au manoir');
   case'intro':return a<8?L('Une nuit d’orage','Ce soir, tout le monde dîne au manoir pendant que l’orage gronde.','Une nuit d’orage au manoir'):a<13?L('Vingt-trois heures','Les plombs sautent… Un cri dans le noir !','Un cri dans le noir !'):L('Un meurtre !',`${V.n} est retrouvé${/^(La|Tante)/.test(V.n)?'e':''} sans vie ${dans(A.crime)}. L’arme : ${ARMES[A.arme]}. L’assassin est parmi vous.`,'L’assassin est parmi vous');
   case'lecture':return L('Votre fiche secrète','Lisez votre téléphone sans le montrer. Une seule personne a le droit de mentir : l’assassin.','Lisez votre fiche en secret');
   case'indice':{const q=A.indices[d.q],t=TRAITS[q.k].v[q.v].i;return L(`Indice ${d.q+1} sur 4 · ${PIECES[q.p][1]}`,t[1],t[1])}
   case'alibi':{const i=d.i,l=A.alibi[i];return l<0?L('Acte 1 · Où étiez-vous ?',`${qui(i)}, où étiez-vous à 23 heures, quand les plombs ont sauté ?`,'Où étiez-vous à 23 heures ?'):L('Acte 1 · Où étiez-vous ?',jeu[i].bot?`${nomJ(i).c} : « ${A.dep.findLast(x=>x.ci===jeu[i].ci)?.t||''} »`:`${qui(i)} dit : « J’étais ${dans(l)}. » Quelqu’un peut confirmer ?`,'Quelqu’un peut confirmer ?')}
   case'duo':return L('Acte 2 · Tête-à-tête','Rejoignez votre partenaire là où vos deux portraits sont affichés. Échangez vos souvenirs, à voix basse.','Rejoignez votre partenaire');
   case'choix':return L('Acte 3 · Sous la lampe','Qui faut-il interroger devant tout le monde ? Votez en secret sur votre téléphone.','Votez : qui passe sous la lampe ?');
   case'lampe':return L('Acte 3 · Sous la lampe',`${qui(d.i)}, placez-vous au centre du hall. Les autres posent les questions, et on répond tout de suite !`,'Posez toutes vos questions !');
   case'debat':return L(d.court?'Acte 2 · Les dépositions':'Acte 4 · Le grand débat',d.court?'Les autres suspects ont parlé : leurs dépositions sont dans votre carnet. Quelqu’un ment.':'Comparez vos souvenirs et les quatre indices : quelqu’un vous a menti. Qui ?','Quelqu’un vous a menti. Qui ?');
   case'vote':return L('L’accusation','Qui est l’assassin ? Votez sur votre téléphone, sans rien dire.','Votez : qui est l’assassin ?');
   case'suspense':return L('Les votes sont clos',a<A.votes.length*.7+1.5?'Voici qui vous accusez…':'Et l’assassin est…','Et l’assassin est…');
   case'verdict':return L(A.demasque?'Assassin démasqué !':'L’assassin vous a échappé !',`C’était ${nomJ(A.coupable).n.replace(/^L/,'l').replace(/^M/,'m')}${jeu[A.coupable].bot?'':(nomJ(A.coupable).f?', jouée par ':', joué par ')+jeu[A.coupable].n} !`,A.demasque?'Assassin démasqué !':'L’assassin vous a échappé !');
   case'mobile':return L('Le mobile',`${nomJ(A.coupable).m.replace('{V}',V.n)} Alors, à 23 heures, dans le noir, ${ARMES[A.arme]} a servi ${dans(A.crime)}.`,'Voilà pourquoi…');
   case'temoins':{const W_=A.charge.map(x=>`${jeu[x.i].bot?nomJ(x.i).c:jeu[x.i].n} savait : « ${nomJ(A.coupable).f?'Elle':'Il'} ${TRAITS[x.k].v[A.T[A.coupable][x.k]].lui}. »`);return L('Qui savait quoi ?',W_.join(' '),'Les témoins avaient la clé')}
   case'secret':{const s=nomJ(d.i);return L('Les petits secrets',`${qui(d.i)} avait un secret : « ${s.s[A.S[d.i]][0]} »`,'Les petits secrets du manoir')}
   case'scores':return L(A.peine?'La peine':'Affaire classée',A.peine?(A.demasque?`${jeu[A.coupable].n}, pour ce crime, la peine est lourde : ${A.peine[0].toLowerCase()+A.peine.slice(1)}`:A.peine):'Le coupable est sous les verrous. Bravo aux enquêteurs !','Nouvelle enquête dans un instant')}
  return L('','','')}
function lumieres(){const a=now()-P.t0,d=P.d,S=(v,f)=>{for(let i=0;i<9;i++)liC[i]=f&&f(i)!==undefined?f(i):v};cam.cible=0;
  switch(P.k){case'attente':S(.95);break;
   case'intro':if(a<8)S(.95);else if(a<13)S(0);else{S(0,i=>i===A.crime?1:undefined);cam.p=A.crime;cam.cible=a>14&&a<P.dur-1.2?1:0}break;
   case'lecture':S(.4,i=>i===A.crime?.9:undefined);break;
   case'indice':{const p=A.indices[d.q].p;S(.03,i=>i===p?1:undefined);cam.p=p;cam.cible=a>.6&&a<P.dur-1.6?1:0;break}
   case'alibi':S(.3,i=>i===A.alibi[d.i]?1:undefined);break;
   case'duo':S(.08,i=>d.g.some(g=>g.p===i)?1:undefined);break;
   case'lampe':S(.05,i=>i===4?1:undefined);break;
   case'choix':S(.35,i=>i===4?.9:undefined);break;case'debat':S(.85);break;case'vote':S(.4);break;case'suspense':S(0);break;case'verdict':S(.1,i=>i===A.crime?1:undefined);break;case'mobile':S(.12,i=>i===A.crime?1:undefined);break;
   default:S(.7)}}
let etI='';
function evenements(){const a=now()-P.t0;if(P.k==='intro'){const e=a<8?'a':a<13?'b':'c';if(e!==etI){etI=e;if(e==='b'){SONS.coupure();eclair(1);setTimeout(()=>SONS.cri(),1100)}if(e==='c'){SONS.indice()}}}else etI='';
  if(P.k==='suspense'){const b=Math.floor(a/(a>8?.5:.9));if(b!==P.co){P.co=b;SONS.coeur()}}}

/* ---------- les portraits autour du manoir ---------- */
function places(n){const O=[];if(G.etroit){const h=H-G.bas*1-H*.012,y=G.bas+H*.012,w=Math.min(W/n,W*.2),pw=Math.min(w*.8,h*.7/1.18),x0=(W-w*n)/2;for(let i=0;i<n;i++)O.push([x0+w*(i+.5)-pw/2,y,pw,pw*1.18,w*.96]);return O}
  const g=Math.ceil(n/2),cote=[g,n-g],hz=Math.min(H,G.bas)-G.haut,cg=g>3?2:1,lg=Math.ceil(g/cg);for(let s=0;s<2;s++){const m=cote[s],col=cg,lig=Math.ceil(m/col),larg=G.g-W*.012,cw=larg/col,ch=hz/Math.max(lg,2),pw=Math.min(cw*.8,(ch*.75)/1.2,H*.24),ph=pw*1.2;
    for(let i=0;i<m;i++){const l=i/col|0,k=i%col,dern=l===lig-1&&m%col,xx=dern?larg/2:cw*(k+.5),x=(s?G.dr+W*.004:W*.006)+xx-pw/2,y=G.haut+(hz-ch*lig)/2+ch*l+ch*.02;O.push([x,y,pw,ph,cw*.97])}}return O}
function galerie(){const att=P.k==='attente',L=att?SUSPECTS.map((_,i)=>({ci:i,p:humains().find(p=>p.ci===i)})):jeu.map((p,i)=>({ci:p.ci,p,i})),O=places(L.length),a=now()-P.t0;
  L.forEach((q,k)=>{const[x,y,w,h,cw]=O[k],s=SUSPECTS[q.ci],i=q.i,parle=(P.k==='alibi'||P.k==='lampe'||P.k==='secret')&&P.d.i===i,coup=!att&&['verdict','mobile','temoins','scores'].includes(P.k)&&i===A.coupable;let lueur=parle?'#ffe2a0':coup?'#ff5a4a':null,sombre=att&&!q.p||P.k==='secret'&&!parle||P.k==='alibi'&&!parle&&!att;
    if(P.k==='suspense'){const t0=A.votes.length*.7+1.5,b=(a-t0)/(P.dur-t0-.6);if(b>0){const n=L.length,tours=n*3+A.coupable,pos=Math.floor(tours*(1-(1-clamp(b,0,1))**2.2)+.001);sombre=pos%n!==i;lueur=sombre?null:'#ffe2a0'}}
    if(P.k==='verdict')sombre=!coup;
    portrait(q.ci,x,y,w,h,{lueur,sombre});const ph=h*.27,py=y+h+w*.05,cx=x+w/2,lw=Math.min(cw,w*1.24);c.globalAlpha=sombre?.6:1;c.fillStyle='rgba(6,18,16,.92)';c.fillRect(cx-lw/2,py,lw,ph);c.strokeStyle=coup?'#ff5a4a':s.k;c.lineWidth=Math.max(1.5,w*.014);c.strokeRect(cx-lw/2,py,lw,ph);
    const nom=q.p?(q.p.bot?'Suspect muet':q.p.n):'Libre';texte(nom,cx,py+ph*.06,lw*.92,ph*.52,ph*.52,q.p&&!q.p.bot?'#fff':'#b9b19c');texte(s.c,cx,py+ph*.55,lw*.92,ph*.38,ph*.36,OR,TXT,600);c.globalAlpha=1;
    if(!att&&['choix','vote','lecture','duo','debat','lampe'].includes(P.k)&&!q.p.bot){const p=J.get(q.p.id),ok=p&&(P.k==='vote'||P.k==='choix'?choix(p)!==null:p.ok===P.n);if(ok){const r=w*.13;c.fillStyle='#2f9e63';c.beginPath();c.arc(x+w-r*.4,y+r*.4,r,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=r*.24;c.beginPath();c.moveTo(x+w-r*.85,y+r*.42);c.lineTo(x+w-r*.5,y+r*.78);c.lineTo(x+w+r*.08,y+r*.02);c.stroke()}}
    if(['suspense','verdict'].includes(P.k)){const vu=A.votes.filter((v,j)=>v.v===i&&(P.k!=='suspense'||a>1+j*.7)),r=w*.13;vu.forEach((v,j)=>{const X=x+r*1.05+(j%4)*r*1.95,Y=y+h-r*1.1-(j/4|0)*r*2;if(v.ci>=0)jeton(v.ci,X,Y,r);else{c.fillStyle=OR;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill();texte(v.n[0],X,Y-r,r*2,r*2,r*1.2,ENCRE)}})}
    if(P.k==='scores'){const pt=J.get(q.p.id)?.pts||0,r=w*.19;c.fillStyle=laiton(x+w-r*1.5,y-r*.3,r*2,r*2);c.beginPath();c.arc(x+w-r*.5,y+r*.6,r,0,TAU);c.fill();texte(String(pt),x+w-r*.5,y-r*.35,r*1.8,r*2,r*1.25,ENCRE,TITRE,400)}})}

/* ---------- ce qui se passe sur le plan ---------- */
function plan(){const a=now()-P.t0,u=G.h/18,d=P.d;if(P.k==='attente')return salon();if(!A)return;
  if(P.k!=='intro'||a>13)craie(A.crime,P.k==='intro'?lisse((a-14)/1.5):1);
  /* photos des indices déjà trouvés, posées dans leur pièce */
  const z=cam.z;for(let q=0;q<A.vus;q++){const I=A.indices[q];if(P.k==='indice'&&(q===d.q||cam.k>.05)||P.k==='duo'&&d.g.some(g=>g.p===I.p)||P.k==='debat'||P.k==='vote')continue;const [x,y]=px(CEN[I.p][0]-1.75,CEN[I.p][1]+1.0),t=u*1.75;photo(I.v,x-t/2,y-t/2,t,{z:1.25})}
  const mur=['mobile','verdict'].includes(P.k)?[]:A.alibi;for(let p=0;p<9;p++){if(P.k==='duo'||P.k==='indice'||P.k==='lampe'||P.k==='secret'||P.k==='temoins')break;const L=mur.map((l,i)=>l===p?i:-1).filter(i=>i>=0),r=u*(L.length>2?.66:.8);L.forEach((i,k)=>{const [x,y]=px(CEN[p][0]+(k-(L.length-1)/2)*(L.length>2?1.5:2.1)+.55*(A.indices.slice(0,A.vus).some(I=>I.p===p)?1:0),CEN[p][1]-.75);jeton(jeu[i].ci,x,y,r*(P.k==='alibi'&&i===d.i?1.15:1),{nom:jeu[i].bot?nomJ(i).c:jeu[i].n})})}
  if(P.k==='duo')for(const g of d.g){const n=g.g.length;g.g.forEach((i,k)=>{const[x,y]=px(CEN[g.p][0]+(k-(n-1)/2)*(n>2?1.7:2.3),CEN[g.p][1]);jeton(jeu[i].ci,x,y,u*(n>2?.85:1.08),{nom:jeu[i].n})})}
  if(P.k==='lampe'){const[x,y]=px(0,0),R=u*3.1,s=now();c.save();const g=c.createRadialGradient(x,y,R*.2,x,y,R*1.35);g.addColorStop(0,'rgba(255,240,196,.6)');g.addColorStop(.7,'rgba(255,224,150,.28)');g.addColorStop(1,'rgba(255,214,130,0)');c.globalCompositeOperation='lighter';c.fillStyle=g;c.beginPath();c.arc(x,y,R*1.35,0,TAU);c.fill();c.restore();c.strokeStyle=OR;c.lineWidth=u*.07;c.setLineDash([u*.42,u*.26]);c.lineDashOffset=-s*u*.4;c.beginPath();c.arc(x,y,R*.82,0,TAU);c.stroke();c.setLineDash([]);jeton(jeu[d.i].ci,x,y-u*.15,u*1.35,{nom:jeu[d.i].n})}
  /* grande carte : l'arme, l'indice, l'assassin, le secret */
  const cy=(G.haut+Math.min(H,G.bas))/2,carte=(k,titre,t0,fin)=>{const e=lisse((a-t0)/.7)*(1-lisse((a-fin)/.6));if(e<=0)return;const t=H*.47*Math.min(1,W/H*.95),q=t*(.7+.3*e);c.save();c.globalAlpha=e;c.translate(W/2,cy);c.rotate((1-e)*-.12);panneau(-q*.56,-q*.61,q*1.12,q*1.24);photo(k,-q*.5,-q*.555,q,{z:1.12});texte(titre,0,q*.468,q*1.0,q*.13,q*.085,OR,TITRE,400);c.restore()};
  if(P.k==='intro'&&a>16.5)carte(A.arme,'L’arme du crime',16.5,P.dur-1.4);if(P.k==='indice'){const I=A.indices[d.q];carte(I.v,TRAITS[I.k].v[I.v].i[0],2.4,P.dur-1.5)}
  if(P.k==='verdict'||P.k==='mobile'||P.k==='secret'){const i=P.k==='secret'?d.i:A.coupable,e=P.k==='mobile'?1:lisse(a/.6),h=H*.5*Math.min(1,W/H*.95),w=h/1.2;c.save();c.globalAlpha=e;c.translate(W/2,cy-h*.02);c.scale(.8+.2*e,.8+.2*e);panneau(-w*.57,-h*.56,w*1.14,h*(P.k==='secret'?1.24:1.12));portrait(jeu[i].ci,-w/2,-h/2,w,h,{lueur:P.k==='secret'?null:'#ff5a4a'});c.restore();
    if(P.k!=='secret'){const b=P.k==='mobile'?1:lisse((a-1.6)/.35);if(b>0){c.save();c.translate(W/2,cy);c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();c.translate(0,-(1-b)*h);for(let k=0;k<6;k++){const X=-w/2+w*(k+.5)/6,g=c.createLinearGradient(X-w*.022,0,X+w*.022,0);g.addColorStop(0,'#1b2023');g.addColorStop(.35,'#aab3ba');g.addColorStop(1,'#15191b');c.fillStyle=g;c.fillRect(X-w*.022,-h/2,w*.044,h)}for(const Y of[-.42,.36]){const g=c.createLinearGradient(0,h*Y,0,h*(Y+.05));g.addColorStop(0,'#aab3ba');g.addColorStop(1,'#15191b');c.fillStyle=g;c.fillRect(-w/2,h*Y,w,h*.045)}c.restore()}
      if(P.k==='mobile'){const t=h*.42;photo(A.arme,W/2+w*.42,cy+h*.12,t)}}
    if(P.k==='secret')texte(nomJ(i).c,W/2,cy+h*.525,w*.96,h*.11,h*.075,OR,TITRE,400)}
  if(P.k==='temoins'||P.k==='scores')tableau();
  if(P.k==='debat'||P.k==='vote')bandeau()}
/* pendant le débat, les quatre indices restent alignés au centre du manoir */
function bandeau(){const t=G.h*.085*cam.z,n=A.vus,g=t*.24,w=n*t+(n-1)*g,y=px(0,2.2)[1]+t*.16,x=W/2-w/2;panneau(x-t*.18,y-t*.16,w+t*.36,t*1.56);for(let q=0;q<n;q++){const I=A.indices[q];photo(I.v,x+q*(t+g),y,t,{z:1.3});texte(TRAITS[I.k].v[I.v].c,x+q*(t+g)+t/2,y+t*1.06,t*1.16,t*.26,t*.17,CREME)}}
function tableau(){const cy=(G.haut+Math.min(H,G.bas))/2;if(P.k==='temoins'){const t=H*.2,n=4,g=t*.2,w=n*t+(n-1)*g,x=W/2-w/2,y=cy-t*.75;panneau(x-t*.2,y-t*.2,w+t*.4,t*1.95);A.indices.forEach((I,q)=>{const X=x+q*(t+g),ch=A.charge.filter(z=>z.k===I.k);photo(I.v,X,y,t,{z:1.2});texte(TRAITS[I.k].v[I.v].c,X+t/2,y+t*1.05,t*1.1,t*.2,t*.14,CREME);if(ch.length)jeton(jeu[ch[0].i].ci,X+t/2,y+t*1.47,t*.19);else texte('Personne ne savait',X+t/2,y+t*1.3,t,t*.3,t*.11,'#b9b19c',TXT,600)});return}
  const L=[...J.values()].filter(vivant).sort((a,b)=>b.pts-a.pts).slice(0,5),w=Math.min(W*.4,H*.72),h=H*.085,y=cy-h*(L.length+1)/2;panneau(W/2-w/2,y-h*.35,w,h*(L.length+1)+h*.6);texte('Meilleurs enquêteurs',W/2,y-h*.1,w*.86,h*.85,h*.56,OR,TITRE,400);L.forEach((p,i)=>{const Y=y+h*(i+1);if(p.ci>=0)jeton(p.ci,W/2-w*.38,Y+h*.42,h*.36);texte(p.n,W/2-w*.27,Y,w*.45,h*.85,h*.46,CREME,TXT,700,'left');texte(p.pts+(p.pts>1?' points':' point'),W/2+w*.43,Y,w*.3,h*.85,h*.42,OR,TXT,700,'right')})}
let qrCv=null;
function qr(){const i=Math.max(0,relaisOk),R=new URLSearchParams(location.search).get('relais'),u=new URL('m.html',location.href);u.search=paramsManette(R);u.hash=code+'-'+i;if(qrUrl===u.href)return;qrUrl=u.href;const q=qrcode(0,'M');q.addData(qrUrl);q.make();const n=q.getModuleCount(),s=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=(n+6)*s;const x=qrCv.getContext('2d');x.fillStyle='#fffaf0';x.fillRect(0,0,qrCv.width,qrCv.height);x.fillStyle='#0a1a17';for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(q.isDark(a,b))x.fillRect((b+3)*s,(a+3)*s,s,s)}
function salon(){qr();const t=G.h*.3,cy=(G.haut+Math.min(H,G.bas))/2,x=W/2-t/2,y=cy-t*.56;panneau(x-t*.13,y-t*.13,t*1.26,t*1.44);if(relaisOk>=0)c.drawImage(qrCv,x,y,t,t);else texte('Connexion…',W/2,y,t,t,t*.13);texte('Code '+code,W/2,y+t*1.03,t,t*.24,t*.15,OR,TITRE,400)}

/* ---------- panneau du haut et rappel retourné en bas ---------- */
function haut(){const m=moment(),x=W*.012,y=H*.014,w=W-2*x,h=Math.max(H*.12,G.haut-H*.03-y),a=now()-P.t0;panneau(x,y,w,h);const te=h*.22;texte(m.e,W/2,y+h*.075,w*.7,te,te*.98,OR,TITRE,400);texte(m.t,W/2,y+h*.3,w*.945,h*.61,h*.34,CREME,TXT,700,'center',1.1);
  if(P.k!=='attente'&&P.dur){const r=clamp(1-a/P.dur,0,1),s=Math.max(0,Math.ceil(P.dur-a)),long=['lecture','alibi','duo','choix','lampe','debat','vote'].includes(P.k);c.fillStyle='rgba(230,187,98,.22)';c.fillRect(x+w*.03,y+h*.925,w*.94,h*.03);c.fillStyle=long&&s<=10?'#ff6a52':OR;c.fillRect(x+w*.03,y+h*.925,w*.94*r,h*.03);
    if(long){texte(s>=60?Math.floor(s/60)+' min '+String(s%60).padStart(2,'0'):s+' s',x+w*.965,y+h*.09,w*.12,te,te*.8,s<=10?'#ff8a72':CREME,TXT,700,'right');const[ok,b]=besoin();if(b>1&&P.k!=='alibi')texte((P.k==='vote'||P.k==='choix'?ok+' sur '+b+' ont voté':P.k==='lecture'?ok+' sur '+b+' prêts':ok?ok+' sur '+b+' pour continuer':''),x+w*.035,y+h*.09,w*.2,te,te*.62,'#cfc6ae',TXT,600,'left')}}
  if(!MUR&&!G.etroit&&m.b&&cam.k<.05){const hb=Math.min(H*.045,H-G.bas+H*.012);c.save();c.translate(W/2,H-hb/2-H*.004);c.rotate(Math.PI);c.font='700 '+hb*.62+'px '+TXT;const L=c.measureText(m.b).width+hb*1.6;c.fillStyle='rgba(6,20,18,.93)';c.fillRect(-L/2,-hb/2,L,hb);c.strokeStyle=OR;c.lineWidth=Math.max(1,hb*.04);c.strokeRect(-L/2,-hb/2,L,hb);texte(m.b,0,-hb/2,L,hb,hb*.62);c.restore()}}

/* ---------- boucle ---------- */
let der=now(),derT=0;
function image(){requestAnimationFrame(image);const T=now(),dt=Math.min(.1,T-der);der=T;if(!W||W!==innerWidth||H!==innerHeight)mesure();if(T-derT>.1){derT=T;tick()}
  lumieres();evenements();SONS.jazz(T,['alibi','duo','debat','lecture','attente'].includes(P.k)?.4:['choix','vote','scores','secret'].includes(P.k)?.25:0);
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;manoir(dt);if(cam.k<.12)galerie();c.globalAlpha=1;plan();haut()}
setInterval(()=>{if(document.hidden)tick()},500);

/* ---------- boutons ---------- */
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement)e.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.()};
const nomRy=()=>{$('rythme').textContent='Rythme : '+RY[ry][0]};nomRy();$('rythme').onclick=()=>{ry=(ry+1)%3;ls('ma_rythme',ry);nomRy()};
$('arret').onclick=()=>{if(P.k!=='attente')salle()};
$('nouveau').onclick=()=>{code=gen();ls('ma_code',code);J.clear();file=[];A=null;jeu=[];departA=0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};relais()};
let cal=0;const reveille=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),4000)};addEventListener('mousemove',reveille);reveille();
(async()=>{try{await navigator.wakeLock?.request('screen')}catch(e){}})();document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})});
requestAnimationFrame(image);
GEOGAME.commandes({actif:()=>P.k==='attente'?humains().length>0:!['choix','vote','alibi','suspense'].includes(P.k),suite(){if(P.k==='attente')departA=now();else P.t0=now()-P.dur},nom:()=>P.k==='attente'?'Commencer l’enquête':'Passer'}); // touches communes
window.__ecran={get code(){return code},get relaisOk(){return relaisOk},get P(){return P},get A(){return A},get jeu(){return jeu},J,get file(){return file},avance(s){P.t0-=s;if(departA)departA-=s},suite,salle};
}
