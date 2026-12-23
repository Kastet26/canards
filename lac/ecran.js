/* La disparue du lac : l'écran, projeté au sol, au mur ou affiché sur une télé. Le lac de Brumeval vu du ciel est le tableau d'enquête commun ;
   les pièces du dossier (photos, papiers, cassettes) sont réparties entre les téléphones, et personne n'a les mêmes.
   Personne n'est à l'ordinateur : les chapitres s'enchaînent seuls, l'équipe répond depuis les téléphones.
   Rien n'est écrit à l'envers, même au sol : la question est aussi sur chaque téléphone. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,lisse=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},TAU=Math.PI*2,now=()=>performance.now()/1000;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('la_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('la_code',code)}
const NMAX=12,RY=[['court',180],['normal',240],['long',360]];let ry=clamp(+(ls('la_rythme')??1)||0,0,2),voix=ls('la_voix')!=='0',derX=+(ls('la_der')??-1);
const CREME='#efe6cf',AMBRE='#f0b445',ROUGE='#c8322b',NUIT='#0b1522',ENCRE='#1d2430',VERT='#58b36b',TITRE='Oswald,"Arial Narrow",sans-serif',MACH='Elite,"Courier New",monospace',MAIN='Caveat,"Segoe Print",cursive';

/* ---------- les enquêteurs ---------- */
const J=new Map();let A=null,P={k:'attente',n:0,t0:now(),dur:0,d:{}},file=[],num=Date.now()%100000,departA=0,relaisOk=-1,qrUrl=null,qrCv=null,seulDepuis=now();
const vivant=p=>now()-p.vu<16,presents=()=>[...J.values()].filter(vivant).sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
const net=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/i.test(m.id)||!t.endsWith('/'+m.id))return;let p=J.get(m.id);const T=now();
  if(!p){if(J.size>=30)return;p={id:m.id,n:net(m.n),vu:T,arr:T,ok:-1,v:null,vs:-1};J.set(m.id,p);SONS.arrive();if(P.k==='attente')departA=Math.max(departA,T+(J.size>1?35:50))}
  p.vu=T;p.n=net(m.n);p.ok=m.ok|0;if(typeof m.v==='number'&&m.v>=0&&m.v<4){p.v=m.v|0;p.vs=m.vs|0}else p.v=null}
const choix=p=>p.vs===P.n&&p.v!==null?p.v:null;

/* ---------- le déroulé ---------- */
const mots=t=>t.split(/\s+/).length,lec=t=>Math.max(7,mots(t)*.5+3.5);
const etape=(k,dur,d={})=>({k,dur,d});
function partie(){const Pr=presents();if(!Pr.length)return;let x;do{x=Math.random()*4|0}while(x===derX&&Math.random()<.85);if(forceX>=0)x=forceX;derX=x;ls('la_der',x);
  A={x,c:-1,perm:CHAPITRES.map(C=>C.suspects?[0,1,2,3]:melange([0,1,2,3])),mains:[],etoiles:[],faits:0,acc:{},justes:[],faux:[],nb:0,gaffes:{},gage:'',pour:'',grade:'',total:0};
  file=[];INTRO.forEach((t,i)=>file.push(etape('intro',lec(t),{e:i})));
  CHAPITRES.forEach((C,c)=>{file.push(etape('titre',8,{c}),etape('fouille',RY[ry][1],{c}));if(!C.acc)file.push(etape('reponse',lec(C.fait(x))+5,{c}))});
  file.push(etape('verdict',18),etape('mobile',lec(SUSPECTS[x].mobile)+2),etape('nuit',Math.max(22,lec(recitNuit(x))+1)),etape('appel',120));
  SUSPECTS.forEach((s,i)=>{if(i!==x)file.push(etape('secret',lec(s.secret)+1,{i}))});file.push(etape('bilan',50));suite()}
function va(e){P={...e,n:++num,t0:now()};const d=P.d;
  if(P.k==='intro'){if(d.e===2){feux.length=0;salve(6)}SONS.nappe(false);if(d.e===0)SONS.chapitre()}
  if(P.k==='titre'){A.c=d.c;A.mains[d.c]=donneChapitre(d.c,A.x,presents().map(p=>p.id));SONS.chapitre();SONS.nappe(true)}
  if(P.k==='fouille'){Object.assign(d,{barre:[],err:0,gel:0,val:null,aide:0})}
  if(P.k==='reponse'){A.faits=d.c+1;d.et>0?SONS.juste():SONS.faux()}
  if(P.k==='verdict'){SONS.nappe(false);SONS.suspense()}
  if(P.k==='nuit'){feux.length=0;salve(8)}
  if(P.k==='appel'){const Pr=presents();feux.length=0;d.vus=[];d.qui=Pr.length?hasard(Pr).id:'';if(d.qui)d.vus.push(d.qui);d.tq=now();d.t1=0;SONS.sonnerie(true)}else SONS.sonnerie(false);
  if(P.k==='secret')SONS.pose();
  if(P.k==='bilan')bilan();
  diffuse(true);prives(true)}
function suite(){if(!file.length)return salle();va(file.shift())}
const liste=L=>L.length>1?L.slice(0,-1).join(', ')+' et '+L.at(-1):L[0]||'';
function bilan(){A.total=A.etoiles.reduce((a,b)=>a+(b||0),0);A.grade=GRADES.find(g=>A.total>=g[0])[1];
  const G=Object.values(A.gaffes),m=Math.max(0,...G.map(g=>g.k));
  if(A.faux.length){A.pour=liste(A.faux)+(A.faux.length>1?', qui ont accusé':', qui a accusé')+' à tort';A.gage=hasard(GAGES)}
  else if(m>0){const L=G.filter(g=>g.k===m).map(g=>g.n);A.pour=liste(L)+(L.length>1?', rois':', champion')+' des fausses pistes';A.gage=hasard(GAGES)}
  else A.pour=A.gage='';SONS.juste()}
function salle(){file=[];A=null;SONS.nappe(false);SONS.sonnerie(false);for(const[id,p]of J)if(!vivant(p))J.delete(id);departA=J.size?now()+20:0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};diffuse(true);prives(true)}
/* la réponse de l'équipe : tout le monde d'accord, ou une majorité qui tient 8 secondes */
function juge(o,dernier){const d=P.d,c=d.c,bon=CHAPITRES[c].bon(A.x)===A.perm[c][o];
  if(bon)return clos([3,2,1][d.err]||1);
  for(const p of presents())if(choix(p)===o){const g=A.gaffes[p.id]||(A.gaffes[p.id]={n:p.n,k:0});g.n=p.n;g.k++}
  d.err++;d.barre.push(o);d.val=null;if(d.err>=3||dernier)return clos(0);
  d.gel=now()+7;P.n=++num;SONS.faux();diffuse(true)}
function clos(et){const c=P.d.c;A.etoiles[c]=et;const e=file.shift();e.d.et=et;va(e)}
/* le dernier chapitre : chacun accuse en secret, on compte à la fin */
function accuse(){const c=P.d.c;A.acc={};for(const p of presents()){const v=choix(p);if(v!==null)A.acc[p.id]={n:p.n,v}}
  const L=Object.values(A.acc);A.nb=L.length;A.justes=L.filter(a=>a.v===A.x).map(a=>a.n);A.faux=L.filter(a=>a.v!==A.x).map(a=>a.n);
  A.etoiles[c]=!A.nb||!A.justes.length?0:A.justes.length===A.nb?3:A.justes.length*2>A.nb?2:1;suite()}
