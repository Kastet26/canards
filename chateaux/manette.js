/* Le téléphone de « La bataille de châteaux » : une catapulte. On tire en arrière n'importe où sur l'image comme un lance-pierre
   (la distance donne la force, la direction donne l'angle), on lâche pour tirer, puis on tourne la manivelle pour réarmer.
   Le doigt est envoyé à l'écran en liaison directe ; les tirs sont numérotés et répétés jusqu'à confirmation. Ni compte ni installation. */
{
const {clamp,TAU,PI,EQUIPES,MUNITIONS,AMIN,AMAX}=CH;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},T0=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Gaspard','Isabeau','Roland','Mélisande','Thibaut','Guenièvre','Arnaud','Blanche','Eudes','Clotilde','Hugues','Éléonore'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0]};ls('cn_id',moi.id);$('nom').value=moi.n;
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour rejoindre la bataille.';$('go').disabled=true;$('go').style.opacity=.4}
let page='accueil',tEntre=0;function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);if(id==='jeu')toile()}
addEventListener('contextmenu',e=>e.preventDefault());
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}else annule()});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);eveil();montre('attente');tEntre=T0();connecte(pref,0)};

/* ---------- liaison : relais, puis directe ---------- */
let client=null,ok=false,der=0,derRel=0,derV=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],seq=Math.floor(Date.now()/10)%1e9,pc=null,dc=null,direct=false,essais=0,kSig=0;const SES=Math.random().toString(36).slice(2,7);
const etat=t=>{$('etat').textContent=t||(direct?'Liaison directe':ok?'Liaison par relais':'')};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true);setTimeout(lanceDirect,400)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(typeof directPossible==='undefined'||!directPossible||!ok||essais>=5||direct)return;essais++;fermeDirect();const k=kSig;
  try{const o=await directAppelle();if(k!==kSig){o.pc.close();return}pc=o.pc;dc=o.dc;dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;etat('');envoie(true)};dc.onclose=()=>{if(k!==kSig)return;direct=false;etat('');setTimeout(lanceDirect,2000)};dc.onmessage=e=>{let m;try{m=JSON.parse(String(e.data))}catch(_){return}recoit(m)};
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({id:moi.id,sdp:o.sdp,k:SES+k}),{qos:0});setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||m.k!==SES+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
const parDirect=s=>{if(direct&&dc&&dc.readyState==='open')try{dc.send(s);return true}catch(e){}return false};
/* message complet : identité, gestes en attente de confirmation, position du doigt */
function envoie(force){const t=T0();if(!force&&t-der<(file.length?.12:1))return;der=t;const m=Object.assign({id:moi.id,n:moi.n,eq:camp,h:+t.toFixed(3),x:file},doigtM()),s=JSON.stringify(m),d=parDirect(s);if(client&&ok&&(!d||force&&file.length||t-derRel>1)){derRel=t;client.publish(SUJET+code+'/j/'+moi.id,s,{qos:0})}}
const doigtM=()=>({s:++seq,v:vise?[+vise.p.toFixed(4),+vise.a.toFixed(4)]:0,r:+arme.toFixed(3),mu});
/* le doigt seul, aussi vite que possible */
function suit(){const t=T0();if(direct){if(t-derV<.011)return;derV=t;parDirect(JSON.stringify(doigtM()))}else{if(t-derV<.05)return;derV=t;if(client&&ok)client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify(Object.assign({id:moi.id},doigtM())),{qos:0})}}
function geste(...a){file.push([++na,a]);if(file.length>10)file.shift();envoie(true)}

