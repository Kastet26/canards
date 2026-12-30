/* Le scanner corporel. L'image de la console est calculée d'avance (outils/console.py) ; places.js dit où sont le moniteur et la plaque.
   Deux canevas : #ecr, ce que montre le moniteur ; #pla, la main vue aux rayons et le faisceau, sur la plaque.

   DÉROULÉ   repos → la main se pose : scan (5 secondes, trois trouvailles) → calcul → rapport plein écran → repos, ou « Comparer » : une deuxième main → à deux
   LA MAIN   une paume entière perd souvent le contact aux yeux d'une tablette (pointercancel) : le scan continue alors tout seul. Levée pour de vrai, il réclame
             la main deux secondes, puis rend un rapport pour sujet impatient. Sept doigts ou plus : plusieurs mains, un rapport de groupe.
   ADRESSE   ?essai : tout va plus vite ; ?marche=1 : ouvert par la rotation de la tablette (ensemble/tablette.js) ; appui long sur le nom de la machine : les coulisses.
   CONTRAT DE LA ROTATION   window.SURPRISE = {occupe(), dernier} : vrai tant que quelqu'un est en train de s'en servir. */
'use strict';
(()=>{const $=i=>document.getElementById(i),P=new URLSearchParams(location.search),ESSAI=P.has('essai'),VITE=ESSAI?.35:1,al=(a,b)=>a+Math.random()*(b-a),ent=(a,b)=>Math.floor(al(a,b+1)),un=l=>l[Math.random()*l.length|0],dors=ms=>new Promise(r=>setTimeout(r,ms*VITE)),borne=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const lis=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k)||'{}')}}catch(e){return{...d}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const G=lis('sc_regl',{son:true,duree:5.2,reste:26});
/* les comptes de la soirée, d'un midi à l'autre */
const jour=()=>{const d=new Date(Date.now()-12*3600e3);return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};let S=lis('sc_soir',{j:0,n:0,rec:null});const soir=()=>{if(S.j!==jour())S={j:jour(),n:0,rec:null};return S};
/* sans remise : chaque texte passe une fois avant de revenir */
const sacs={},pioche=(nom,l)=>{let s=sacs[nom];if(!s||!s.length){s=l.map((_,i)=>i);for(let i=s.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]]}sacs[nom]=s}return l[s.pop()]};
/* ---------- le son */
let AC=null,B=null;function audio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();const k=AC.createDynamicsCompressor(),g=AC.createGain();g.gain.value=.95;g.connect(k);k.connect(AC.destination);B=BRUITS(AC,g)}catch(e){}if(AC&&AC.state!=='running')AC.resume().catch(()=>{})}
const bruit=(n,...a)=>{if(B&&(G.son||(n==='rayon'&&!a[0]))&&AC.state==='running')try{B[n](...a)}catch(e){}};
const signe=s=>{try{window.LUM&&LUM.vivant&&LUM.signe(s)}catch(e){}};
/* ---------- la place des choses */
let F='',J=null,W=0,H=0;const mach=$('mach'),ecr=$('ecr'),ex=ecr.getContext('2d'),pla=$('pla'),px=pla.getContext('2d'),rc=$('rCorps'),rx=rc.getContext('2d');
const im=src=>{const i=new Image();i.decoding='async';i.src=src;return i},CORPS=im('img/corps.webp'),MAIN=im('img/main.webp'),pret=i=>i.complete&&i.naturalWidth>0;
const pct=(el,r)=>{el.style.left=r[0]*100+'%';el.style.top=r[1]*100+'%';el.style.width=r[2]*100+'%';el.style.height=r[3]*100+'%'};
function place(){const vw=innerWidth,vh=innerHeight,f=vw>=vh?'L':'P';if(f!==F){F=f;J=PLACES[F];$('fond').src=`img/fond_${F}.webp`;for(const a of document.querySelectorAll('.an')){a.src=`img/${a.dataset.c}_${F}.webp`;pct(a,J.halo)}pct(ecr,J.ecran);pct($('lignes'),J.ecran);pct(pla,J.plaque);const h=J.halo;pct($('lueur'),[h[0]-h[2]*.18,h[1]-h[3]*.1,h[2]*1.36,h[3]*1.2])}
  const u=J.utile,ar=J.ar;W=Math.min(vw/u[2],vh*ar/u[3]);if(W<vw)W=Math.min(vw,W*1.12);H=W/ar;if(H<vh){H=vh;W=H*ar}
  let X=borne(vw/2-(u[0]+u[2]/2)*W,vw-W,0);const Y=borne(vh/2-(u[1]+u[3]/2)*H,vh-H,0);if(W<vw)X=(vw-W)/2;Object.assign(mach.style,{left:X+'px',top:Y+'px',width:W+'px',height:H+'px'});
  const d=Math.min(devicePixelRatio||1,2);for(const[c,r,m]of[[ecr,J.ecran,1000],[pla,J.plaque,460]]){const k=Math.min(d,m/(r[2]*W));c.width=Math.round(r[2]*W*k);c.height=Math.round(r[3]*H*k)}
  const b=rc.getBoundingClientRect(),k=Math.min(d,620/Math.max(1,b.width||vw*.33));rc.width=Math.round((b.width||vw*.33)*k);rc.height=Math.round((b.height||vh)*k);if(phase==='rapport')ajuste()}