function veille(c){/* un téléphone s'en va : ses pièces passent à quelqu'un d'autre ; un retardataire reçoit un double */
  const M=A.mains[c],Pr=presents(),[ess,ext]=CHAPITRES[c].pieces(A.x),toutes=[...ess,...ext.filter(e=>Object.values(M).some(L=>L.includes(e[0]))).map(e=>e[0])];let change=false;
  if(!Pr.length)return;
  for(const p of Pr)if(!M[p.id]){const n=q=>Pr.filter(r=>M[r.id]?.includes(q)).length;M[p.id]=[[...ess].sort((a,b)=>n(a)-n(b))[0]];change=true}
  for(const q of toutes)if(!Pr.some(p=>M[p.id].includes(q))){const p=[...Pr].sort((a,b)=>M[a.id].length-M[b.id].length)[0];M[p.id].push(q);change=true}
  if(change)prives(true)}
/* l'appel final : un téléphone sonne ; s'il ne décroche pas, un autre ; sinon c'est l'écran qui répond */
const kAppel=()=>voix?1:1.5;
function decroche(auto){const d=P.d;d.t1=now();d.auto=auto;SONS.sonnerie(false);P.dur=(d.t1-P.t0)+APPEL_FIN*kAppel()+9;
  if(auto&&voix)try{d.son=new Audio('son/appel.mp3');d.son.play().catch(()=>{})}catch(e){}
  diffuse(true)}
const PASSE={intro:1,reponse:1,mobile:1,nuit:1,secret:1,bilan:1};
function accord(){const Pr=presents(),ok=Pr.filter(p=>p.ok===P.n).length;return[ok,Math.floor(Pr.length/2)+1]}
let sec=-1,derVeille=0,forceX=-1;
function tick(){const T=now(),a=T-P.t0,Pr=presents();
  if(Pr.length)seulDepuis=T;
  if(P.k==='attente'){for(const[id,p]of J)if(!vivant(p))J.delete(id);if(!J.size){departA=0;return diffuse()}
    const[ok,b]=accord();if(ok>=b&&departA-T>5)departA=T+5;if(!departA)departA=T+50;if(T>=departA)partie();return diffuse(),prives()}
  if(T-seulDepuis>90)return salle();
  if(P.k==='fouille'){const d=P.d,c=d.c,C=CHAPITRES[c];if(T-derVeille>2){derVeille=T;veille(c)}
    if(!d.aide&&a>P.dur*.55){d.aide=1;SONS.indice();diffuse(true)}
    const r=Math.ceil(P.dur-a);if(r!==sec){sec=r;if(r<=10&&r>0)SONS.tic()}
    if(C.acc){d.nv=Pr.filter(p=>choix(p)!==null).length;if(Pr.length&&d.nv===Pr.length&&a>12&&P.dur-a>6)P.dur=a+6;if(a>=P.dur)return accuse();return diffuse(),prives()}
    if(T>=d.gel){const N4=[0,0,0,0];let n=0;for(const p of Pr){const v=choix(p);if(v!==null&&!d.barre.includes(v)){N4[v]++;n++}}
      const m=Math.max(...N4),o=N4.indexOf(m),seul=N4.filter(v=>v===m).length===1,N=Math.max(1,Pr.length);d.C=N4;
      if(a>=P.dur)return m>0&&seul?juge(o,true):clos(0);
      if(m>0&&seul&&a>12&&(m===N||m*2>N)){const besoin=m===N?2.5:8;if(!d.val||d.val.o!==o||d.val.b!==besoin)d.val={o,t0:T,b:besoin};if(T-d.val.t0>=besoin)return juge(o)}else d.val=null}
    else if(a>=P.dur)return clos(0);
    return diffuse(),prives()}
  if(P.k==='appel'){const d=P.d;if(!d.t1){const q=J.get(d.qui);
      if(q&&vivant(q)&&q.ok===P.n)decroche(0);
      else if(T-d.tq>11||!q||!vivant(q)){const reste=Pr.filter(p=>!d.vus.includes(p.id));if(d.vus.length<2&&reste.length){d.qui=hasard(reste).id;d.vus.push(d.qui);d.tq=T;diffuse(true)}else decroche(1)}}}
  if(PASSE[P.k]){const[ok,b]=accord();if(ok>=b&&a>2.5&&P.dur-a>1)P.dur=a+1}
  if(a>=P.dur)return suite();diffuse();prives()}

/* ---------- ce que l'écran envoie ---------- /e : pour tous ; /p/<id> : les pièces d'un seul téléphone */
const clients=[];let derD=0,derP=0;
const publie=(s,m)=>{const t=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+s,t,{qos:0})};
function diffuse(force){const T=now();if(!force&&T-derD<.5)return;derD=T;const d=P.d,c=A?A.c:-1,C=c>=0?CHAPITRES[c]:null,[ok,b]=accord(),a=T-P.t0,
    rev=(P.k==='verdict'&&a>=6)||['mobile','nuit','appel','secret','bilan'].includes(P.k);
  const m={ph:P.k,n:P.n,t:+(P.k==='attente'?(departA?departA-T:0):P.dur-a).toFixed(1),ok,b,vx:voix?1:0,j:presents().map(p=>[p.id,p.n]),c,fa:A?A.faits:0,x:rev?A.x:-1};
  if(C&&['titre','fouille','reponse'].includes(P.k)){m.q=C.q;m.o=A.perm[c].map(i=>C.o[i]);m.ac=C.acc?1:0}
  if(P.k==='fouille'){m.ba=d.barre;m.gel=+Math.max(0,d.gel-T).toFixed(1);m.lib=a>12?1:0;m.ai=d.aide;m.va=d.val?[d.val.o,+Math.max(0,d.val.b-(T-d.val.t0)).toFixed(1)]:null;m.er=d.err}
  if(P.k==='reponse'){m.bon=A.perm[c].indexOf(C.bon(A.x));m.et=d.et}
  if(P.k==='intro')m.e=d.e;if(P.k==='secret')m.i=d.i;
  if(P.k==='appel')m.ap=[d.qui,d.t1?(d.auto?2:1):0,d.t1?+(T-d.t1).toFixed(1):0];
  if(rev){m.ju=Object.entries(A.acc).filter(([,q])=>q.v===A.x).map(([id])=>id);m.vo=Object.keys(A.acc)}
  if(P.k==='bilan'){m.ga=A.gage;m.gp=A.pour;m.gr=A.grade;m.to=A.total;m.et=A.etoiles}
  publie('/e',m)}
function prives(force){const T=now();if(!force&&T-derP<2.5)return;derP=T;const fs=A?CHAPITRES.map((C,i)=>i<A.faits?C.fait(A.x):null):[];
  for(const p of J.values())publie('/p/'+p.id,{n:P.n,pc:A?A.mains.map(M=>M[p.id]||[]):[],fs})}
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}})))}
relais();

/* ---------- images ---------- */
const IM={};const charge=(k,src)=>{const i=new Image();i.src=src;i.decode?.().catch(()=>{});IM[k]=i};
charge('nuit','img/lac-nuit.webp');charge('vide','img/lac-vide.webp');charge('solene','img/solene.webp');charge('bidon','img/bidon.webp');SUSPECTS.forEach(s=>charge(s.cle,'img/objet-'+s.cle+'.webp'));
const pret=i=>i&&i.complete&&i.naturalWidth>0;
for(const f of['500 30px Oswald','700 30px Oswald','30px Elite','700 30px Caveat'])document.fonts?.load(f);

/* ---------- mise en page : le lac remplit l'image, le bandeau du haut porte les textes ---------- */
const cv=$('vue'),c=cv.getContext('2d');let W=0,H=0,G={};
const LX=28,LY=18.667,Y0=8.733;
function mesure(){W=cv.width=innerWidth;H=cv.height=innerHeight;const large=W/H>1.45,hp=H*(large?.21:.27),hb=H*.062,hr=MUR?0:H*.05,s=Math.max(W/LX,(H-.6*hp)/LY,Math.min(W/21.6,(H-hp-hb-hr)/11.7));
  G={s,hp,hb,hr,ox:clamp(W/2-(14-.3)*s,W-LX*s,0),oy:Math.min(hp*.6,(H-hb-hr)-(Y0+7.3)*s),cache:{},large}}