/* ---------- ce que dit l'écran ---------- */
let S=null,camp=-1,ph='',arme=1,tours=2,mu='boulet',sp='',derE=-1,tMsg=0,debut=0,finA=0,coul='#f0c768';
function message(t,ms=1500){const e=$('msg');e.textContent=t;e.classList.add('on');clearTimeout(tMsg);tMsg=setTimeout(()=>e.classList.remove('on'),ms)}
const IMG={};for(const k of['o-roue','o-fourche','o-boulet','o-baril','o-grappe','o-meule','o-ruche']){const i=new Image();i.src='img/'+k+'.webp';IMG[k]=i}for(const k of['midi','vent','neige']){const i=new Image();i.src='img/tel-'+k+'.jpg';IMG[k]=i}const la=i=>i&&i.complete&&i.naturalWidth;
const svg=k=>'<svg viewBox="0 0 512 512" aria-hidden="true"><path d="'+ICONES[k]+'"/></svg>';
function recoit(m){if(!m)return;if(m.sdp){reponse(m);return}if(!m.ph)return;if(S&&m.e<S.e){if(m.e>S.e-5)return}const premier=!S;vu=T0();S=m;etat('');
  if(m.ack)file=file.filter(f=>f[0]>m.ack);tours=m.to||2;coul=m.col||coul;
  if(m.eq!==camp){camp=m.eq;const E=EQUIPES[camp],r=document.documentElement.style;r.setProperty('--camp',E.c);r.setProperty('--clair',E.clair);$('blason').innerHTML='<path fill="#ffe3a0" d="'+ICONES[camp?'loup':'lion']+'"/>';for(const b of document.querySelectorAll('[data-eq]'))b.classList.toggle('moi',+b.dataset.eq===camp);dernier=null;if(!premier)message('Te voilà chez les '+E.court)}
  if(m.ph!==ph){const av=ph;ph=m.ph;if(ph==='annonce'){annule();arme=1;dernier=null;ruche(0)}if(ph==='jeu')debut=T0();if(ph==='chute'||ph==='fin'){annule();ruche(0)}$('salon').classList.toggle('on',ph==='attente');toile()}
  if(m.sp!==sp){sp=m.sp;if(sp){mu=sp;$('mu1').classList.add('neuf');setTimeout(()=>$('mu1').classList.remove('neuf'),1600);if(page==='jeu')message(MUNITIONS[sp].nom+' !',1300)}else mu='boulet';munitions()}
  if(premier){arme=m.ar;derE=Math.max(-1,...(m.ev||[]).map(e=>e[0]));munitions()}
  for(const e of m.ev||[])if(e[0]>derE){derE=e[0];evenement(e[1],e[2])}
  if(!m.ca)casseN=-1;else if(casseN<0)casseN=0;$('repare').classList.toggle('on',!!m.ca&&page==='jeu');$('rep_j').style.width=Math.max(0,casseN)/8*100+'%';
  if(ph==='fin'){const g=m.va===camp;$('f_titre').textContent=g?'Victoire !':'Défaite…';$('f_texte').textContent=(g?'Les '+EQUIPES[camp].court+' gagnent le siège. ':'Les '+EQUIPES[1-camp].court+' ont pris ta couronne. ')+(m.pi?'Tu as descellé '+m.pi+' pierre'+(m.pi>1?'s':'')+'. ':'')+(m.ti?'Titre : '+m.ti+'.':'');const[gt,...gx]=m.ga.split(' : ');$('f_gt').textContent=(g?'Gage pour les '+EQUIPES[1-camp].court:'Gage pour ton camp')+'\u00a0: '+gt;$('f_gx').textContent=gx.join('\u00a0: ');if(page!=='fin'){finA=T0();$('rejoue').disabled=true}else if(T0()-finA>2.2)$('rejoue').disabled=false;$('f_petit').textContent='Nouvelle bataille dans '+Math.ceil(m.t)+' s';montre('fin')}else montre('jeu');
  $('t_nom').textContent=moi.n;$('t_sous').textContent='Camp des '+EQUIPES[camp].court;
  $('t_droite').innerHTML=ph==='attente'?'<b>'+(m.t>0?Math.ceil(m.t)+' s':'')+'</b>'+m.nj+' joueur'+(m.nj>1?'s':''):'<b>'+(camp?m.sc[1]+' à '+m.sc[0]:m.sc[0]+' à '+m.sc[1])+'</b>'+(m.pi||0)+' pierres'}
