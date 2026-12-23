/* Le juke-box des invités : l'écran. Le meuble est une image éclairée en direct (scene.js) ; ici, on écrit sur ses cartes, on pose la pochette,
   on fait tourner le disque et on parle aux téléphones. La liste, la playlist Spotify et la lecture sont dans moteur.js.
   Règles d'affichage de Spotify suivies : pochettes entières, sans rien dessus, titres et artistes tels quels, logo Spotify affiché. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,pl=(n,m)=>n+' '+m+(n>1?'s':'');
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('jb_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('jb_code',code)}
const nettoie=(n,l,d='')=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,l)||d,couleur=c=>(COULEURS[c]||COULEURS[0])[1];

/* ---------- téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,ver=1,derE=0,derL=0;
listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})));
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
const presents=()=>[...J.values()].filter(p=>now()-p.vu<14);
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(!p){if(J.size>=120)return;p={id:m.id,fait:new Map()};J.set(m.id,p);setTimeout(liste,150)}else if(now()-p.vu>14)setTimeout(liste,150);
  p.vu=now();p.n=nettoie(m.n,12,'Invité');p.c=clamp(m.c|0,0,COULEURS.length-1);if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20)commande(p,m)}
/* un téléphone répète sa demande tant qu'il n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
async function commande(p,m){if(p.fait.has(m.k)){const r=p.fait.get(m.k);if(r)publie('/r/'+p.id,r);return}
  p.fait.set(m.k,null);if(p.fait.size>60)p.fait.delete(p.fait.keys().next().value);let r;try{r=await(ACTIONS[m.t]?ACTIONS[m.t](p,m):{err:'inconnu'})}catch(e){console.warn(e);r={err:'spotify'}}
  r={k:m.k,...r};delete r.it;p.fait.set(m.k,r);publie('/r/'+p.id,r);etat(true)}
const moi=p=>({id:p.id,n:p.n,c:p.c});
const ACTIONS={
  cherche:(p,m)=>JUKE.cherche(nettoie(m.q,120)),
  ajoute:(p,m)=>JUKE.propose(m.i,moi(p)),
  retire:(p,m)=>JUKE.retire(m.s|0,p.id),
  coeur:(p,m)=>{const r=JUKE.coeur(m.s|0,p.id,!!m.o);if(m.o&&!r.err)SCENE.coeur(couleur(p.c),now());return r},
  envol:(p,m)=>{for(let i=0;i<clamp(m.n|0,1,4);i++)SCENE.coeur(couleur(p.c),now()+i*.3);return{ok:1}},
  passe:p=>JUKE.veutPasser(p.id,presents().length),
  relance:()=>{if(JUKE.ph==='pause'||JUKE.ph==='depart')JUKE.demarre();return{ok:1}}};
function etat(force){const T=now();if(!force&&T-derE<1.4)return;derE=T;const c=JUKE.encours(),l=JUKE.lec,ph=JUKE.ph,x=ph==='joue'||ph==='pause'?c:ph==='autre'?l:null;
  publie('/e',{ph,v:ver,np:presents().length,t:JUKE.depart?Math.max(0,Math.ceil(JUKE.depart-T)):0,c:x&&{k:x.k||0,ti:x.ti,ar:x.ar,mi:x.im||x.mi,d:x.d,p:Math.round(JUKE.pos()),n:x.p?.n||'',c:x.p?.c,id:x.p?.id||'',co:x.co?x.co.length:0},
    pa:[JUKE.passeurs().size,JUKE.besoin(presents().length),[...JUKE.passeurs()]],vp:JUKE.REG.passe,jo:JUKE.REG.joue,pn:JUKE.panne,mx:JUKE.REG.max,url:JUKE.REG.garde?JUKE.S.url:''})}
function liste(){derL=now();publie('/l',{v:ver,l:JUKE.suite().slice(0,40).map(i=>[i.k,i.id,i.ti,i.ar,i.mi,i.p.id,i.p.n,i.p.c,i.co.length]),j:JUKE.S.items.filter(i=>i.e===2).length})}
JUKE.sur((e,d)=>{if(e==='liste'){ver++;liste();etat(true);if(!$('panneau').hidden)peint()}
  else if(e==='ajout'){SON.ting();const r=JUKE.suite().indexOf(d);dep.unshift({t:now(),it:d,r});dep.length=Math.min(dep.length,4);SCENE.eclat(.8);SCENE.coeur(couleur(d.p.c),now())}
  else if(e==='morceau'){teinte(d||JUKE.lec);SCENE.eclat(1);etat(true)}
  else if(e==='passe'){saute={t:now(),n:d?d.ti:''}}
  else if(e==='playlist'&&!$('panneau').hidden)peint()});
let dep=[],saute=null;

/* ---------- images et couleurs ---------- */
const images=new Map(),image=h=>{if(!h)return null;let i=images.get(h);if(!i){i=new Image();i.crossOrigin='anonymous';i.onload=()=>i.ok=now();i.src='https://i.scdn.co/image/'+h;images.set(h,i);if(images.size>60)images.delete(images.keys().next().value)}return i.ok?i:null};
const rvb=(h,s,v)=>{const f=n=>{const k=(n+h*6)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return'#'+[5,3,1].map(n=>Math.round(f(n)*255).toString(16).padStart(2,'0')).join('')},
  tsl=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;return[d?((M===r?(g-b)/d:M===g?2+(b-r)/d:4+(r-g)/d)/6+1)%1:.08,M?d/M:0,M]};