addEventListener('resize',mesure);
const px=(x,y)=>[G.ox+(x+14)*G.s,G.oy+(Y0-y)*G.s];
function fond(k,alpha=1){const im=IM[k];if(!pret(im))return;let o=G.cache[k];if(!o){o=document.createElement('canvas');o.width=Math.round(LX*G.s);o.height=Math.round(LY*G.s);const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,o.width,o.height);G.cache[k]=o}
  c.globalAlpha=alpha;c.drawImage(o,G.ox,G.oy);c.globalAlpha=1}
function dansLac(x,y){const qx=x/7.7,qy=(y+1)/3.8,r=Math.hypot(qx,qy),th=Math.atan2(qy,qx),R=1+.07*Math.sin(3*th+.7)+.05*Math.sin(5*th+2.1)+.03*Math.sin(9*th+.3)+.02*Math.sin(14*th);
  return Math.min(r/R-1,(Math.hypot((x-7.7)/1.7,(y+1)/1.25)-1)*.6)<-.06&&x<8.3&&Math.hypot(x-2.4,(y+.3)*1.15)>1.2}
const ECLATS=[];while(ECLATS.length<760){const x=-8.5+Math.random()*17,y=-5+Math.random()*8;if(dansLac(x,y))ECLATS.push([x,y,Math.random()*TAU,.5+Math.random()*1.3,Math.exp(-((x+2.2)**2/9+(y-.2)**2/5))])}
const BRUME=[...Array(8)].map((_,i)=>[-7+i*2.1,-1+Math.sin(i*2.3)*2,3+Math.random()*2,Math.random()*TAU]);
let halo=null;function tache(){if(halo)return halo;halo=document.createElement('canvas');halo.width=halo.height=128;const x=halo.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return halo}
function eauVivante(T,f=1){const s=G.s;c.save();c.globalCompositeOperation='lighter';
  /* la lune sur l'eau */
  const[mx,my]=px(-2.2,.2);c.globalAlpha=.1*f;c.drawImage(tache(),mx-s*4.5,my-s*2.6,s*9,s*5.2);
  c.fillStyle='#cfe1ff';for(const[x,y,ph,v,lune]of ECLATS){const k=Math.sin(T*v+ph);if(k<.55)continue;const[a,b]=px(x,y);c.globalAlpha=(k-.55)*2*(.22+.7*lune)*f;c.fillRect(a,b,s*.09,Math.max(1,s*.018))}
  c.restore();
  /* la brume qui dérive */
  c.save();for(const[x,y,r,ph]of BRUME){const[a,b]=px(x+Math.sin(T*.021+ph)*2.6+((T*.05+ph)%3),y+Math.cos(T*.017+ph)*1.1);c.globalAlpha=(.07+.03*Math.sin(T*.11+ph))*f;c.drawImage(tache(),a-r*s,b-r*s*.55,r*s*2,r*s*1.1)}c.restore()}

/* ---------- le feu d'artifice, vu d'en haut ---------- */
const feux=[],COULF=['#ff8a6a','#8fc4ff','#ffd97a','#a5ffb0','#ff9ad5','#fff2cf'];
function fusee(retard=0){feux.push({x:3+Math.random()*4.6,y:-2.6+Math.random()*3.4,t0:now()+retard,col:hasard(COULF),r:1.1+Math.random()*1.3,P:[...Array(46)].map(()=>[Math.random()*TAU,.55+Math.random()*.5]),son:0})}
function salve(n){for(let i=0;i<n;i++)fusee(i*1.15+Math.random()*.6)}
function artifice(T){if(!feux.length)return;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(let i=feux.length-1;i>=0;i--){const f=feux[i],a=T-f.t0;if(a<0)continue;if(a>2.6){feux.splice(i,1);continue}if(!f.son){f.son=1;SONS.fusee(.7)}
    const[cx,cy]=px(f.x,f.y),k=1-Math.exp(-a*2.6),al=clamp(1.25-a/2.1,0,1),R=f.r*G.s;
    c.globalAlpha=al*.34;c.drawImage(tache(),cx-R*3.2,cy-R*3.2,R*6.4,R*6.4);
    c.strokeStyle=f.col;c.lineWidth=Math.max(1.5,G.s*.035);c.globalAlpha=al;c.beginPath();
    for(const[an,v]of f.P){const r1=R*k*v,r0=R*Math.max(0,k-.2)*v;c.moveTo(cx+Math.cos(an)*r0,cy+Math.sin(an)*r0);c.lineTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1)}c.stroke();
    c.fillStyle='#fff';for(const[an,v]of f.P){const r1=R*k*v;c.globalAlpha=al*(.5+.5*Math.sin(T*30+an*7));c.fillRect(cx+Math.cos(an)*r1-1.5,cy+Math.sin(an)*r1-1.5,3,3)}}
  c.restore()}

/* ---------- dessin : outils ---------- */
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function coupe(t,w){const L=[];for(const par of t.split('\n')){let l='';for(const m of par.split(' ')){const q=l?l+' '+m:m;if(c.measureText(q).width>w&&l){L.push(l);l=m}else l=q}L.push(l)}return L}
function texte(t,x,y,w,h,taille,col=CREME,f=TITRE,gras=700,al='center',int=1.16){let s=taille,L;for(;;s*=.95){c.font=gras+' '+s+'px '+f;L=coupe(t,w);if(L.length*s*int<=h&&L.every(l=>c.measureText(l).width<=w*1.01)||s<6)break}
  if(L.length>1&&al==='center')for(let k=.55;k<1;k+=.05){const M=coupe(t,w*k);if(M.length===L.length){L=M;break}}
  c.fillStyle=col;c.textAlign=al;c.textBaseline='alphabetic';const y0=y+h/2-L.length*s*int/2+s*.82;L.forEach((l,i)=>c.fillText(l,x,y0+i*s*int));return{s,n:L.length,h:L.length*s*int}}
function ombre(f=1){c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=H*.018*f;c.shadowOffsetY=H*.006*f}
function etoile(x,y,r,plein){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();if(plein){c.fillStyle=AMBRE;c.fill()}else{c.strokeStyle='rgba(240,180,69,.5)';c.lineWidth=Math.max(1,r*.12);c.stroke()}}
function icone(t,x,y,s,col=CREME){c.save();c.translate(x,y);c.strokeStyle=c.fillStyle=col;c.lineWidth=Math.max(1,s*.1);c.lineJoin='round';
  if(t==='photo'){rr(-s*.5,-s*.32,s,s*.7,s*.08);c.stroke();c.beginPath();c.arc(0,s*.03,s*.19,0,TAU);c.stroke();c.fillRect(-s*.2,-s*.44,s*.4,s*.13)}
  else if(t==='papier'){rr(-s*.36,-s*.46,s*.72,s*.92,s*.04);c.stroke();for(let i=0;i<3;i++)c.fillRect(-s*.22,-s*.24+i*s*.2,s*.44,s*.06)}
  else{rr(-s*.52,-s*.33,s*1.04,s*.66,s*.07);c.stroke();for(const k of[-1,1]){c.beginPath();c.arc(k*s*.22,-s*.02,s*.1,0,TAU);c.stroke()}c.fillRect(-s*.3,s*.16,s*.6,s*.07)}
  c.restore()}