function evenement(k,v){if(k==='touche')vib(35);else if(k==='plouf')message('Plouf ! Dans la rivière',1200);else if(k==='casse'){vib([200,60,200]);annule();casseN=0}else if(k==='abeilles'){vib([40,40,40,40,40,40,40]);annule();ruche(v)}else if(k==='manche')vib(60);else if(k==='go'){vib([90,50,220]);message('Feu !',900)}else if(k==='gagne'){vib([80,60,80,60,300]);message('Leur couronne tombe !',2600)}else if(k==='perdu'){vib(500);message('Notre couronne tombe !',2600)}else if(k==='fin')vib(v?[60,40,60,40,60,40,300]:300)}
function munitions(){const f=(e,k,on)=>{e.innerHTML=k?'<img src="img/o-'+k+'.webp" alt=""><span>'+MUNITIONS[k].nom+'<small>'+MUNITIONS[k].quoi+'</small></span>':'<span>Munition spéciale<small>Une tous les trois tirs</small></span>';e.classList.toggle('on',on);e.style.opacity=k?1:.55};f($('mu0'),'boulet',mu==='boulet');f($('mu1'),sp,!!sp&&mu===sp)}
$('mu0').onclick=()=>{mu='boulet';munitions();vib(15);suit()};$('mu1').onclick=()=>{if(sp){mu=sp;munitions();vib(15);suit()}};
for(const b of document.querySelectorAll('[data-eq]'))b.onclick=()=>{const e=+b.dataset.eq;if(e!==camp){if(S&&S.n[e]>=6)message('Ce camp est complet');else geste('eq',e)}};
$('debut').onclick=()=>{geste('go');vib(30)};$('rejoue').onclick=()=>{geste('go');vib(30);$('rejoue').textContent='C’est reparti !';setTimeout(()=>$('rejoue').textContent='Rejouer',3000)};

/* ---------- abeilles et réparation ---------- */
let casseN=-1,AB=[];
$('repare').onpointerdown=e=>{e.preventDefault();if(casseN<0)return;casseN++;vib(18);$('rep_j').style.width=casseN/8*100+'%';if(casseN>=8){casseN=-1;$('repare').classList.remove('on');geste('rep');message('Réparée !',900)}};
function ruche(n){const z=$('abeilles');for(const a of AB)a.e.remove();AB=[];z.classList.toggle('on',n>0);for(let i=0;i<n;i++){const e=document.createElement('button');e.type='button';e.setAttribute('aria-label','Chasser l’abeille');e.innerHTML=svg('abeille');const a={e,a:Math.random()*9,b:Math.random()*9,v:1.1+Math.random()*.8};e.onpointerdown=q=>{q.preventDefault();q.stopPropagation();e.remove();AB=AB.filter(x=>x!==a);vib(25);if(!AB.length){z.classList.remove('on');message('Bien joué !',800)}};z.appendChild(e);AB.push(a)}}