/* ---------- dessiner */
const tmp=document.createElement('canvas'),tx=tmp.getContext('2d'),CW=250,CH=425;
/* le corps en fils de lumière, tourné de a (radians) : deux vues voisines se fondent */
function corps(g,cx,y,h,a,c,o=1){if(!pret(CORPS))return;const w=h*CW/CH,q=((a/TAU*36)%36+36)%36,i=q|0,r=q-i;tmp.width=Math.ceil(w);tmp.height=Math.ceil(h);tx.globalCompositeOperation='source-over';
  tx.globalAlpha=1;tx.globalAlpha=1-r;tx.drawImage(CORPS,i%6*CW,(i/6|0)*CH,CW,CH,0,0,w,h);if(r>.03){const n=(i+1)%36;tx.globalAlpha=r;tx.globalCompositeOperation='lighter';tx.drawImage(CORPS,n%6*CW,(n/6|0)*CH,CW,CH,0,0,w,h)}
  tx.globalAlpha=1;tx.globalCompositeOperation='source-in';tx.fillStyle=c;tx.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.globalAlpha=o;g.drawImage(tmp,cx-w/2,y);g.globalAlpha=o*.28;g.drawImage(tmp,cx-w/2-w*.025,y-h*.012,w*1.05,h*1.024);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
/* un texte qui tient dans la largeur l ; rend sa hauteur */
function mot(g,t,x,y,h,l,{c='#fff',al='left',f='Dc',o=1}={}){g.font=`700 ${h}px ${f}`;const m=g.measureText(t).width;if(m>l){h*=l/m;g.font=`700 ${h}px ${f}`}g.globalAlpha=o;g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=c;g.fillText(t,x,y);g.globalAlpha=1;return h}
/* une trouvaille un peu longue passe sur deux lignes, coupée à l'espace le plus proche du milieu */
function deux(g,t,x,y,h,l,o){g.font=`700 ${h}px Dc`;if(g.measureText(t).width<=l*1.12)return mot(g,t,x,y,h,l,o);const m=t.length/2;let c=-1;for(let i=t.indexOf(' ');i>=0;i=t.indexOf(' ',i+1))if(!/^[:!?]/.test(t.slice(i+1))&&(c<0||Math.abs(i-m)<Math.abs(c-m)))c=i;if(c<0)return mot(g,t,x,y,h,l,o);const k=h*.86;mot(g,t.slice(0,c),x,y-h*.08,k,l,o);mot(g,t.slice(c+1),x,y-h*.08+k*.98,k,l,o)}
/* le faisceau, dessiné une fois : une lame de lumière qui s'éteint sur les côtés */
const LAME=document.createElement('canvas');{LAME.width=256;LAME.height=64;const g=LAME.getContext('2d'),v=g.createLinearGradient(0,0,0,64),u=g.createLinearGradient(0,0,256,0);for(const[p,c]of[[0,'rgba(120,235,255,0)'],[.4,'rgba(120,235,255,.35)'],[.5,'rgba(240,253,255,1)'],[.6,'rgba(120,235,255,.35)'],[1,'rgba(120,235,255,0)']])v.addColorStop(p,c);g.fillStyle=v;g.fillRect(0,0,256,64);
  g.globalCompositeOperation='destination-in';for(const[p,a]of[[0,0],[.3,1],[.7,1],[1,0]])u.addColorStop(p,`rgba(0,0,0,${a})`);g.fillStyle=u;g.fillRect(0,0,256,64)}
function socle(g,cx,y,r,c,t){for(let i=0;i<3;i++){g.strokeStyle=c;g.globalAlpha=.5-.14*i;g.lineWidth=Math.max(1,r*.018);g.beginPath();g.ellipse(cx,y,r*(1+.16*i),r*(1+.16*i)*.2,0,t+i,t+i+TAU*.82);g.stroke()}g.globalAlpha=1}
function grille(g,w,h,c){g.strokeStyle=c;g.globalAlpha=.09;g.lineWidth=1;g.beginPath();const p=h/9;for(let x=p;x<w;x+=p){g.moveTo(x,0);g.lineTo(x,h)}for(let y=p;y<h;y+=p){g.moveTo(0,y);g.lineTo(w,y)}g.stroke();g.globalAlpha=1}
/* ---------- l'état */
let phase='repos',jeton=0,vu=0,t0=performance.now(),tPhase=0,av=0,absent=0,trouves=[],premier=null,duo=false,titre=0,tTitre=0,note=null,maxDoigts=0,fige=false,bipN=0,calculN=0;
const doigts=new Map(),C0='#4fe3ff';
const dire=t=>{$('lu').textContent=t},anneau=c=>{for(const a of document.querySelectorAll('.an'))a.classList.toggle('la',a.dataset.c===c)},va=p=>{phase=p;tPhase=performance.now()};
/* où tombent les étiquettes : le point du corps vu de face, et sa distance à l'axe quand il tourne */
const POINTS={cerveau:[.5,.045],oreilles:[.44,.085],langue:[.5,.115],coeur:[.54,.265],foie:[.45,.345],estomac:[.51,.385],hanches:[.4,.5],mains:[.03,.43],genoux:[.37,.735],pieds:[.31,.965]};
function choisitOrganes(){const haut=['cerveau','oreilles','langue'],mil=['coeur','foie','estomac','hanches'],bas=['mains','genoux','pieds'];return[haut,mil,bas].map(l=>{const k=pioche('org'+l[0],l),o=ORGANES[k];return{k,n:o[0],t:pioche('c'+k,o[1])}})}
/* ---------- la plaque */
function peintPlaque(t){const w=pla.width,h=pla.height,scan=phase==='scan',on=scan&&present();px.clearRect(0,0,w,h);if(!pret(MAIN))return;const c=phase==='calcul'?'#59ff9b':phase==='scan'&&!on?'#ff7a5a':'#6fc4ff';
  const mh=h*.93,mw=mh*PLACES.main,x=w/2-mw*.5,y=h-mh,main=(o,bande)=>{tmp.width=w;tmp.height=h;tx.globalCompositeOperation='source-over';tx.globalAlpha=1;tx.drawImage(MAIN,x,y,mw,mh);tx.globalCompositeOperation='source-in';tx.fillStyle=c;tx.fillRect(0,0,w,h);if(bande!==undefined){tx.globalCompositeOperation='destination-in';const g=tx.createLinearGradient(0,bande-h*.34,0,bande+h*.05),d=sens>0;g.addColorStop(0,d?'#0000':'#000');g.addColorStop(d?.85:.15,'#000');g.addColorStop(1,'#0000');tx.fillStyle=g;tx.fillRect(0,0,w,h)}px.globalCompositeOperation='lighter';px.globalAlpha=o;px.drawImage(tmp,0,0);px.globalAlpha=1;px.globalCompositeOperation='source-over'};
  /* au repos : la silhouette respire, le faisceau passe de temps en temps */
  const cyc=scan?av/dureeScan()*3.0:(t/1000)%7/1.8,p=cyc%2,pos=p<1?p:2-p,sens=p<1?1:-1,passe=scan||cyc<2,yb=h*(.02+.96*(pos*pos*(3-2*pos)));
  main(scan?.42:phase==='calcul'?.9:.24+.13*Math.sin(t/900));if(passe&&phase!=='calcul'){main(scan?1:.65,yb);const e=h*(scan?.1:.06),g=px.createLinearGradient(0,yb-e,0,yb+e);g.addColorStop(0,'rgba(90,190,255,0)');g.addColorStop(.47,`rgba(110,205,255,${scan?.5:.25})`);g.addColorStop(.5,scan?'rgba(255,255,255,1)':'rgba(190,235,255,.75)');g.addColorStop(.53,`rgba(110,205,255,${scan?.5:.25})`);g.addColorStop(1,'rgba(90,190,255,0)');px.globalCompositeOperation='lighter';px.fillStyle=g;px.fillRect(0,yb-e,w,2*e);px.globalCompositeOperation='source-over'}}
/* ---------- le moniteur */
const dureeScan=()=>(duo?G.duree*.75:G.duree)*(ESSAI?.4:1),present=()=>doigts.size>0||fige;
function peintEcran(t){const w=ecr.width,h=ecr.height,g=ex;g.clearRect(0,0,w,h);grille(g,w,h,C0);const s=t/1000;
  if(phase==='repos'){const cx=w*.245,k=(t-tTitre)/1000;corps(g,cx,h*.05,h*.86,s*.55,C0,.95);socle(g,cx,h*.905,h*.2,C0,s*.6);if(k>4.6){titre=(titre+1)%(DIT.repos.length+1);tTitre=t}
    let L=DIT.repos[titre];if(duo)L=DIT.autre;else if(note&&t<note.fin)L=note.l;else if(!L){const q=soir();L=q.rec?[`${q.rec.v} % ${q.rec.k.toUpperCase()}`,`record : sujet n° ${q.rec.n}`]:q.n>2?[`DÉJÀ ${q.n} SUJETS`,'aucun de normal']:DIT.repos[0]}
    const o=borne(Math.min(k*3,(4.6-k)*3),.0,1),oo=duo||(note&&t<note.fin)?1:o,x=w*.47;mot(g,L[0],x,h*.46,h*.2,w*.5,{o:oo});mot(g,L[1],x,h*.6,h*.115,w*.5,{c:C0,o:oo});
    /* la flèche vers la plaque */
    const f=(Math.sin(s*3.2)+1)/2;g.fillStyle='#ffb340';g.save();if(F==='L')g.translate(w*(.70+.025*f),h*.79);else{g.translate(w*.70,h*(.77+.025*f));g.rotate(Math.PI/2)}const a=h*.085;g.beginPath();g.moveTo(-a*1.5,-a*.36);g.lineTo(a*.1,-a*.36);g.lineTo(a*.1,-a);g.lineTo(a*1.35,0);g.lineTo(a*.1,a);g.lineTo(a*.1,a*.36);g.lineTo(-a*1.5,a*.36);g.closePath();g.fill();g.restore();
    if(duo){const q=borne(1-(t-tPhase)/DUO_MS,0,1);g.fillStyle=C0;g.fillRect(0,h*.975,w*q,h*.025)}return}
  /* pendant le scan : le corps au milieu se balance, le faisceau le traverse, les trouvailles s'affichent */
  const ang=phase==='scan'?Math.sin(av*1.5)*.7:s*2.2,cx=w*.5,ch=h*.84,cy=h*.03;corps(g,cx,cy,ch,ang,phase==='calcul'?'#59ff9b':C0,1);socle(g,cx,cy+ch,h*.19,C0,s);
  if(phase==='scan'){const D=dureeScan(),q=av/D,yb=cy+ch*(.5-.5*Math.cos(q*Math.PI*3));g.globalCompositeOperation='lighter';g.drawImage(LAME,cx-ch*.5,yb-h*.05,ch,h*.1);g.globalCompositeOperation='source-over';
    trouves.forEach((o,i)=>{const a=borne((av-o.a)/(.35*(ESSAI?.4:1)),0,1);if(a<=0)return;const p=POINTS[o.k],cw=ch*CW/CH,X=cx+(p[0]-.5)*cw*Math.cos(ang),Y=cy+p[1]*ch,g_=i%2===0,bx=g_?w*.025:w*.975,by=h*(.165+.268*i),lw=w*.345,al=g_?'left':'right';
      g.fillStyle='#fff';g.globalAlpha=a;g.beginPath();g.arc(X,Y,h*.014,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=Math.max(1.5,h*.006);g.beginPath();g.moveTo(X,Y);const mx=g_?bx+lw*.98:bx-lw*.98;g.lineTo(X+(mx-X)*Math.min(1,a*1.6),Y+(by+h*.02-Y)*Math.min(1,a*1.6));if(a>.6)g.lineTo(g_?bx:bx,by+h*.02);g.globalAlpha=a*.75;g.stroke();g.globalAlpha=1;
      if(a>.5){mot(g,o.n.toUpperCase(),bx,by,h*.085,lw,{al,c:C0});deux(g,o.t,bx,by+h*.13,h*.115,lw,{al})}});
    g.fillStyle='#ffffff26';g.fillRect(0,h*.965,w,h*.035);g.fillStyle=present()?C0:'#ff7a5a';g.fillRect(0,h*.965,w*q,h*.035);
    if(!present()){g.fillStyle='#1a0503d9';g.fillRect(0,h*.36,w,h*.28);mot(g,DIT.reviens,w/2,h*.56,h*.19,w*.92,{al:'center',c:Math.sin(s*7)>-.4?'#ff8a6a':'#b8472c'})}}
  else{g.fillStyle='#04141bd0';g.fillRect(0,h*.37,w,h*.26);mot(g,calculN,w/2,h*.545,h*.14,w*.9,{al:'center',c:'#59ff9b'})}}
/* ---------- la boucle : calme au repos, vive pendant le scan */
let dt=0,dern=0;function boucle(t){requestAnimationFrame(boucle);if(document.hidden||cache)return;const pas=phase==='repos'?50:phase==='rapport'?45:24;if(t-dern<pas)return;dt=Math.min(.12,(t-dern)/1000);dern=t;
  if(phase==='scan')avance();if(phase==='rapport'){peintRapport(t);return}peintPlaque(t);peintEcran(t)}
function avance(){const D=dureeScan();if(present()){av+=dt;absent=0;if(!raie){raie=true;bruit('rayon',1);anneau('ambre')}}else{absent+=dt;if(raie){raie=false;bruit('rayon',0);bruit('perdu');anneau('rouge')}if(absent>2.3*VITE)return impatient()}
  const n=Math.floor(av/D*9);if(n>bipN){bipN=n;bruit('bip',n)}for(const[i,o]of trouves.entries())if(!o.dit&&av>=o.a){o.dit=true;bruit('trouve',i);dire(o.n+' : '+o.t)}
  if(av>=D)fini()}
let raie=false;
/* ---------- la main */
const DUO_MS=16000;let tDuo=0;
function demarre(){jeton++;audio();clearTimeout(tDuo);va('scan');av=0;absent=0;bipN=0;fige=false;raie=true;maxDoigts=doigts.size;vu=Date.now();const D=dureeScan();trouves=choisitOrganes().map((o,i)=>({...o,a:D*(.14+.27*i)}));
  anneau('ambre');$('lueur').classList.add('la');bruit('pose');bruit('rayon',1);dire('Garde la main posée')}
function relache(){raie=false;bruit('rayon',0);$('lueur').classList.remove('la')}
function impatient(){relache();if(av<.9*VITE){anneau('');note={l:[pioche('court',DIT.court),'il faut cinq secondes'],fin:performance.now()+4200};return va('repos')}rend({type:'presse'})}
function fini(){relache();rend({type:maxDoigts>=7?'foule':''})}
async function rend(o){const j=++jeton;va('calcul');anneau('vert');bruit('calcul',1.3*VITE);for(let i=0;i<2;i++){calculN=pioche('ana',DIT.analyse);await dors(720)}if(j!==jeton)return;const q=soir();q.n++;const r=compose(o.type,q);ecrit('sc_soir',q);if(duo&&premier){const a=premier;premier=null;duo=false;montre(ensemble(a,r))}else montre(r)}
/* ---------- composer un rapport */
let rareN=0;
function compose(type,q){const n=q.n;if(type){const M=type==='foule'?FOULE:PRESSE;return{n,c:M.c,l:M.l,d:pioche(type+'d',M.d),o:pioche(type+'o',M.o),t:pioche(type+'t',M.t),bon:type==='foule'}}
  rareN++;if(rareN>3&&Math.random()<1/6||P.has('rare')){rareN=0;const r=pioche('rare',RARES);return{n,...r,rare:true,bon:true}}
  const m=[0,1,2].sort(()=>Math.random()-.5),k=m.map(i=>pioche('ing'+i,INGREDIENTS[i])),a=ent(46,78),b=ent(Math.ceil((100-a)/2)+1,Math.min(a-3,100-a-ent(1,6))),l=[[a,k[0]],[b,k[1]],[100-a-b,k[2]]];
  const rec=!q.rec||a>q.rec.v;if(rec)q.rec={k:k[0],v:a,n};const t=pioche('tampon',TAMPONS);return{n,c:C0,l,d:pioche('diag',DIAGNOSTICS),o:pioche('ordo',ORDONNANCES),t:rec&&n>3?'Record de la soirée':t,bon:(rec&&n>3)||/^(Entrée|Apte|Bon)/.test(t),record:rec&&n>3}}
function ensemble(a,b){const v=Math.random()<.06?100:Math.random()<.12?ent(3,24):ent(38,97),D=DUOS.find(d=>v<d[0]);return{duo:true,n:a.n,n2:b.n,c:'#ff7ac0',l:[[v,'']],d:pioche('dd'+D[0],D[1]),o:pioche('do'+D[0],D[2]),t:v>=95?'Inséparables':v>=80?'Duo homologué':v>=55?'Ça se tente':v>=25?'À surveiller':'Curieux mélange',bon:v>=55,rare:v>=95}}
/* ---------- le rapport */
let R=null,tR=0,garde=0;
const co=(p,k)=>{const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span'),i=document.createElement('i');d.className='co';d.style.setProperty('--p',p+'%');b.textContent='0 %';s.textContent=k;d.append(b,s,i);d.dataset.p=p;return d};
/* chaque ligne tient dans la largeur : on réduit celles qui débordent */
function ajuste(){for(const d of document.querySelectorAll('.co')){d.style.fontSize='';const b=d.querySelector('b'),s=d.querySelector('span'),v=b.textContent;b.textContent=d.dataset.p+' %';const l=d.clientWidth,m=document.createRange();m.selectNodeContents(s);const f=parseFloat(getComputedStyle(d).fontSize),w=b.getBoundingClientRect().width/(zoomX||1)+m.getBoundingClientRect().width/(zoomX||1)+f*.3;if(w>l)d.style.fontSize=f*l/w*.985+'px';b.textContent=v}
  /* trop haut : le diagnostic et l'ordonnance se serrent */
  const f=document.querySelector('.fiche'),A=[$('rDiag'),$('rOrdo').lastElementChild];for(const e of A)e.style.fontSize='';for(let i=0;i<8&&f.scrollHeight>f.clientHeight+1;i++)for(const e of A)e.style.fontSize=parseFloat(getComputedStyle(e).fontSize)*.93+'px'}
let zoomX=1;
async function montre(r){const j=jeton;R=r;const e=$('rap');e.hidden=false;e.className=r.duo?'duo':'';e.style.setProperty('--c',r.c);$('rGenre').textContent=r.duo?'Compatibilité':'Rapport d’analyse';$('rNum').textContent=r.duo?`Sujets n° ${r.n} et ${r.n2}`:`Sujet n° ${r.n}`;$('rComp').replaceChildren(...r.l.map(([p,k])=>co(p,k)));
  $('rDiag').textContent=r.d;$('rDiag').className='';$('rOrdo').lastElementChild.textContent=r.o;$('rOrdo').className='';$('tampon').className=r.bon?'bon':'';$('tampon').firstElementChild.textContent=r.t;$('bDuo').hidden=!!r.duo;
  $('reste').getAnimations().forEach(a=>a.cancel());zoomX=1;va('rapport');garde=performance.now()+900;place();ajuste();
  /* le moniteur grandit jusqu'à remplir la tablette */
  const b=ecr.getBoundingClientRect();e.style.transform=`translate(${b.left}px,${b.top}px) scale(${b.width/innerWidth},${b.height/innerHeight})`;e.offsetWidth;e.classList.add('zoome');e.style.transform='none';bruit(r.rare||r.record?'rare':'verdict');if(r.rare||r.record)signe('gagne');
  dire((r.duo?'Compatibilité : ':'')+r.l.map(([p,k])=>p+' % '+k).join(', ')+'. '+r.d+' '+r.o);await dors(480);if(j!==jeton)return;
  for(const d of $('rComp').children){d.classList.add('la');const p=+d.dataset.p,q=d.querySelector('b'),t1=performance.now(),D=(r.duo?1700:800)*VITE;(function monte(){const k=borne((performance.now()-t1)/D,0,1);q.textContent=Math.round(p*(1-(1-k)**3))+' %';if(k<1&&j===jeton)requestAnimationFrame(monte)})();await dors(r.duo?1500:560);if(j!==jeton)return}
  $('rDiag').classList.add('la');await dors(650);if(j!==jeton)return;$('rOrdo').classList.add('la');await dors(650);if(j!==jeton)return;$('tampon').classList.add('la');setTimeout(()=>bruit('tampon'),110);
  tR=performance.now();const D=G.reste*1000*(ESSAI?.25:1);$('reste').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:D,fill:'both'});await new Promise(r=>setTimeout(r,D));if(j===jeton)ferme()}
function peintRapport(t){const w=rc.width,h=rc.height,s=t/1000;rx.clearRect(0,0,w,h);if(R&&R.duo){const c=Math.min(h*.62,w*1.05);corps(rx,w*.3,h*.52-c/2,c,s*.8,R.c,.95);corps(rx,w*.7,h*.52-c/2,c,-s*.8+Math.PI,'#7ad8ff',.95);socle(rx,w*.5,h*.52+c*.5,w*.34,R.c,s)}else{const c=Math.min(h*.84,w*1.62);corps(rx,w*.52,h*.5-c/2,c,s*.6,R?R.c:C0,1);socle(rx,w*.52,h*.5+c*.5,c*.2,R?R.c:C0,s)}}
function ferme(suite){jeton++;R=null;anneau('');vu=Date.now();const e=$('rap');e.classList.add('part');setTimeout(()=>{if(phase!=='rapport'){e.hidden=true;e.className='';e.style.transform=''}},320);tTitre=performance.now();titre=0;va('repos');bruit('range');if(suite){duo=true;clearTimeout(tDuo);const j=jeton;tDuo=setTimeout(()=>{if(j===jeton&&phase==='repos'){duo=false;premier=null}},DUO_MS)}else{duo=false;premier=null}}
$('bFin').onclick=()=>{if(performance.now()>garde)ferme()};$('bDuo').onclick=()=>{if(performance.now()<garde||!R)return;premier=R;ferme(true)};
/* ---------- les doigts */
const rel=e=>{const b=mach.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]},dans=(r,x,y,m=0)=>x>=r[0]-r[2]*m&&x<=r[0]+r[2]*(1+m)&&y>=r[1]-r[3]*m&&y<=r[1]+r[3]*(1+m);
let presse=0;$('scene').addEventListener('pointerdown',e=>{e.preventDefault();audio();vu=Date.now();const[x,y]=rel(e);
  if(dans(J.plaque,x,y,.14)||(phase==='scan'&&doigts.size)){doigts.set(e.pointerId,1);maxDoigts=Math.max(maxDoigts,doigts.size);if(phase==='repos')demarre();return}
  if(phase!=='repos')return;if(y<J.ecran[1]-.005&&x<J.ecran[0]+J.ecran[2]){clearTimeout(presse);presse=setTimeout(()=>{$('coulisses').hidden=false;regles()},900);return}
  if(dans(J.ecran,x,y)){note={l:DIT.ailleurs,fin:performance.now()+3000};bruit('bip',0)}});