function fil(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1),mx=(x1+x2)/2,my=(y1+y2)/2+d*.1;c.save();c.lineCap='round';c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=H*.0045;c.beginPath();c.moveTo(x1,y1+H*.004);c.quadraticCurveTo(mx,my+H*.004,x2,y2+H*.004);c.stroke();
  c.strokeStyle=ROUGE;c.lineWidth=H*.0034;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();c.restore()}
function punaise(x,y,r,col=ROUGE){c.save();ombre(.4);c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(x-r*.3,y-r*.3,r*.32,0,TAU);c.fill()}
function couvre(im,x,y,w,h){const r=Math.max(w/im.naturalWidth,h/im.naturalHeight),sw=w/r,sh=h/r;c.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,x,y,w,h)}
/* un polaroïd : la photo, le nom écrit à la main dessous */
function polaroid(k,cx,cy,w,rot,o={}){const im=IM[k],ratio=o.ratio||1,m=w*.06,ph=(w-2*m)*ratio,h=ph+m+w*(o.sous?.34:.26);c.save();c.translate(cx,cy);c.rotate(rot);c.globalAlpha*=o.alpha??1;
  c.save();if(o.lueur){c.shadowColor=o.lueur;c.shadowBlur=w*(.3+.1*Math.sin(now()*5))}else ombre(1.2);c.fillStyle='#f3efe3';c.fillRect(-w/2,-h/2,w,h);c.restore();
  c.fillStyle='#10151c';c.fillRect(-w/2+m,-h/2+m,w-2*m,ph);if(pret(im)){c.save();if(o.gris)c.filter='grayscale(1) brightness(.55)';couvre(im,-w/2+m,-h/2+m,w-2*m,ph);c.restore()}
  const ty=-h/2+m+ph;if(o.nom)texte(o.nom,0,ty+w*.015,w*.9,w*(o.sous?.17:.22),w*.17,'#1d2430',MAIN,700);if(o.sous)texte(o.sous,0,ty+w*.17,w*.9,w*.15,w*.1,'#4b4a45',TITRE,500);
  if(o.tampon){c.save();c.translate(0,-h*.08);c.rotate(-.22);c.strokeStyle=c.fillStyle=o.tcol||ROUGE;c.lineWidth=w*.022;c.globalAlpha*=.9;const tw=w*.86,th=w*.22;rr(-tw/2,-th/2,tw,th,w*.02);c.stroke();texte(o.tampon,0,-th/2,tw*.92,th,th*.66,o.tcol||ROUGE,MACH,400);c.restore()}
  c.restore();if(o.pin!==false)punaise(cx+Math.sin(rot)*h*.46,cy-Math.cos(rot)*h*.46,w*.035);return h}
/* une étiquette de scellé accrochée à un endroit du lac */
function etiquette(lieu,dx,dy,l1,l2,k=1){const[x0,y0]=px(...LIEUX[lieu]),s=G.s,w=s*4.5,h=s*1.5,x=x0+dx*s,y=y0-dy*s,a=lisse(k);if(a<=0)return;c.save();c.globalAlpha=a;
  c.fillStyle=ROUGE;c.beginPath();c.arc(x0,y0,s*.11*(1+.25*Math.sin(now()*3)),0,TAU);c.fill();c.strokeStyle='rgba(200,50,43,.5)';c.lineWidth=s*.03;c.beginPath();c.arc(x0,y0,s*.28*(1+.15*Math.sin(now()*3)),0,TAU);c.stroke();
  fil(x0,y0,x-w/2+s*.2,y);c.save();c.translate(x,y+(1-a)*s*.4);c.rotate(-.035);ombre();c.fillStyle='#e6cf9c';c.beginPath();const q=s*.26;c.moveTo(-w/2+q,-h/2);c.lineTo(w/2,-h/2);c.lineTo(w/2,h/2);c.lineTo(-w/2+q,h/2);c.lineTo(-w/2,h/2-q);c.lineTo(-w/2,-h/2+q);c.closePath();c.fill();c.restore();
  c.save();c.translate(x,y+(1-a)*s*.4);c.rotate(-.035);c.fillStyle='#2a1d10';c.beginPath();c.arc(-w/2+s*.2,0,s*.06,0,TAU);c.fill();texte(l1.toUpperCase(),s*.14,-h/2+s*.07,w*.78,h*.36,h*.3,'#8a3a22',TITRE,700);texte(l2,s*.14,-h/2+h*.4,w*.8,h*.56,h*.42,'#1d2430',MAIN,700);c.restore();c.restore()}

/* ---------- le bandeau du haut ---------- */
function bandeau(al=1){const h=G.hp;c.save();c.globalAlpha=al;const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(7,12,20,.97)');g.addColorStop(1,'rgba(10,18,30,.94)');c.fillStyle=g;c.fillRect(0,0,W,h);c.fillStyle='#c9a877';c.fillRect(0,h-Math.max(2,H*.004),W,Math.max(2,H*.004));c.restore()}
function chrono(){if(!P.dur)return;const a=now()-P.t0,r=clamp(1-a/P.dur,0,1),s=Math.max(0,Math.ceil(P.dur-a)),h=G.hp,e=Math.max(3,H*.007);c.fillStyle='rgba(239,230,207,.14)';c.fillRect(0,h-e,W,e);c.fillStyle=s<=10&&P.k==='fouille'?ROUGE:AMBRE;c.fillRect(0,h-e,W*r,e);
  if(P.k==='fouille')texte(Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),W*.985,h*.05,W*.12,h*.2,h*.17,s<=10?'#ff8d82':CREME,TITRE,700,'right')}
const LETTRES='ABCD';
function options(y,h,o={}){const C=CHAPITRES[A.c],d=P.d,large=G.large,cols=large?4:2,rows=large?1:2,mg=W*.012,gw=(W-mg*(cols+1))/cols,gh=(h-(rows-1)*mg*.6)/rows,Pr=presents();
  A.perm[A.c].forEach((orig,i)=>{const x=mg+(i%cols)*(gw+mg),yy=y+Math.floor(i/cols)*(gh+mg*.6),barre=d.barre?.includes(i),bon=o.bon===i,val=d.val&&d.val.o===i;c.save();
    c.globalAlpha=barre?.42:o.bon!==undefined&&!bon?.45:1;rr(x,yy,gw,gh,gh*.12);c.fillStyle=bon?'#1f5a33':'rgba(239,230,207,.96)';ombre(.5);c.fill();c.shadowColor='transparent';
    if(val){const k=clamp((now()-d.val.t0)/d.val.b,0,1);c.save();rr(x,yy,gw,gh,gh*.12);c.clip();c.fillStyle='rgba(240,180,69,.75)';c.fillRect(x,yy,gw*k,gh);c.restore();c.lineWidth=Math.max(2,H*.005);c.strokeStyle=AMBRE;rr(x,yy,gw,gh,gh*.12);c.stroke()}
    const lw=gh*.62;rr(x+gh*.14,yy+gh*.19,lw,lw,lw*.14);c.fillStyle=bon?'#efe6cf':ENCRE;c.fill();texte(LETTRES[i],x+gh*.14+lw/2,yy+gh*.19,lw,lw,lw*.72,bon?'#1f5a33':CREME,TITRE,700);
    const tx=x+gh*.14+lw+gh*.14,tw=gw-(tx-x)-gh*.14;
    if(C.suspects){texte(C.o[orig],tx,yy+gh*.06,tw,gh*.5,gh*.36,bon?CREME:ENCRE,TITRE,700,'left');texte('dit : « '+['j’étais au hangar à bateaux','j’étais derrière mon comptoir','j’étais sur la digue','j’étais de ronde au barrage'][orig]+' »',tx,yy+gh*.5,tw,gh*.42,gh*.24,bon?'#d7e8d2':'#4b4a45',TITRE,500,'left')}
    else texte(C.o[orig],tx,yy+gh*.08,tw,gh*.84,gh*.36,bon?CREME:ENCRE,TITRE,700,'left');
    if(barre){c.strokeStyle=ROUGE;c.lineWidth=Math.max(3,gh*.07);c.beginPath();c.moveTo(x+gw*.04,yy+gh*.5);c.lineTo(x+gw*.96,yy+gh*.5);c.stroke()}
    /* les voix : un point par enquêteur */
    if(d.C&&!C.acc&&!barre&&o.bon===undefined){const n=d.C[i],r=Math.min(gh*.09,gw*.4/Math.max(1,Pr.length)/2.4);for(let k=0;k<n;k++){c.fillStyle=ROUGE;c.beginPath();c.arc(x+gw-gh*.16-k*r*2.5,yy+gh-gh*.14,r,0,TAU);c.fill()}}
    c.restore()})}