/* ---------- viser et réarmer ---------- */
const cv=$('cv'),x=cv.getContext('2d');let W=300,H=300,dpr=1,vise=null,doigt=null,dernier=null,angM=0,cran=0,tOk=-9;
function toile(){const r=$('zone');W=r.clientWidth;H=r.clientHeight;if(!W||!H)return;dpr=Math.min(2.5,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr}addEventListener('resize',()=>setTimeout(toile,60));
const sens=()=>camp===1?-1:1,ancre=()=>[W*(sens()>0?.65:.35),H*.31],portee=()=>Math.min(W*.60,H*.60),centreM=()=>[W/2,H*.53],rayonM=()=>Math.min(W*.33,H*.33);
const prete=()=>arme>=1&&!AB.length&&casseN<0&&page==='jeu';
function annule(){doigt=null;if(vise){vise=null;suit()}}
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
cv.onpointerdown=e=>{e.preventDefault();if(doigt)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}const[X,Y]=pt(e);doigt={id:e.pointerId,x0:X,y0:Y,x:X,y:Y,mode:prete()?'vise':'treuil'};if(doigt.mode==='treuil'){const[cx,cy]=centreM();doigt.a=Math.atan2(Y-cy,X-cx)}};
cv.onpointermove=e=>{if(!doigt||e.pointerId!==doigt.id)return;const[X,Y]=pt(e);doigt.x=X;doigt.y=Y;
  if(doigt.mode==='vise'){const s=sens(),dx=(doigt.x0-X)*s,dy=Y-doigt.y0,l=Math.hypot(dx,dy);if(l<10){vise=null}else{let a=Math.atan2(dy,dx);if(a<-PI/2)a=PI;vise={p:clamp((l-10)/(portee()-10),0,1),a:clamp(a,AMIN,AMAX)};const c=vise.p*20|0;if(c!==cran){cran=c;vib(4)}}suit()}
  else if(arme<1){const[cx,cy]=centreM(),a=Math.atan2(Y-cy,X-cx);let d=a-doigt.a;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;doigt.a=a;if(Math.hypot(X-cx,Y-cy)<rayonM()*.22)return;angM+=d;arme=Math.min(1,arme+Math.min(.09,Math.abs(d)/TAU/tours));const c=arme*tours*8|0;if(c!==cran){cran=c;vib(9)}suit();if(arme>=1){vib([30,30,70]);tOk=T0();geste('arme')}}};
cv.onpointerup=cv.onpointercancel=e=>{if(!doigt||e.pointerId!==doigt.id)return;const d=doigt,v=vise;doigt=null;vise=null;if(d.mode!=='vise'){return}if(e.type==='pointercancel'||!v||v.p<.03){suit();return}
  if(ph==='annonce'){message('Attends le cor !');suit();return}if(ph!=='jeu'&&ph!=='attente'){suit();return}
  dernier=v;arme=0;angM=0;cran=0;vib(70);geste('tir',+v.p.toFixed(4),+v.a.toFixed(4),mu);mu='boulet';if(sp&&MUNITIONS[sp])sp='';munitions()};