/* les tubes prennent les deux teintes les plus vives de la pochette ; sinon, la couleur de l'invité */
function teinte(x){if(!x){SCENE.couleurs('#ff7a2a','#ff2f6a');return}const[h,s]=tsl(couleur(x.p?x.p.c:5)),d=()=>SCENE.couleurs(rvb(s<.2?.09:h,.85,1),rvb(((s<.2?.09:h)+.11)%1,.8,1));d();
  const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,24,24);const D=g.getImageData(0,0,24,24).data,B=new Float32Array(18);
    for(let k=0;k<D.length;k+=4){const M=Math.max(D[k],D[k+1],D[k+2]),m=Math.min(D[k],D[k+1],D[k+2]),d=M-m;if(M<45||d<28)continue;const h=((M===D[k]?(D[k+1]-D[k+2])/d:M===D[k+1]?2+(D[k+2]-D[k])/d:4+(D[k]-D[k+1])/d)/6+1)%1;B[Math.floor(h*18)%18]+=d/M*Math.sqrt(M/255)}
    const o=[...B.keys()].sort((a,b)=>B[b]-B[a]),a=o[0],b=o.find(k=>B[k]>B[a]*.18&&Math.min(Math.abs(k-a),18-Math.abs(k-a))>1);if(B[a]<4)return;const f=k=>rvb((k+.5)/18,.86,1);SCENE.couleurs(f(a),f(b===undefined?(a+2)%18:b))}catch(e){}};i.src='https://i.scdn.co/image/'+(x.mi||x.im)}

/* ---------- son : une petite cloche quand une chanson arrive ---------- */
const SON={ac:null,ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume()}catch(e){}},ting(){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime;for(const[f,q,v]of[[1318,0,.05],[1976,.09,.045],[2637,.09,.015]]){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+q);g.gain.linearRampToValueAtTime(v,t+q+.01);g.gain.exponentialRampToValueAtTime(.0004,t+q+.9);o.connect(g).connect(a.destination);o.start(t+q);o.stop(t+q+1)}}};