function haut(){const h=G.hp,d=P.d,a=now()-P.t0,x=W*.02,w=W*.96;let al=1;
  if(P.k==='attente'||P.k==='appel'||P.k==='bilan')return;bandeau(al);chrono();
  const L=G.large,e=(t,col=AMBRE,wm=w)=>texte(t,x,h*.04,wm,h*.17,h*(L?.13:.1),col,MACH,400,'left'),wE=W*.5-h*.3-x;
  const gros=(t,y0=.2,hh=.7,col=CREME)=>texte(t,W/2,h*y0,w,h*hh,h*.25,col,TITRE,700);
  if(P.k==='intro'){e(d.e<2?'BRUMEVAL · AUJOURD’HUI':d.e<4?'BRUMEVAL · 15 AOÛT 1996':'DOSSIER N° 96/0409 · ROUVERT');gros(INTRO[d.e])}
  else if(P.k==='titre'){const C=CHAPITRES[d.c];e('CHAPITRE '+(d.c+1)+' SUR 4');texte(C.titre,W/2,h*.16,w,h*.4,h*.34,CREME,TITRE,700);texte('Le dossier s’ouvre : de nouvelles pièces arrivent sur vos téléphones. Personne n’a les mêmes.',W/2,h*.58,w,h*.32,h*.15,'#cfd6df',TITRE,500)}
  else if(P.k==='fouille'){const C=CHAPITRES[d.c],T=now(),gel=d.gel-T,Pr=presents();e('CHAPITRE '+(d.c+1)+' · '+C.titre.toUpperCase(),AMBRE,wE);
    if(!C.acc)for(let i=0;i<3;i++)etoile(W*.5+(i-1)*h*.16,h*.12,h*.06,i<3-d.err);
    texte(C.q,W/2,h*(L?.19:.17),w,h*(L?.27:.2),h*.2,CREME,TITRE,700);options(h*(L?.47:.38),h*(L?.33:.44));
    let st,col='#cfd6df';const n=d.C?d.C.reduce((a,b)=>a+b,0):0;
    if(C.acc){const v=d.nv||0;st=a<12?'Comparez vos pièces : trois alibis tiennent, un seul s’effondre.':d.aide&&v<Pr.length?'Indice : '+C.aide:'Chacun accuse en secret sur son téléphone. '+v+' sur '+Pr.length+(v>1?' ont accusé.':' a accusé.');if(d.aide&&a>=12&&v<Pr.length)col=AMBRE}
    else if(gel>0){st='Mauvaise piste ! Reparlez-en : il vous reste '+(3-d.err)+(3-d.err>1?' essais.':' essai.');col='#ff8d82'}
    else if(d.val)st='Réponse '+LETTRES[d.val.o]+' validée dans '+Math.ceil(d.val.b-(T-d.val.t0))+' s… changez d’avis si vous n’êtes pas d’accord !',col=AMBRE;
    else if(a<12)st='Lisez, regardez, écoutez vos pièces, puis racontez-les aux autres.';
    else if(d.aide)st='Indice : '+C.aide,col=AMBRE;
    else st=n?n+' sur '+Pr.length+(n>1?' ont répondu':' a répondu')+'. Mettez-vous d’accord : la majorité valide la réponse.':'Racontez-vous vos pièces, puis répondez sur vos téléphones. La majorité valide la réponse.';
    texte(st,W/2,h*(L?.815:.835),w,h*.13,h*(L?.105:.08),col,TITRE,500)}
  else if(P.k==='reponse'){const C=CHAPITRES[d.c];e(d.et?'BONNE RÉPONSE':'TEMPS OU ESSAIS ÉPUISÉS',d.et?'#8fd69c':'#ff8d82',wE);for(let i=0;i<3;i++)etoile(W*.5+(i-1)*h*.16,h*.12,h*.06,i<d.et);
    texte(C.fait(A.x),W/2,h*(L?.2:.17),w,h*(L?.36:.3),h*.19,CREME,TITRE,700);options(h*(L?.6:.5),h*(L?.3:.42),{bon:A.perm[d.c].indexOf(C.bon(A.x))})}
  else if(P.k==='verdict'){const s=SUSPECTS[A.x];if(a<6){e('LES ACCUSATIONS SONT CLOSES');gros('Au ponton, cette nuit-là, il y avait…')}else{e('DÉMASQUÉ'+(s.f?'E':''),'#ff8d82',wE);for(let i=0;i<3;i++)etoile(W*.5+(i-1)*h*.16,h*.12,h*.06,i<A.etoiles[3]);
      texte(s.faux,W/2,h*.2,w,h*.42,h*.2,CREME,TITRE,700);
      texte(A.nb?(A.justes.length?(A.justes.length===A.nb&&A.nb>1?'Tout le monde avait vu juste !':'Bien vu : '+liste(A.justes)+'.'):'Personne ne l’avait accusé'+(s.f?'e':'')+' !'):'Personne n’a osé accuser.',W/2,h*.64,w,h*.26,h*.15,AMBRE,TITRE,500)}}
  else if(P.k==='mobile'){e('CE QUE CACHAIT '+SUSPECTS[A.x].n.toUpperCase(),'#ff8d82');gros(SUSPECTS[A.x].mobile)}
  else if(P.k==='nuit'){e('LA NUIT DU 15 AOÛT 1996');gros(recitNuit(A.x))}
  else if(P.k==='secret'){const s=SUSPECTS[d.i];e('ET LES AUTRES ? '+s.n.toUpperCase()+' · INNOCENT'+(s.f?'E':''),'#8fd69c');gros(s.secret)}}

/* ---------- le bas : les enquêteurs et ce qu'ils tiennent ---------- */
function bas(){const Pr=presents();if(!Pr.length||P.k==='appel')return;const hb=G.hb,y=H-hb,n=Pr.length,mg=W*.006,w=Math.min(W*.19,(W-mg*(n+1))/n),x0=(W-(w+mg)*n+mg)/2,M=A&&A.c>=0&&['titre','fouille'].includes(P.k)?A.mains[A.c]:null;
  c.fillStyle='rgba(6,10,17,.82)';c.fillRect(0,y-hb*.12,W,hb*1.12);
  Pr.forEach((p,i)=>{const x=x0+i*(w+mg),vote=P.k==='fouille'&&choix(p)!==null,okk=p.ok===P.n;rr(x,y,w,hb*.86,hb*.14);c.fillStyle=vote||okk?'rgba(240,180,69,.2)':'rgba(239,230,207,.1)';c.fill();c.strokeStyle=vote||okk?AMBRE:'rgba(239,230,207,.35)';c.lineWidth=Math.max(1,H*.002);c.stroke();
    const L=M?.[p.id]||[],types=[...new Set(L.map(q=>PIECES[q].t))],iw=types.length?hb*.62*types.length+hb*.1:0;texte(p.n,x+hb*.2,y+hb*.06,w-iw-hb*.3,hb*.74,hb*.46,CREME,TITRE,700,'left');
    types.forEach((t,k)=>icone(t,x+w-hb*.42-k*hb*.62,y+hb*.43,hb*.44,AMBRE))})}