/* ---------- dessin ---------- */
const F1='"Grenze Gotisch",serif',F2='"Alegreya Sans",system-ui,sans-serif';
const txt=(s,X,Y,z,col,f=F2,al='center')=>{x.font='700 '+z+'px '+f;x.textAlign=al;x.textBaseline='middle';x.lineJoin='round';x.lineWidth=z*.2;x.strokeStyle='rgba(12,8,4,.75)';x.strokeText(s,X,Y,W-16);x.fillStyle=col;x.fillText(s,X,Y,W-16)};
const icone=(k,X,Y,z,col,a=0)=>{x.save();x.translate(X,Y);x.rotate(a);x.scale(z/512,z/512);x.translate(-256,-256);x.fillStyle=col;x.fill(new Path2D(ICONES[k]));x.restore()};
const DECORS=['midi','vent','neige'];
function objet(k,X,Y,z,a=0){const i=IMG['o-'+k];if(!la(i))return;x.save();x.translate(X,Y);if(a)x.rotate(a);x.drawImage(i,-z/2,-z/2,z,z);x.restore()}
/* une corde torsadée */
function corde(X1,Y1,X2,Y2,l){x.lineCap='round';x.beginPath();x.moveTo(X1,Y1);x.lineTo(X2,Y2);x.lineWidth=l;x.strokeStyle='#4a351d';x.stroke();x.lineWidth=l*.74;x.strokeStyle='#b8935c';x.stroke();x.lineCap='butt';x.setLineDash([l*.32,l*.42]);x.lineWidth=l*.7;x.strokeStyle='rgba(86,60,30,.75)';x.stroke();x.setLineDash([]);x.lineWidth=l*.16;x.strokeStyle='rgba(255,236,196,.55)';x.stroke()}
function dessine(){const t=T0();x.setTransform(dpr,0,0,dpr,0,0);const i=IMG[DECORS[S?S.ma|0:0]];x.fillStyle='#6d93b8';x.fillRect(0,0,W,H);if(la(i)){const k=Math.max(W/i.naturalWidth,H/i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k;x.save();if(sens()<0){x.translate(W,0);x.scale(-1,1)}x.drawImage(i,(W-w)/2,(H-h),w,h);x.restore()}
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(8,10,16,.42)');g.addColorStop(.28,'rgba(8,10,16,.08)');g.addColorStop(.7,'rgba(8,10,16,.05)');g.addColorStop(1,'rgba(8,8,8,.5)');x.fillStyle=g;x.fillRect(0,0,W,H);
  if(arme>=1)viseur(t);else treuil(t);
  for(const a of AB){const X=W*(.5+.36*Math.sin(t*a.v+a.a)*Math.cos(t*.7+a.b)),Y=H*(.52+.34*Math.sin(t*a.v*.8+a.b));a.e.style.left=X+'px';a.e.style.top=Y+'px';a.e.style.transform='scaleX('+(Math.cos(t*a.v+a.a)>0?1:-1)+')'}}
function viseur(t){const s=sens(),[ax,ay]=ancre(),R=portee(),z=Math.min(W,H);
  /* le château d'en face, au loin, avec sa solidité */
  const cx=s>0?W*.13:W*.87,cy=H*.80;icone('chateau',cx,cy+1.5,z*.17,'rgba(0,0,0,.55)');icone('chateau',cx,cy,z*.16,'#f1e2bf');if(S)txt(Math.round(S.sa[1-camp]*100)+' %',cx,cy+z*.115,z*.048,'#fff');
  /* éventail des angles possibles */
  x.save();x.translate(ax,ay);x.scale(s,1);x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(0,0);x.arc(0,0,R,PI-AMAX,PI-AMIN);x.closePath();x.fill();x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=1.5;for(const k of[.25,.5,.75,1]){x.beginPath();x.arc(0,0,R*k,PI-AMAX,PI-AMIN);x.stroke()}x.restore();
  const pos=v=>[ax-s*Math.cos(v.a)*(10+v.p*(R-10)),ay+Math.sin(v.a)*(10+v.p*(R-10))];
  /* le montant, puis le bras tendu entre l'ancre et le doigt */
  const kf=(H*.93-ay)/546,ec=86*kf,ep=Math.max(5,z*.024);if(la(IMG['o-fourche']))x.drawImage(IMG['o-fourche'],ax-320*kf,ay-74*kf,640*kf,640*kf);
  if(dernier){const[X,Y]=pos(dernier);x.setLineDash([5,6]);x.lineWidth=3;x.strokeStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(X,Y,z*.065,0,TAU);x.stroke();x.setLineDash([]);if(!vise||Math.hypot(pos(vise)[0]-X,pos(vise)[1]-Y)>z*.17)txt('dernier tir',X,Y+z*.1,z*.042,'#fff')}
  const demo=!vise&&!dernier,k=demo?(.5-.5*Math.cos(Math.min(1,(t*.42)%1.35)*PI)):0,v=vise||(demo?{p:.62*k,a:.8}:{p:0,a:.8}),[X,Y]=pos(v),repos=!vise&&!demo;
  const bx=repos?ax:X,by=repos?ay+z*.17:Y,rb=z*.082,da=Math.atan2(by-ay,bx-ax),ux=Math.cos(da),uy=Math.sin(da);
  corde(ax+ec,ay,bx+ux*rb*.5,by+uy*rb*.5,ep);
  /* départ de la trajectoire, à l'opposé du doigt */
  if(vise){const c=Math.cos(v.a),q=Math.sin(v.a);for(let i=1;i<9;i++){const d=i*z*.055*(.35+v.p),Xp=ax+s*c*d,Yp=ay-q*d+i*i*z*.0023;x.globalAlpha=1-i/10;x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.arc(Xp,Yp+1,z*.017,0,TAU);x.fill();x.fillStyle=coul;x.beginPath();x.arc(Xp,Yp,z*.014,0,TAU);x.fill()}x.globalAlpha=1}
  /* la poche de cuir, le projectile, puis la corde de devant */
  x.save();x.translate(bx+ux*rb*.45,by+uy*rb*.45);x.rotate(da);x.fillStyle='#2c190d';x.beginPath();x.ellipse(0,0,rb*.72,rb*1.22,0,0,TAU);x.fill();x.lineWidth=2;x.strokeStyle='#7a5230';x.setLineDash([4,3]);x.stroke();x.setLineDash([]);x.restore();
  objet(mu,bx,by,rb*2.15,vise&&mu!=='ruche'&&mu!=='baril'?v.p*2:0);corde(ax-ec,ay,bx+ux*rb*.9-uy*rb*.75*Math.sign(ux||1),by+uy*rb*.9+Math.abs(ux)*rb*.75,ep);
  if(vise){txt(Math.round(v.p*100)+' %',W*.5-z*.17,H*.055+z*.02,z*.1,'#fff',F1);txt(Math.round(v.a*180/PI)+'°',W*.5+z*.17,H*.055+z*.02,z*.1,'#ffe3a0',F1)}
  else if(AB.length);else if(ph==='annonce')txt('Prépare-toi…',W/2,H*.065+4,z*.075,'#fff',F1);
  else{txt(t-tOk<1.2?'Armée !':'Tire en arrière, puis lâche',W/2,H*.065+4,z*.07,'#fff',F1);if(S&&M0()&&Math.abs(S.ve)>.4)txt('Le vent souffle vers la '+(S.ve>0?'droite':'gauche'),W/2,H*.065+4+z*.075,z*.05,'#cfeaff')}}
const M0=()=>S&&S.ma>0;
function treuil(t){const[cx,cy]=centreM(),R=rayonM(),z=Math.min(W,H);
  x.lineWidth=R*.17;x.lineCap='butt';x.strokeStyle='rgba(14,9,5,.72)';x.beginPath();x.arc(cx,cy,R*1.24,0,TAU);x.stroke();x.lineWidth=R*.11;x.strokeStyle=coul;x.beginPath();x.arc(cx,cy,R*1.24,-PI/2,-PI/2+TAU*Math.max(.001,arme));x.stroke();
  const a=angM+(doigt||arme>0?0:.35*Math.sin(t*4));x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=14;x.shadowOffsetY=6;objet('roue',cx,cy,R*2.28,a);x.restore();
  /* la flèche qui tourne, tant qu'on n'a pas commencé */
  if(!doigt){const b=t*3.2%TAU;x.strokeStyle='#fff';x.lineWidth=5;x.beginPath();x.arc(cx,cy,R*.66,b,b+1.5);x.stroke();const e=b+1.5;x.fillStyle='#fff';x.beginPath();x.moveTo(cx+Math.cos(e+.2)*R*.66,cy+Math.sin(e+.2)*R*.66);x.lineTo(cx+Math.cos(e)*R*.79,cy+Math.sin(e)*R*.79);x.lineTo(cx+Math.cos(e)*R*.53,cy+Math.sin(e)*R*.53);x.fill()}
  txt('Tourne la manivelle !',W/2,Math.max(z*.07,cy-R*1.24-R*.4),z*.085,'#fff',F1)}

/* ---------- boucle ---------- */
function boucle(){if(page==='jeu')dessine();else if(page==='attente'&&T0()-tEntre>11&&$('a_titre').textContent!=='Pas de réponse'){$('a_titre').textContent='Pas de réponse';$('a_texte').textContent='Vérifie que l’écran du jeu est allumé. S’il l’est, la bataille est complète à douze joueurs : ta place se libérera dès que quelqu’un s’en ira.'}envoie(false);if(ok&&vu&&T0()-vu>6)etat('L’écran ne répond plus… vérifie qu’il est allumé.');requestAnimationFrame(boucle)}
munitions();requestAnimationFrame(boucle);
window.__manette={moi,geste,get S(){return S},get ph(){return ph},get page(){return page},get direct(){return direct},get arme(){return arme},set arme(v){arme=v},get mu(){return mu},get camp(){return camp},get AB(){return AB},get casseN(){return casseN},get vise(){return vise},ancre,portee,centreM,rayonM,ruche,sens,get file(){return file}};
}