/* ---------- dessin ---------- */
const hud=$('hud'),c=hud.getContext('2d'),ENCRE='#23140c',ROUGE='#a81d26',DOUX='#6d5644',EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='Lilita,"Arial Black",system-ui,'+EMO+',sans-serif',FO='Oswald,"Arial Narrow",system-ui,'+EMO+',sans-serif';
let W=0,H=0,s=0,P=null,sx=1;
function taille(){W=innerWidth;H=innerHeight;const d=Math.min(2,devicePixelRatio||1);hud.width=W*d;hud.height=H*d;c.setTransform(d,0,0,d,0,0);P=SCENE.taille(W,H,qualite);s=H*Math.min(1,W/H/P.A);sx=W/P.A}
/* une carte du meuble, en pixels : centre et taille */
const boite=r=>({x:W/2+r[0]*sx,y:H/2-r[1]*H,w:r[2]*sx,h:r[3]*H});
const police=(z,f,g)=>c.font=(f===FT?400:g||700)+' '+z+'px '+f;
function large(t,z,f,g){police(z,f,g);return c.measureText(t).width}
/* une ligne : on réduit un peu, puis on coupe ce qui dépasse */
function ecrit(t,x,y,z,col,max,f=FO,al='center',g=700,mini=.72){t=String(t);let w=large(t,z,f,g);if(max&&w>max){const k=Math.max(mini,max/w);z*=k;w=large(t,z,f,g);if(w>max*1.002){while(t.length>2&&large(t+'…',z,f,g)>max)t=t.slice(0,-1);t=t.trimEnd()+'…'}}c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(t,x,y+z*.35);return z}
function pastille(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.lineWidth=Math.max(1,r*.12);c.strokeStyle='rgba(35,20,12,.55)';c.stroke()}
const clair=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return r*.3+g*.59+b*.11>150};
function coeurT(x,y,z,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y+z*.42);c.bezierCurveTo(x-z*.75,y-z*.08,x-z*.42,y-z*.62,x,y-z*.2);c.bezierCurveTo(x+z*.42,y-z*.62,x+z*.75,y-z*.08,x,y+z*.42);c.fill()}
const LOGO=new Path2D('M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z');
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),u=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(u===qrU)return qrC;qrU=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=10;
  qrC=document.createElement('canvas');qrC.width=qrC.height=n*k;const x=qrC.getContext('2d');x.fillStyle='#160d08';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrC}

function enseigne(T){const b=boite(P.enseigne),m=b.w*.93,ph=JUKE.ph,cu=JUKE.encours(),l=JUKE.lec,n=JUKE.suite()[0];let a='',d='',k=-1,z1=s*.079;
  dep=dep.filter(x=>T-x.t<6.5);const x=dep[dep.length-1];
  if(JUKE.panne&&ph!=='joue'&&ph!=='autre')[a,d]={aucun:['Ouvre Spotify sur cet ordinateur','La musique partira toute seule dès que l’application Spotify sera ouverte.'],premium:['Il faut Spotify Premium','Spotify n’accepte d’être piloté qu’avec un compte Premium.'],reseau:['Spotify ne répond pas','Vérifie la connexion Internet de cet ordinateur.'],trop:['Une petite seconde…','Spotify demande de ralentir.'],autre:['Spotify n’a pas lancé la chanson','Nouvel essai dans quelques secondes.']}[JUKE.panne]||['',''];
  else if(ph==='connexion')[a,d]=['Il reste à relier Spotify','Bouge la souris, puis clique sur « Réglages ».'];
  else if(x&&!(JUKE.depart&&T-x.t>3.5)){const r=JUKE.suite().indexOf(x.it);a=x.it.p.n+' ajoute « '+x.it.ti+' »';d=x.it.ar+(r<0?'':r===0?' · c’est la prochaine !':' · elle passe dans '+(r+1)+' chansons')}
  else if(saute&&T-saute.t<4)[a,d]=['Allez, on passe !','Les invités ont tranché.'];
  else if(ph==='joue'||ph==='autre'){const e=ph==='joue'?cu:l;a=e.ti;d=e.ar+(ph==='joue'?e.p.id==='*'?'':' · proposée par '+e.p.n:n?' · ensuite, vos chansons':' · en attendant vos chansons');k=JUKE.pos()/Math.max(1,l.d)}
  else if(ph==='pause')[a,d]=['La musique est en pause','Un invité peut la relancer depuis son téléphone.'];
  else if(ph==='depart'&&n)[a,d]=JUKE.REG.joue?[JUKE.depart?'La musique démarre dans '+Math.max(1,Math.ceil(JUKE.depart-T))+' s':'La musique arrive…','Pour commencer : « '+n.ti+' », proposée par '+n.p.n]:['La playlist se remplit : '+pl(JUKE.S.items.length,'chanson'),'Elle est enregistrée au fur et à mesure dans Spotify.'];
  else[a,d]=['On écoute quoi ?','Scanne, cherche ta chanson, ajoute-la : pas besoin de compte Spotify.'];
  /* un titre long passe sur deux lignes, l'artiste reste dessous */
  if(large(a,z1*.74,FT)>m){const M=a.split(' ');let bv=1e9,bi=1;for(let i=1;i<M.length;i++){const v=Math.max(large(M.slice(0,i).join(' '),50,FT),large(M.slice(i).join(' '),50,FT));if(v<bv){bv=v;bi=i}}const z=s*.05;ecrit(M.slice(0,bi).join(' '),b.x,b.y-b.h*.275,z,ENCRE,m,FT);ecrit(M.slice(bi).join(' '),b.x,b.y+b.h*.02,z,ENCRE,m,FT);ecrit(d,b.x,b.y+b.h*.29,s*.032,ROUGE,m,FO,'center',500)}
  else{ecrit(a,b.x,b.y-b.h*.13,z1,ENCRE,m,FT);ecrit(d,b.x,b.y+b.h*.25,s*.04,ROUGE,m,FO,'center',500)}
  if(k>=0){const w=b.w-s*.09,e=s*.0055,y=b.y+b.h/2-s*.0155;c.fillStyle='rgba(35,20,12,.18)';c.beginPath();c.roundRect(b.x-w/2,y-e/2,w,e,e);c.fill();c.fillStyle=ROUGE;c.beginPath();c.roundRect(b.x-w/2,y-e/2,Math.max(e,w*clamp(k,0,1)),e,e);c.fill()}}