/* au sol, des joueurs sont de l'autre côté de l'image : un rappel court, retourné pour eux. Au mur ou sur une télé, rien n'est à l'envers. */
function rappel(T){if(MUR||!G.hr)return;const a=T-P.t0,d=P.d,C=A&&A.c>=0?CHAPITRES[A.c]:null,q=P.k==='appel'?J.get(d.qui):null;let t='';
  switch(P.k){case'attente':t='Scannez le code avec vos téléphones pour rouvrir le dossier';break;
   case'intro':case'mobile':case'nuit':case'secret':t='Ce texte est aussi sur vos téléphones';break;
   case'titre':t='Chapitre '+(d.c+1)+' · '+C.titre+' : vos pièces arrivent sur vos téléphones';break;
   case'fouille':{const r=Math.max(0,Math.ceil(P.dur-a));t=C.q+'   '+Math.floor(r/60)+':'+String(r%60).padStart(2,'0');break}
   case'reponse':t=(d.et?'Bonne réponse : ':'La réponse : ')+C.o[C.bon(A.x)];break;
   case'verdict':t=a<6?'Au ponton, cette nuit-là, il y avait…':SUSPECTS[A.x].n+' est démasqué'+(SUSPECTS[A.x].f?'e':'')+' !';break;
   case'appel':t=d.t1?'Solène Aubry est en ligne':q?'Le téléphone de '+q.n+' sonne !':'Un téléphone sonne…';break;
   case'bilan':t=A.grade+' · '+A.total+' étoile'+(A.total>1?'s':'')+' sur 12';break}
  if(!t)return;const h=G.hr;c.save();c.translate(W/2,H-G.hb*1.12-h/2);c.rotate(Math.PI);c.fillStyle='rgba(7,12,20,.9)';c.fillRect(-W/2,-h/2,W,h);texte(t,0,-h/2,W*.96,h,h*.62,CREME,TITRE,700);c.restore()}

/* ---------- le QR code et la salle d'attente ---------- */
function qr(){const i=Math.max(0,relaisOk),R=new URLSearchParams(location.search).get('relais'),u=new URL('m.html',location.href);u.search=paramsManette(R);u.hash=code+'-'+i;if(qrUrl===u.href)return;qrUrl=u.href;const q=qrcode(0,'M');q.addData(qrUrl);q.make();const n=q.getModuleCount(),s=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=(n+6)*s;const x=qrCv.getContext('2d');x.fillStyle='#f3efe3';x.fillRect(0,0,qrCv.width,qrCv.height);x.fillStyle='#10151c';for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(q.isDark(a,b))x.fillRect((b+3)*s,(a+3)*s,s,s)}
function salon(T){qr();const n=J.size,Pr=presents();c.fillStyle='rgba(5,9,15,.5)';c.fillRect(0,0,W,H);
  /* le titre, tapé à la machine, et le tampon */
  const th=H*.2;bandeau(1);texte('LA DISPARUE DU LAC',W/2,H*.012,W*.9,th*.62,th*.5,CREME,MACH,400);
  texte(n?n+(n>1?' enquêteurs. ':' enquêteur. ')+(departA?'L’enquête commence dans '+Math.max(0,Math.ceil(departA-T))+' s, ou dès que vous touchez « On est au complet ».':''):'Brumeval, été 1996. Une monitrice de voile disparaît pendant le feu d’artifice. Trente ans après, vous rouvrez le dossier.',W/2,th*.62,W*.92,th*.4,th*.2,n?AMBRE:'#cfd6df',TITRE,500);
  const large=G.large,zy=G.hp+H*.03,zh=H-G.hb-G.hr-zy-H*.03,t=Math.min(zh*.62,W*(large?.26:.3)),qx=large?W*.72:W*.765,qy=zy+zh*.46;
  /* la photo de Solène */
  const pw=Math.min(W*(large?.4:.46),zh*1.02),pcx=large?W*.3:W*.265;polaroid('solene',pcx,zy+zh*.49,pw,-.045,{ratio:.75,nom:'Solène, 15 août 1996'});
  c.save();c.translate(pcx+pw*.2,zy+zh*.49-pw*.2);c.rotate(-.2);c.globalAlpha=.88;const tw=pw*.5,tth=pw*.13;c.strokeStyle=ROUGE;c.lineWidth=pw*.012;rr(-tw/2,-tth/2,tw,tth,pw*.01);c.stroke();texte('AFFAIRE CLASSÉE',0,-tth/2,tw*.92,tth,tth*.6,ROUGE,MACH,400);c.restore();
  /* le code à scanner, sur une fiche */
  c.save();c.translate(qx,qy);c.rotate(.03);ombre(1.2);c.fillStyle='#f3efe3';c.fillRect(-t*.6,-t*.74,t*1.2,t*1.5);c.restore();c.save();c.translate(qx,qy);c.rotate(.03);
  texte('Scannez pour enquêter',0,-t*.72,t*1.1,t*.17,t*.12,ENCRE,TITRE,700);if(relaisOk>=0&&qrCv)c.drawImage(qrCv,-t*.5,-t*.54,t,t);else texte('Connexion…',0,-t*.5,t,t,t*.12,ENCRE);
  texte('Code '+code,0,t*.47,t,t*.14,t*.11,'#8a3a22',MACH,400);texte('De 1 à 12 téléphones · environ 20 minutes',0,t*.6,t*1.1,t*.1,t*.065,'#4b4a45',TITRE,500);c.restore();punaise(qx+Math.sin(.03)*t*.7,qy-t*.7,t*.03)}

const COMBINE=new Path2D('M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.58 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z');
/* ---------- les scènes ---------- */
const POSE={yann:[3.9,-5.42,.05,'hangar'],mado:[-8.3,-5.45,-.06,'guinguette'],gerard:[-8.6,2.2,.05,'village'],bruno:[8.4,2.1,-.04,'barrage']},ROLE=['Loueur de barques','Patronne de la guinguette','Maire, patron des tanneries','Gardien du barrage'];
function suspects(k=1,o={}){SUSPECTS.forEach((s,i)=>{const[x,y,r,lieu]=POSE[s.cle],[a,b]=px(x,y),w=G.s*2.6,[lx,ly]=px(...LIEUX[lieu]),q=clamp(k*4-i,0,1);if(q<=0)return;
    const vu=o.x!==undefined;c.save();c.globalAlpha=lisse(q);fil(a+Math.sin(r)*w*.57,b-w*.57,lx,ly);
    polaroid(s.cle,a,b+(1-lisse(q))*G.s,w,r,{nom:s.c,sous:ROLE[i],alpha:1,gris:vu&&i!==o.x,lueur:vu&&i===o.x?'#ff4a3a':null,tampon:vu&&i===o.x?(s.f?'DÉMASQUÉE':'DÉMASQUÉ'):null});c.restore()})}