const leve=e=>{clearTimeout(presse);if(doigts.delete(e.pointerId)&&!doigts.size)vu=Date.now()};addEventListener('pointerup',leve);
addEventListener('pointercancel',e=>{clearTimeout(presse);/* la paume est là, la tablette l'a perdue de vue */if(doigts.delete(e.pointerId)&&!doigts.size&&phase==='scan')fige=true});
document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat||!$('coulisses').hidden||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key===' '||e.key==='Enter'){if(e.target.closest&&e.target.closest('button,a'))return;e.preventDefault();vu=Date.now();audio();if(phase==='repos'){doigts.set('clavier',1);demarre()}else if(phase==='rapport'&&performance.now()>garde)ferme()}});
addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')doigts.delete('clavier')});addEventListener('blur',()=>{if(doigts.delete('clavier'))vu=Date.now()});
/* ---------- la rotation, les coulisses */
let cache=false;addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&typeof e.data==='object'){if(e.data.geogame==='cache')cache=true;else if(e.data.geogame==='montre')cache=false}});
window.SURPRISE={occupe:()=>phase!=='repos'||duo||!$('coulisses').hidden,get dernier(){return vu},nom:'scanner'};
function regles(){for(const e of document.querySelectorAll('[data-regl]'))if(e.type==='checkbox')e.checked=!!G[e.dataset.regl];else e.value=String(G[e.dataset.regl]);const q=soir();$('cNote').textContent=(q.n?q.n+(q.n>1?' sujets scannés':' sujet scanné')+' ce soir. ':'')+'Pour revenir ici : appui long sur le nom de la machine.'}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.regl;if(!k)return;G[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;ecrit('sc_regl',G)});$('cFerme').onclick=()=>{$('coulisses').hidden=true};$('cZero').onclick=()=>{S={j:jour(),n:0,rec:null};ecrit('sc_soir',S);regles()};
$('cPlein').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};if(parent!==window)document.querySelector('.lien').hidden=true;
if(P.has('marche')||P.has('appli'))document.documentElement.classList.add('pose');addEventListener('resize',place);place();requestAnimationFrame(boucle);
window.__sc={get phase(){return phase},get R(){return R},get av(){return av},get duo(){return duo},compose,ensemble,montre,ferme,soir,ajuste,G,doigts,relance(){jeton++}};
})();