function carteQr(){const b=boite(P.qr),q=Math.min(b.w-s*.045,b.h*.62),n=presents().length;c.imageSmoothingEnabled=false;c.drawImage(qr(),b.x-q/2,b.y-b.h/2+s*.0235,q,q);c.imageSmoothingEnabled=true;const y=b.y-b.h/2+s*.0235+q,r=b.y+b.h/2-s*.02-y,z=Math.min(s*.052,r*.27);
  if(relaisOk<0){ecrit('Connexion…',b.x,y+r*.4,z,ENCRE,b.w*.9,FT);return}/* carte étroite (projecteur 4:3) : trois lignes, écrites plus gros */
  const M=r>b.w*.75?['Scanne','et ajoute','ta chanson !']:['Scanne et ajoute','ta chanson !'],zt=Math.min(s*.052,r*.54/M.length,...M.map(t=>s*.05*b.w*.88/large(t,s*.05,FT))),pas=zt*1.12,y0=y+r*.375-pas*(M.length-1)/2;
  M.forEach((t,i)=>ecrit(t,b.x,y0+i*pas,zt,ENCRE,0,FT));ecrit('Code '+code+(n?' · '+pl(n,'invité'):''),b.x,y+r*.84,z*.62,DOUX,b.w*.9,FO,'center',500)}