function epingles(){if(!A)return;const k=P.k==='reponse'?clamp((now()-P.t0-1.2)/1.2,0,1):1;CHAPITRES.forEach((C,i)=>{if(!C.pin||i>=A.faits)return;const[l,a,b]=C.pin(A.x),dern=i===A.faits-1&&P.k==='reponse';etiquette(l,...({ponton:[-2.9,1.7],bidon:[-.6,2.3],gare:[1.6,2.3]})[l],a,b,dern?k:1)})}
function anneau(lieu,T,col='#ffd97a',r=1){const[x,y]=px(...LIEUX[lieu]);c.save();c.strokeStyle=col;for(let i=0;i<3;i++){const k=((T*.6+i/3)%1);c.globalAlpha=(1-k)*.9;c.lineWidth=G.s*.06;c.beginPath();c.arc(x,y,G.s*(.2+k*r),0,TAU);c.stroke()}c.restore()}
function scene(T){const a=T-P.t0,d=P.d;
  if(P.k==='attente'){fond('nuit');eauVivante(T);return salon(T)}
  if(P.k==='intro'){const e=d.e;
    if(e<2){fond('vide');if(e===1){anneau('bidon',T);const k=lisse((a-1)/1.2),[x,y]=px(-3.4,.4);if(k>0){c.save();c.globalAlpha=k;const[bx,by]=px(...LIEUX.bidon);fil(x+G.s*2.2,y,bx,by);polaroid('bidon',x,y+(1-k)*G.s,G.s*5.6,-.04,{ratio:.75,nom:'Le bidon de Solène'});c.restore()}}}
    else{fond('vide');fond('nuit',e===2?lisse(a/2.5):1);eauVivante(T,e===2?lisse(a/2.5):1);artifice(T);if(e===2&&feux.length<3&&a>3)fusee();
      if(e===2){const k=lisse((a-2.5)/1.2),[x,y]=px(-3.6,.3);if(k>0){c.save();c.globalAlpha=k;polaroid('solene',x,y+(1-k)*G.s,G.s*5.4,.035,{ratio:.75,nom:'Solène Aubry, 23 ans'});c.restore()}}
      if(e===3){anneau('libellule',T,'#ffd97a',.8);suspects(a/1.6)}
      if(e===4){suspects(9);c.fillStyle='rgba(5,9,15,.25)';c.fillRect(0,0,W,H)}}
    return}
  fond('nuit');eauVivante(T);artifice(T);
  if(['titre','fouille','reponse'].includes(P.k)){suspects(9);epingles();
    if(P.k==='titre'){/* les pièces sortent du dossier et filent vers les enquêteurs */const Pr=presents(),M=A.mains[d.c]||{},n=Pr.length,mg=W*.006,w=Math.min(W*.19,(W-mg*(n+1))/n),x0=(W-(w+mg)*n+mg)/2,[sx,sy]=[W/2,G.hp+(H-G.hp-G.hb-G.hr)*.42];
      c.save();const kk=lisse(a/.8)*(1-lisse((a-6.6)/1));c.globalAlpha=kk;c.translate(sx,sy);c.rotate(-.03);ombre(1.4);c.fillStyle='#c9a877';const dw=G.s*5.2,dh=G.s*3.5;c.fillRect(-dw/2,-dh/2,dw,dh);c.shadowColor='transparent';c.fillStyle='#b08f5e';c.fillRect(-dw/2,-dh/2,dw*.34,dh*.16);texte('DOSSIER N° 96/0409',0,-dh*.26,dw*.9,dh*.24,dh*.14,'#3a2a14',MACH,400);texte('Chapitre '+(d.c+1),0,-dh*.02,dw*.9,dh*.3,dh*.22,'#3a2a14',MAIN,700);texte(CHAPITRES[d.c].titre,0,dh*.2,dw*.9,dh*.24,dh*.15,'#5a2a1a',TITRE,700);c.restore();
      Pr.forEach((p,i)=>(M[p.id]||[]).forEach((q,j)=>{const t0=1.6+i*.28+j*.2,k=lisse((a-t0)/1.1);if(k<=0||k>=1)return;const tx=x0+i*(w+mg)+w/2,ty=H-G.hb*.5,x=mix(sx,tx,k),y=mix(sy,ty,k)-Math.sin(k*Math.PI)*H*.12,s=G.s*(1.1-.55*k);c.save();c.translate(x,y);c.rotate(k*2+j);ombre(.6);c.fillStyle='#f3efe3';c.fillRect(-s*.5,-s*.38,s,s*.76);c.shadowColor='transparent';icone(PIECES[q].t,0,0,s*.55,ENCRE);c.restore();if(Math.abs(k-.06)<.03)SONS.machine()}))}
    return}
  if(P.k==='verdict'){c.fillStyle='rgba(5,9,15,.62)';c.fillRect(0,0,W,H);const rev=a>=6,n=4,w=Math.min(W*.2,(H-G.hp-G.hb-G.hr)*.5),esp=Math.min(W*.235,w*1.22),cy=G.hp+(H-G.hp-G.hb-G.hr)*.5;
    SUSPECTS.forEach((s,i)=>{const x=W/2+(i-1.5)*esp,sus=a<6&&Math.floor(a*(2.4+a*.35))%4===i,g=rev&&i===A.x?1.12+.03*Math.sin(T*4):1;
      polaroid(s.cle,x,cy+(sus?-H*.012:0),w*g,(i-1.5)*.03,{nom:s.n,sous:s.r.split(',')[0],gris:rev&&i!==A.x,lueur:rev&&i===A.x?'#ff4a3a':sus?'#f0b445':null,tampon:rev?(i===A.x?(s.f?'DÉMASQUÉE':'DÉMASQUÉ'):'INNOCENT'+(s.f?'E':'')):null,tcol:rev&&i!==A.x?'#2c7a44':ROUGE})});
    if(rev&&!d.son){d.son=1;SONS.revele()}return}
  if(P.k==='mobile'){suspects(9,{x:A.x});etiquette('bidon',-.6,2.3,'On jetait ici',SUSPECTS[A.x].dechet);return}
  if(P.k==='nuit'){suspects(9,{x:A.x});if(feux.length<4&&a<14)fusee();anneau('ponton',T,'#ff6a5a');etiquette('ponton',-2.9,1.7,'23 h 30',SUSPECTS[A.x].c+' attend…');
    if(a>5){anneau('libellule',T,'#ffd97a',.8);etiquette('libellule',1.9,2.5,'La barque part','vide, à la dérive',(a-5)/1)}
    if(a>9){/* Solène marche jusqu'à la gare */const R=[[2.4,-1.4],[3.2,-3.2],[4.4,-4.6],[5.6,-6.0],[6.5,-6.8]],k=clamp((a-9)/7,0,1)*(R.length-1),i=Math.min(R.length-2,Math.floor(k)),f=k-i;c.save();c.setLineDash([G.s*.18,G.s*.16]);c.strokeStyle='#ffd23a';c.lineWidth=G.s*.07;c.beginPath();R.slice(0,i+1).forEach((p,j)=>{const[x,y]=px(...p);j?c.lineTo(x,y):c.moveTo(x,y)});const[x,y]=px(mix(R[i][0],R[i+1][0],f),mix(R[i][1],R[i+1][1],f));c.lineTo(x,y);c.stroke();c.setLineDash([]);c.fillStyle='#ffd23a';c.shadowColor='#ffd23a';c.shadowBlur=G.s*.5;c.beginPath();c.arc(x,y,G.s*.16,0,TAU);c.fill();c.restore();if(a>15)etiquette('gare',1.6,2.3,'Train de 5 h 47','une jeune femme seule',(a-15)/1)}
    return}
  if(P.k==='appel'){c.fillStyle='rgba(5,9,15,.8)';c.fillRect(0,0,W,H);const q=J.get(d.qui),nom=q?q.n:'';
    if(!d.t1){/* un téléphone sonne */const r=Math.min(W,H)*.11,x=W/2,y=H*.45,tr=Math.sin(T*38)*r*.05*(Math.sin(T*2.4)>0?1:0);c.save();c.translate(x+tr,y);for(let i=0;i<3;i++){const k=(T*.8+i/3)%1;c.globalAlpha=(1-k)*.6;c.strokeStyle='#58b36b';c.lineWidth=r*.06;c.beginPath();c.arc(0,0,r*(1+k*1.3),0,TAU);c.stroke()}c.globalAlpha=1;c.fillStyle='#3fa457';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.rotate(Math.sin(T*38)*.12*(Math.sin(T*2.4)>0?1:0));c.scale(r/11,r/11);c.translate(-12,-12);c.fillStyle='#fff';c.fill(COMBINE);c.restore();
      texte('Un téléphone sonne…',W/2,H*.07,W*.9,H*.15,H*.12,CREME,TITRE,700);texte(nom?'C’est celui de '+nom+' ! Décroche, et monte le son !':'',W/2,H*.66,W*.9,H*.12,H*.08,AMBRE,TITRE,700)}
    else{const al=T-d.t1,k=APPEL_T.filter(t=>al>=t*kAppel()).length,pw=Math.min(W*.34,H*.5);polaroid('solene',G.large?W*.2:W*.5,G.large?H*.5:H*.24,G.large?pw:pw*.6,-.04,{ratio:.75,nom:'Solène Aubry'});
      const x=G.large?W*.4:W*.06,w=G.large?W*.56:W*.88,y0=G.large?H*.16:H*.46,hh=(G.large?H*.7:H*.44)/APPEL.length;
      texte(d.auto?'APPEL DE BRETAGNE · 2026':'EN LIGNE SUR LE TÉLÉPHONE DE '+nom.toUpperCase(),x,G.large?H*.06:H*.4,w,H*.07,H*.045,'#8fd69c',MACH,400,'left');
      for(let i=0;i<k;i++){const f=i===k-1?lisse((al-APPEL_T[i]*kAppel())/.6):1;c.save();c.globalAlpha=f*(i===k-1?1:.62);texte(APPEL[i],x,y0+i*hh,w,hh*.94,hh*.6,i===k-1?CREME:'#cfd6df',MAIN,700,'left');c.restore()}}
    return}
  if(P.k==='secret'){c.fillStyle='rgba(5,9,15,.5)';c.fillRect(0,0,W,H);const s=SUSPECTS[d.i],w=Math.min(W*.3,(H-G.hp-G.hb-G.hr)*.62),k=lisse(a/.6);polaroid(s.cle,W/2,G.hp+(H-G.hp-G.hb-G.hr)*.5+(1-k)*H*.05,w,-.03,{nom:s.n,sous:s.r.split(',')[0],tampon:'INNOCENT'+(s.f?'E':''),tcol:'#2c7a44',alpha:k});return}
  if(P.k==='bilan'){c.fillStyle='rgba(5,9,15,.72)';c.fillRect(0,0,W,H);const s=SUSPECTS[A.x],w=Math.min(W*.9,H*1.5),x=(W-w)/2,y=H*.05,h=H-G.hb-G.hr-y-H*.04;c.save();ombre(1.5);c.fillStyle='#e6cf9c';c.fillRect(x,y,w,h);c.restore();c.fillStyle='#d6bd88';c.fillRect(x,y,w*.3,h*.07);
    texte('DOSSIER N° 96/0409 · LA DISPARUE DU LAC',x+w/2,y+h*.02,w*.92,h*.08,h*.05,'#5a3a1a',MACH,400);
    c.save();c.translate(x+w*.82,y+h*.16);c.rotate(-.12);c.strokeStyle='#2c7a44';c.lineWidth=h*.008;rr(-w*.13,-h*.045,w*.26,h*.09,h*.01);c.stroke();texte('RÉSOLUE',0,-h*.045,w*.25,h*.09,h*.06,'#2c7a44',MACH,400);c.restore();
    texte(A.grade,x+w*.08,y+h*.1,w*.6,h*.15,h*.11,'#2a1d10',TITRE,700,'left');
    CHAPITRES.forEach((C,i)=>{const yy=y+h*(.27+i*.065);texte((i+1)+'. '+C.titre,x+w*.08,yy,w*.44,h*.06,h*.05,'#2a1d10',TITRE,500,'left');for(let k=0;k<3;k++){c.save();const ex=x+w*.56+k*h*.055,ey=yy+h*.03;c.beginPath();for(let q=0;q<10;q++){const an=-Math.PI/2+q*Math.PI/5,r=(q%2?.45:1)*h*.022;c.lineTo(ex+Math.cos(an)*r,ey+Math.sin(an)*r)}c.closePath();c.fillStyle=k<(A.etoiles[i]||0)?'#b8860b':'rgba(90,58,26,.22)';c.fill();c.restore()}});
    texte(A.total+' étoile'+(A.total>1?'s':'')+' sur 12',x+w*.83,y+h*.27,w*.26,h*.26,h*.07,'#8a3a22',MAIN,700);
    texte('Solène fuyait '+s.n+'. Elle vit en Bretagne, et elle rentre à Brumeval.',x+w*.08,y+h*.535,w*.84,h*.07,h*.045,'#8a2a1a',TITRE,700,'left');
    if(A.gage){texte('Gage pour '+A.pour+' :',x+w/2,y+h*.63,w*.86,h*.07,h*.045,'#2a1d10',TITRE,700);texte(A.gage,x+w/2,y+h*.7,w*.86,h*.17,h*.075,'#1d2430',MAIN,700)}
    else texte('Aucune fausse piste, aucun innocent accusé : pas de gage. Toute l’équipe lève son verre à Solène !',x+w/2,y+h*.64,w*.86,h*.22,h*.07,'#1d2430',MAIN,700);
    texte('Une nouvelle enquête commence dans '+Math.max(0,Math.ceil(P.dur-a))+' s. La vérité est tirée au sort à chaque partie.',x+w/2,y+h*.88,w*.9,h*.07,h*.036,'#5a3a1a',TITRE,500);return}}

/* ---------- boucle ---------- */
let der=now(),derT=0;
function image(){requestAnimationFrame(image);const T=now();if(!W||W!==innerWidth||H!==innerHeight)mesure();if(T-derT>.1){derT=T;tick()}
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#05090f';c.fillRect(0,0,W,H);scene(T);haut();bas();rappel(T)}
setInterval(()=>{if(document.hidden)tick()},500);

/* ---------- boutons ---------- */
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement)e.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.()};
const nomRy=()=>{$('rythme').textContent='Temps par chapitre : '+RY[ry][0]+' ('+RY[ry][1]/60+' min)'};nomRy();$('rythme').onclick=()=>{ry=(ry+1)%3;ls('la_rythme',ry);nomRy()};
const nomVx=()=>{$('voix').textContent=voix?'Cassettes : avec les voix':'Cassettes : texte seulement'};nomVx();$('voix').onclick=()=>{voix=!voix;ls('la_voix',voix?1:0);nomVx();diffuse(true)};
$('arret').onclick=()=>{if(P.k!=='attente')salle()};
$('nouveau').onclick=()=>{code=gen();ls('la_code',code);J.clear();file=[];A=null;departA=0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};relais()};
let cal=0;const reveille=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),4000)};addEventListener('mousemove',reveille);reveille();
(async()=>{try{await navigator.wakeLock?.request('screen')}catch(e){}})();document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})});
requestAnimationFrame(image);
GEOGAME.commandes({actif:()=>P.k==='attente'?J.size>0:['intro','titre','reponse','verdict','mobile','nuit','secret','bilan'].includes(P.k),suite(){if(P.k==='attente')departA=now();else P.t0=now()-P.dur},nom:()=>P.k==='attente'?'Commencer l’enquête':'Passer'}); // touches communes
window.__ecran={get code(){return code},get relaisOk(){return relaisOk},get P(){return P},get A(){return A},J,get file(){return file},avance(s){P.t0-=s;if(departA)departA-=s;if(P.d.gel)P.d.gel-=s;if(P.d.val)P.d.val.t0-=s;if(P.d.tq)P.d.tq-=s;if(P.d.t1)P.d.t1-=s},suite,salle,partie,presents,
  set x(v){forceX=v},saute(k){while(file.length&&file[0].k!==k)file.shift();suite()}};
}