/* sur les étiquettes, sans « - Remastered 2011 » ni « (feat. …) » : la fin serait coupée de toute façon */
const court=t=>t.replace(/\s+-\s+.*(remaster|version|edit|mix|live).*$/i,'').replace(/\s*[([](feat|ft|with|avec)\b.*$/i,'')||t;
function bande(r,i,o){const b=boite(r),g=b.x-b.w/2+s*.018,z=b.h*.4;c.save();c.globalAlpha=o.a??1;let x=g;
  if(o.n){const q=b.h*.245;pastille(x+q,b.y,q,o.c);ecrit(o.n,x+q,b.y,q*1.25,clair(o.c)?ENCRE:'#fff',0,FT);x+=q*2+s*.014}
  const h=o.co?s*.058:0,m=b.x+b.w/2-s*.018-h-x;if(o.seul)ecrit(o.t,b.x,b.y,z*.86,DOUX,b.w*.9,FO,'center',500);else{ecrit(o.t,x,b.y-b.h*.13,z,ENCRE,m,FO,'left',700,.56);ecrit(o.d,x,b.y+b.h*.235,z*.64,DOUX,m,FO,'left',500)}
  if(o.co){const X=b.x+b.w/2-s*.018;ecrit(o.co,X,b.y,z*.8,ROUGE,0,FT,'right');coeurT(X-large(String(o.co),z*.8,FT)-z*.42,b.y,z*.72,ROUGE)}c.restore()}
let entrees=new Map();
function bandes(T){const L=JUKE.suite(),B=P.bandes,top=L.length?[]:JUKE.S.items.filter(i=>i.co.length).sort((a,b)=>b.co.length-a.co.length||b.jt-a.jt).slice(0,4);
  for(let i=0;i<B.length;i++){const t=L[i];if(t){if(!entrees.has(t.k))entrees.set(t.k,T);bande(B[i],i,{n:i+1,c:couleur(t.p.c),t:court(t.ti),d:t.ar+' · '+t.p.n,co:t.co.length,a:clamp((T-entrees.get(t.k))*2.5,0,1)})}
    else if(i===L.length)bande(B[i],i,{seul:1,t:top.length>1?'Place libre ! Les plus aimées :':L.length?'Et toi, tu proposes quoi ?':'La prochaine, c’est la tienne'});
    else if(top.length>1&&top[i-1])bande(B[i],i,{n:'♪',c:couleur(top[i-1].p.c),t:court(top[i-1].ti),d:top[i-1].ar+' · '+top[i-1].p.n,co:top[i-1].co.length})}
  if(L.length>B.length){const b=boite(P.bandes[4]);c.fillStyle='rgba(35,20,12,.9)';const ot=L.length-B.length,t='+ '+ot+(ot>1?' autres':' autre'),z=s*.026,w=large(t,z,FO)+s*.03;c.beginPath();c.roundRect(b.x+b.w/2-w-s*.006,b.y+b.h/2-s*.010,w,s*.036,s*.018);c.fill();ecrit(t,b.x+b.w/2-w/2-s*.006,b.y+b.h/2+s*.008,z,'#fbf4e2')}}
let angle=0,vit=0;
function disque(T,dt){const[x,y,,rl]=P.disque,X=W/2+x*sx,Y=H/2-y*H,ph=JUKE.ph,cu=ph==='joue'||ph==='pause'?JUKE.encours():null,l=ph==='autre'?JUKE.lec:null,e=cu||l;vit+=((ph==='joue'||ph==='autre'?1:0)-vit)*(1-Math.exp(-dt*1.4));angle=(angle+dt*vit*2.1)%TAU;
  /* l'étiquette du disque : la couleur et le prénom de l'invité */
  const col=cu?couleur(cu.p.c):'#a81d26',R=rl*1.0,en=clair(col)?ENCRE:'#fff6e4';c.save();c.translate(X,Y);c.scale(sx/H,1);c.rotate(angle);const r=R*H;c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=r*.02;c.beginPath();c.arc(0,0,r*.92,0,TAU);c.stroke();
  ecrit(cu?cu.p.id==='*'?'Spotify':cu.p.n:'Geogame',0,-r*.42,r*.44,en,r*1.45,FT,'center',700,.4);ecrit(cu?'l’a choisie':'juke-box',0,r*.46,r*.24,en,r*1.4,FO,'center',500);c.rotate(-angle);
  /* la lumière reste fixe pendant que l'étiquette tourne */
  const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'rgba(255,240,215,.22)');g.addColorStop(.5,'rgba(255,240,215,0)');g.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.fillStyle='#cfcac2';c.beginPath();c.arc(0,0,r*.065,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=r*.02;c.stroke();c.restore();
  if(e){const b=boite(P.pochette),q=Math.min(b.w,b.h),i=image(e.im)||image(e.mi),X0=b.x-b.w/2,Y0=b.y-q/2,ra=Math.max(4,s*.0075);c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=s*.03;c.shadowOffsetY=s*.012;c.shadowOffsetX=s*.004;c.fillStyle='#1b1512';c.beginPath();c.roundRect(X0,Y0,q,q,ra);c.fill();c.restore();
    if(i){c.save();c.beginPath();c.roundRect(X0,Y0,q,q,ra);c.clip();c.imageSmoothingQuality='high';c.globalAlpha=clamp((T-i.ok)*3,0,1);c.drawImage(i,X0,Y0,q,q);c.restore()}else ecrit('♪',X0+q/2,Y0+q/2,q*.4,'#8c7a68',0,FT)}
  /* sous le disque : les cœurs et le vote pour passer */
  const[a0,a1,,ba]=P.centre,y1=H/2-ba*H-s*.0265,B=[],nb=JUKE.passeurs().size;if(cu&&cu.co.length)B.push([String(cu.co.length),1]);if(nb&&ph==='joue')B.push(['On passe ? '+nb+' / '+JUKE.besoin(presents().length),0]);
  if(B.length){const z=s*.035,L=B.map(([t,h])=>large(t,z,FO)+(h?z*1.15:0)+s*.034),tot=L.reduce((a,b)=>a+b,0)+(B.length-1)*s*.012;let X=W/2+(a0+a1)/2*sx-tot/2;B.forEach(([t,h],i)=>{c.fillStyle='rgba(20,10,8,.88)';c.beginPath();c.roundRect(X,y1-s*.026,L[i],s*.052,s*.026);c.fill();c.strokeStyle='rgba(214,190,150,.55)';c.lineWidth=1.5;c.stroke();if(h)coeurT(X+s*.017+z*.45,y1,z*.85,'#ff5a5f');ecrit(t,X+L[i]-s*.017,y1,z,'#fbf0da',0,FO,'right');X+=L[i]+s*.012})}}
function bas(){const b=boite(P.bas),z=b.h*.46,X=b.x+b.w/2-s*.022,w=large('Spotify',z,FO);ecrit('Spotify',X,b.y,z,'#191414',0,FO,'right');const k=z*1.02;c.save();c.translate(X-w-z*.3-k,b.y-k/2);c.scale(k/24,k/24);c.fillStyle='#1db954';c.fill(LOGO);c.restore();
  const lib=b.w-(w+k+s*.08),cx=b.x-b.w/2+lib/2,ph=JUKE.ph,cu=ph==='joue'?JUKE.encours():ph==='autre'?JUKE.lec:null;
  if(!MUR){/* pour ceux d'en face */const t=cu?cu.ti+' · '+cu.ar:'Scanne le QR code et ajoute ta chanson';c.save();c.translate(cx,b.y);c.rotate(Math.PI);ecrit(t,0,0,z*1.02,ENCRE,lib*.93,FT);c.restore();return}
  const n=JUKE.S.items.length;ecrit(JUKE.S.id?'Playlist « '+JUKE.S.nom+' » · '+pl(n,'chanson'):n?pl(n,'chanson')+' dans le juke-box':'La playlist de la soirée se crée avec vos chansons',b.x-b.w/2+s*.024,b.y,z*.94,ENCRE,lib*.95,FO,'left',500)}

/* ---------- boucle ---------- */
let der=now(),lent=0,qualite=1920;
function boucle(){requestAnimationFrame(boucle);const T=now(),d=T-der;der=T;const dt=clamp(d,0,.1);if(innerWidth!==W||innerHeight!==H)taille();
  if(!window.__banc&&d<.5&&qualite>960){lent=d>.036?lent+1:Math.max(0,lent-2);if(lent>70){lent=0;qualite=qualite>1280?1280:960;P=SCENE.taille(W,H,qualite)}}
  const ph=JUKE.ph;SCENE.force(ph==='joue'||ph==='autre'?1:ph==='pause'||ph==='connexion'?.45:.8);SCENE.rend(T,dt);c.clearRect(0,0,W,H);if(!SCENE.pret)return;disque(T,dt);enseigne(T);carteQr();bandes(T);bas()}
taille();teinte(JUKE.encours());boucle();setInterval(()=>{etat();if(now()-derL>9)liste();boutons()},500);
try{document.fonts.load('400 20px Lilita');document.fonts.load('700 20px Oswald');document.fonts.load('500 20px Oswald')}catch(e){}

/* ---------- boutons et réglages ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4&&$('panneau').hidden)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SON.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const nomSuite=()=>{const ph=JUKE.ph;return ph==='pause'?'Relancer la musique':ph==='joue'||ph==='autre'&&JUKE.suite().length?'Chanson suivante':'Lancer la musique'},faitSuite=()=>{const ph=JUKE.ph;ph==='joue'||ph==='autre'?JUKE.passer():JUKE.demarre()};
const peutSuite=()=>{const ph=JUKE.ph;return SPOT.on&&(ph==='joue'||ph==='pause'||JUKE.suite().length>0)};
function boutons(){$('suite').hidden=!peutSuite();$('suite').textContent=nomSuite()}
$('suite').onclick=faitSuite;GEOGAME.commandes({actif:peutSuite,suite:faitSuite,nom:nomSuite});// touches communes à tous les jeux
$('reglages').onclick=()=>ouvre();$('ferme').onclick=()=>{$('panneau').hidden=true;$('barre').hidden=false;bouge=now()};
function ouvre(){$('panneau').hidden=false;$('barre').hidden=true;document.body.classList.remove('calme');peint();JUKE.relit()}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('imsol'))$('panneau').hidden?ouvre():$('ferme').click()});
function peint(){const on=SPOT.on,dr=JUKE.droits,S=JUKE.S;$('spEtat').textContent=!on?SPOT.texte():dr?'Spotify est relié et le juke-box peut créer ta playlist.':'Spotify est relié, mais il manque une permission : créer et remplir une playlist. Un clic, tu acceptes sur la page de Spotify, et c’est fait pour de bon.';
  $('spEtat').className='etat '+(on&&dr?'ok':'ko');$('spCle').hidden=!!SPOT.cid;$('spBtn').hidden=on&&dr;$('spBtn').textContent=on?'Autoriser la playlist':'Relier Spotify';$('uri').textContent=SPOT.retour;
  $('plNom').disabled=!dr;if(document.activeElement!==$('plNom'))$('plNom').value=S.nom;$('plNom').placeholder='Juke-box du '+new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  $('plEtat').textContent=JUKE.souci==='refus'?'Spotify a refusé de créer la playlist. Le juke-box joue quand même les chansons, une par une. Essaie « Autoriser la playlist » à nouveau.':S.id?pl(S.items.length,'chanson')+' dans la playlist, enregistrée sur ton compte Spotify.':'La playlist sera créée à la première chanson.';if(JUKE.souci==='refus')$('spBtn').hidden=false;
  $('plLien').hidden=!S.id;$('plLien').href=S.url||'#';for(const g of document.querySelectorAll('.choix'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===JUKE.REG[g.dataset.k]));
  const L=JUKE.suite();$('attente').replaceChildren(...L.map(i=>{const d=document.createElement('li'),t=document.createElement('span'),b=document.createElement('button');t.textContent=i.ti+' · '+i.ar+' ('+i.p.n+')';b.type='button';b.textContent='Retirer';b.onclick=()=>JUKE.retire(i.k);d.append(t,b);return d}));$('attenteT').hidden=!L.length}
for(const g of document.querySelectorAll('.choix'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;JUKE.regle(g.dataset.k,+b.dataset.v);peint()};
$('spBtn').onclick=async()=>{if(!await SPOT.connecte(SPOT.cid||$('cid').value,'jukebox')){$('spCle').hidden=false;$('spEtat').textContent='Le Client ID doit faire 32 caractères (chiffres et lettres de a à f).'}};
$('copier').onclick=()=>navigator.clipboard?.writeText(SPOT.retour).then(()=>$('copier').textContent='Copié');$('plNom').onchange=()=>JUKE.nomme($('plNom').value);
let sur=0;$('neuve').onclick=()=>{if(now()-sur>5){sur=now();$('neuve').textContent='Clique encore pour confirmer';setTimeout(()=>$('neuve').textContent='Nouvelle playlist',5000);return}sur=0;JUKE.neuve();$('neuve').textContent='Nouvelle playlist';peint()};
if(!SPOT.on||!JUKE.droits||new URLSearchParams(location.search).has('reglages')||SPOT.etat==='refus')ouvre();
window.__ecran={J,JUKE,SON,get code(){return code},get relaisOk(){return relaisOk},get P(){return P},presents};
}
