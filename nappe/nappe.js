/* La nappe vivante : la page de l'écran. Elle relie la table (table.js), le dessin (rendu.js), la vie (vie.js), les réglages et le téléphone (m.html).
   NAPPE.mode('marche' | 'accueil' | 'cale' | 'place'). Tout est gardé dans ce navigateur : nappe_reg (table, convives, ambiance, couverts), nappe_cale (calage de l'image).
   Le décor (rivière, train miniature…) vient de ambiances.js et de l'adresse : ?ambiance=train. La table, le calage et les couverts sont les mêmes pour tous. */
'use strict';
var NAPPE=(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],P=new URLSearchParams(location.search),ESSAI=P.has('essai');
const lis=(c,d)=>{try{return JSON.parse(localStorage.getItem(c))??d}catch(e){return d}},garde=(c,v)=>{try{localStorage.setItem(c,JSON.stringify(v))}catch(e){}};
const FORMES={ronde:[120,120,60,6],r1:[154.5,120,60,6],r2:[189,120,60,8]};
const DEF={forme:'r2',long:160,large:90,coin:0,n:8,heure:'defile',poissons:1,messages:true,surprises:true,assiettes:'lumiere',verres:true,son:true,clarte:1,objets:null,cote:-1};
const reg=Object.assign({},DEF,lis('nappe_reg',{}));let mode='accueil',G=null,M=null,objets=[],Q=null,choisi=-1,heure=0,T=0,fondu=0;
const sauve=()=>{reg.objets=objets.map(o=>[o.t,o.x,o.y,o.r,o.n||0]);garde('nappe_reg',reg);etatBientot()};

/* ---------- la table et ses couverts ---------- */
function poseForme(){const f=FORMES[reg.forme]||[reg.long,reg.large,[2,12,99][reg.coin]||2];TABLE.forme(f[0],f[1],f[2])}
function neufs(){objets=TABLE.places(reg.n,{assiette:Math.min(13.5,assietteMax())});sauve()}
/* des assiettes de 27 cm, un peu plus petites à l'image si les convives sont très serrés */
function assietteMax(){let r=13.5;while(r>9){const T_=TABLE.tour(r+2.5).T/reg.n;if(T_>2*r+3)break;r-=.5}return r}
function terrain(){G=AMB.terrain?AMB.terrain(objets):TABLE.terrain(objets);RENDU.terrain(G);VIE.installe(G)}
let tTer=0;const terrainBientot=(d=160)=>{clearTimeout(tTer);tTer=setTimeout(terrain,d)};
function changeForme(v){reg.forme=v;const n=(FORMES[v]||[])[3];if(n&&!lis('nappe_reg',{}).nChoisi)reg.n=n;poseForme();calageSuit();neufs();terrain();peint()}
function changeN(n){reg.n=Math.max(1,Math.min(14,n));reg.nChoisi=1;neufs();terrain();peint()}

/* ---------- le calage : quatre repères au bord de la table, dans l'image ---------- */
const calage=()=>lis('nappe_cale',null);
function applique(){M=TABLE.matrice(TABLE.reperes(),Q);RENDU.cale(M)}
function valide(q){const a=(i,j,k)=>(q[j][0]-q[i][0])*(q[k][1]-q[i][1])-(q[j][1]-q[i][1])*(q[k][0]-q[i][0]),s=[a(0,1,2),a(1,2,3),a(2,3,0),a(3,0,1)];return s.every(v=>v>.003)||s.every(v=>v<-.003)}
function poseQ(q,note=true){if(!q.every(p=>p.every(v=>isFinite(v)&&v>-1.5&&v<2.5))||!valide(q))return false;Q=q.map(p=>[+p[0].toFixed(5),+p[1].toFixed(5)]);applique();if(note){garde('nappe_cale',{m:M,w:innerWidth/innerHeight});etatBientot()}return true}
/* le calage est gardé en centimètres : quand on ajoute une rallonge, il reste bon */
function calageSuit(){const c=calage();if(c&&Array.isArray(c.m)){const q=TABLE.reperes().map(([x,y])=>TABLE.passe(c.m,x,y));if(poseQ(q,false))return}Q=TABLE.plein(innerWidth,innerHeight);applique()}
/* les gestes se font dans le plan de la table : agrandir, tourner, déplacer sans rien déformer */
const geste=f=>{const m=M;poseQ(TABLE.reperes().map(([x,y])=>TABLE.passe(m,...f(x,y))))};
const GESTES={plus:()=>geste((x,y)=>[x*1.01,y*1.01]),moins:()=>geste((x,y)=>[x/1.01,y/1.01]),droite:()=>tourne(1),gauche:()=>tourne(-1),quart:()=>tourne(90),miroir:()=>poseQ([Q[2],Q[1],Q[0],Q[3]]),plein:()=>{poseQ(TABLE.plein(innerWidth,innerHeight))}};
const tourne=d=>{const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);geste((x,y)=>[x*c-y*s,x*s+y*c])};
function pousse(i,dx,dy){if(i<0)poseQ(Q.map(p=>[p[0]+dx,p[1]+dy]));else{const q=Q.map(p=>p.slice());q[i][0]+=dx;q[i][1]+=dy;poseQ(q)}}

/* ---------- le calque des traits : contour de la table, repères, couverts numérotés ---------- */
const tc=$('#trait'),X=tc.getContext('2d');
const W=()=>innerWidth,H=()=>innerHeight,ecr=(x,y)=>{const p=TABLE.passe(M,x,y);return[p[0]*W(),p[1]*H()]},cm=(px,py)=>TABLE.passe(TABLE.inverse(M),px/W(),py/H());
function chemin(L,ferme=1){X.beginPath();L.forEach((p,i)=>{const q=ecr(p[0],p[1]);i?X.lineTo(...q):X.moveTo(...q)});if(ferme)X.closePath()}
const cercle=(x,y,r)=>[...Array(48)].map((_,i)=>[x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24)]);
function mot(t,x,y,px,c='#fff',a=0){X.save();X.translate(x,y);X.rotate(a);X.font=`700 ${px}px Lora,Georgia,serif`;X.textAlign='center';X.textBaseline='middle';X.lineWidth=px*.2;X.strokeStyle='rgba(6,24,26,.9)';X.lineJoin='round';X.strokeText(t,0,0);X.fillStyle=c;X.fillText(t,0,0);X.restore()}
const poignees=()=>Q.map(p=>[Math.max(34,Math.min(W()-34,p[0]*W())),Math.max(34,Math.min(H()-34,p[1]*H()))]);
function trait(){const d=Math.min(devicePixelRatio||1,2);if(tc.width!==Math.round(W()*d)||tc.height!==Math.round(H()*d)){tc.width=Math.round(W()*d);tc.height=Math.round(H()*d)}X.setTransform(d,0,0,d,0,0);X.clearRect(0,0,W(),H());if(mode!=='cale'&&mode!=='place')return;
  const k=Math.min(W(),H())/100,o=ecr(0,0),u=ecr(1,0),ech=Math.hypot(u[0]-o[0],u[1]-o[1]),tour=TABLE.tour(0),C=[...Array(160)].map((_,i)=>tour.point(i*tour.T/160));
  if(mode==='cale'){X.fillStyle='#000';X.fillRect(0,0,W(),H());chemin(C);X.fillStyle='#12484a';X.fill();X.save();chemin(C);X.clip();X.strokeStyle='#7fd0c6';X.lineWidth=Math.max(1,k*.18);
    for(let x=-100;x<=100;x+=10){chemin([[x,-70],[x,70]],0);X.stroke()}for(let y=-70;y<=70;y+=10){chemin([[-105,y],[105,y]],0);X.stroke()}X.restore();
    for(const q of objets){chemin(cercle(q.x,q.y,q.r));X.fillStyle=q.t==='v'?'rgba(255,211,107,.35)':'rgba(255,255,255,.55)';X.fill()}
    chemin(C);X.strokeStyle='#fff';X.lineWidth=Math.max(4,k*.9);X.stroke();chemin([[-6,0],[6,0]],0);X.stroke();chemin([[0,-6],[0,6]],0);X.stroke();
    poignees().forEach((p,i)=>{X.beginPath();X.arc(...p,Math.max(22,k*3.2),0,7);X.fillStyle=i===choisi?'#ffd36b':'#f59bbf';X.fill();X.lineWidth=4;X.strokeStyle='#10292a';X.stroke();mot(i+1,p[0],p[1],Math.max(22,k*3.2),'#fff')});
    {const p=choisi>=0?poignees()[choisi]:ecr(0,0),r=Math.max(40,k*6.5),a=r*.42;for(const[dx,dy,c]of[[0,-1,'#ffd36b'],[-1,0,'#7fd68a'],[1,0,'#7cc4ff'],[0,1,'#ff9ec4']]){X.beginPath();X.moveTo(p[0]+dx*(r+a),p[1]+dy*(r+a));X.lineTo(p[0]+dx*r-dy*a,p[1]+dy*r+dx*a);X.lineTo(p[0]+dx*r+dy*a,p[1]+dy*r-dx*a);X.closePath();X.fillStyle=c;X.fill();X.lineWidth=2.5;X.strokeStyle='#10292a';X.stroke()}}}
  else{chemin(C);X.strokeStyle='rgba(255,255,255,.8)';X.lineWidth=Math.max(2,k*.3);X.stroke();
    objets.forEach((q,i)=>{chemin(cercle(q.x,q.y,q.r));X.fillStyle=i===choisi?'rgba(255,211,107,.45)':q.t==='v'?'rgba(30,110,140,.55)':'rgba(16,41,42,.30)';X.fill();X.strokeStyle=i===choisi?'#ffd36b':'#fff';X.lineWidth=Math.max(3,k*.5);X.stroke();const p=ecr(q.x,q.y);
      let a=0;if(q.t!=='p'){const n=TABLE.dedans(q.x,q.y),z=ecr(q.x+n[0],q.y+n[1]);a=Math.atan2(z[1]-p[1],z[0]-p[0])+Math.PI/2}mot(q.t==='p'?'plat':String(q.n||''),p[0],p[1],Math.max(13,ech*q.r*(q.t==='v'?1:q.t==='p'?.6:.95)),'#fff',a)})}}
let prise=null;
tc.addEventListener('pointerdown',e=>{const x=e.clientX,y=e.clientY;choisi=-1;if(mode==='cale'){let d=60;poignees().forEach((p,i)=>{const k=Math.hypot(p[0]-x,p[1]-y);if(k<d){d=k;choisi=i}});prise={x,y,c:choisi}}
  else if(mode==='place'){const[a,b]=cm(x,y);let d=4;objets.forEach((q,i)=>{const k=Math.hypot(q.x-a,q.y-b)-q.r;if(k<d){d=k;choisi=i}});if(choisi>=0)prise={i:choisi,dx:objets[choisi].x-a,dy:objets[choisi].y-b}}
  tc.setPointerCapture(e.pointerId);trait();outils()});
tc.addEventListener('pointermove',e=>{if(!prise)return;if(mode==='cale'){pousse(prise.c,(e.clientX-prise.x)/W(),(e.clientY-prise.y)/H());prise.x=e.clientX;prise.y=e.clientY}else{const[a,b]=cm(e.clientX,e.clientY);bougeObjet(prise.i,a+prise.dx,b+prise.dy)}trait()});
tc.addEventListener('pointerup',()=>{if(prise&&mode==='place')lache(prise.i);prise=null;trait()});tc.addEventListener('pointercancel',()=>{prise=null});
function bougeObjet(i,x,y){const o=objets[i];if(!o)return;const b=TABLE.bord(x,y);if(b>25)return;o.x=+x.toFixed(1);o.y=+y.toFixed(1);trait()}
/* lâché hors de la table : il est retiré ; sinon la rivière se recalcule autour de lui */
function lache(i){const o=objets[i];if(!o)return;const b=TABLE.bord(o.x,o.y);if(b>3){objets.splice(i,1);choisi=-1;outils()}else if(b>-o.r*.6){const[x,y]=TABLE.dedans(o.x,o.y),k=b+o.r*.6;o.x=+(o.x+x*k).toFixed(1);o.y=+(o.y+y*k).toFixed(1)}sauve();terrainBientot(30);trait()}
function ajoute(t){const r={a:13.5,v:4,p:13}[t]||4;let x=0,y=0;for(let k=0;k<60;k++){x=(Math.random()-.5)*TABLE.F.long*.6;y=(Math.random()-.5)*TABLE.F.large*.5;if(objets.every(o=>Math.hypot(o.x-x,o.y-y)>o.r+r+2))break}const n=t==='a'?1+Math.max(0,...objets.filter(o=>o.t==='a').map(o=>o.n||0)):0;objets.push({t,x:+x.toFixed(1),y:+y.toFixed(1),r,n});choisi=objets.length-1;sauve();terrainBientot(30);trait();outils()}
function grandit(i,d){const o=objets[i];if(o){o.r=Math.max(2.5,Math.min(24,o.r+d));sauve();terrainBientot();trait()}}

/* ---------- les boutons ---------- */
const bouton=(t,f,c)=>{const b=document.createElement('button');b.textContent=t;if(c)b.className=c;b.onclick=f;return b};
function outils(){const o=$('#outils');if(mode!=='cale'&&mode!=='place'){o.hidden=true;return}o.hidden=false;const R=(...b)=>{const d=document.createElement('div');d.className='rang';d.append(...b);return d},h=document.createElement('h2'),p=document.createElement('p');
  if(mode==='cale'){h.textContent='Caler l’image sur la table';p.textContent='Tire les ronds 1 à 4 jusqu’au bord de la nappe : 1 et 3 aux deux bouts, 2 et 4 sur les côtés. Le trait blanc doit suivre le bord, et les carreaux être bien carrés. Flèches du clavier pour les petits pas.';
    const f=document.createElement('div');f.className='fleches';for(const[t,n,l]of[['−','moins','Plus petit'],['+','plus','Plus grand'],['↺','gauche','Tourner à gauche'],['↻','droite','Tourner à droite']]){const b=bouton(t,()=>{GESTES[n]();trait()});b.setAttribute('aria-label',l);f.append(b)}
    o.replaceChildren(h,p,f,R(bouton('Quart de tour',()=>{GESTES.quart();trait()}),bouton('Effet miroir',()=>{GESTES.miroir();trait()}),bouton('Tout l’écran',()=>{GESTES.plein();trait()}),bouton('C’est calé',()=>setMode('place'),'fort')))}
  else{const s=objets[choisi];h.textContent='Placer les couverts';p.textContent=s?(s.t==='p'?'Plat':s.t==='v'?'Verre'+(s.n?' du convive '+s.n:''):'Assiette du convive '+(s.n||''))+' choisi. Glisse-le à sa place, ou hors de la table pour l’enlever.':'Fais glisser chaque rond sous la vraie assiette et le vrai verre. Hors de la table, il disparaît.';
    const L=s?[bouton('Plus petit',()=>grandit(choisi,-.5)),bouton('Plus grand',()=>grandit(choisi,.5)),bouton('Enlever',()=>{objets.splice(choisi,1);choisi=-1;sauve();terrainBientot(30);trait();outils()})]:[bouton('+ Assiette',()=>ajoute('a')),bouton('+ Verre',()=>ajoute('v')),bouton('+ Plat ou bouteille',()=>ajoute('p')),bouton('Tout replacer',()=>{neufs();terrain();trait()})];
    o.replaceChildren(h,p,R(...L,bouton('C’est bon',()=>setMode('marche'),'fort')))}}
function setMode(m){mode=m;choisi=-1;prise=null;document.body.classList.toggle('regle',m==='cale'||m==='place');document.body.classList.toggle('debut',m==='accueil');$('#accueil').hidden=m!=='accueil';if(m!=='marche'){$('#pAmb').hidden=$('#pTel').hidden=true}outils();trait();etatBientot();if(m==='marche'){SONS.init();document.body.classList.remove('montre')}}
function presse(sel,v){$$(sel+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(v))))}
function peint(){presse('#cForme',reg.forme);$('#nConv').textContent=reg.n;$('#mesures').hidden=reg.forme!=='autre';$('#mL').value=reg.long;$('#ml').value=reg.large;$('#mC').value=reg.coin;presse('#cHeure',reg.heure);presse('#cAss',reg.assiettes);presse('#cPoi',reg.poissons);$('#kMsg').checked=reg.messages;$('#kSur').checked=reg.surprises;$('#kVer').checked=reg.verres;$('#kSon').checked=reg.son;$('#gCla').value=reg.clarte}
function regle(o){Object.assign(reg,o);VIE.regle({poissons:reg.poissons,messages:reg.messages,surprises:reg.surprises,assiettes:reg.assiettes,verres:reg.verres});SONS.regle(reg.son);VISITE.regle({son:reg.son,cote:reg.cote});if('heure'in o)T=0;sauve();peint()}
$('#cForme').onclick=e=>{const b=e.target.closest('button');if(b)changeForme(b.dataset.v)};$$('[data-n]').forEach(b=>b.onclick=()=>changeN(reg.n+ +b.dataset.n));
for(const[id,k]of[['mL','long'],['ml','large'],['mC','coin']])$('#'+id).onchange=e=>{const v=+e.target.value;if(!isFinite(v))return;reg[k]=k==='coin'?v:Math.max(50,Math.min(k==='long'?210:140,v));changeForme('autre')};
$('#bCale').onclick=()=>setMode('cale');$('#bPlace').onclick=()=>setMode('place');$('#bGo').onclick=()=>{setMode('marche');if(!ESSAI)document.documentElement.requestFullscreen?.().catch(()=>{})};
$('#barre').onclick=e=>{const m=e.target.closest('button')?.dataset.m;if(!m)return;$('#pAmb').hidden=m!=='ambiance'||!$('#pAmb').hidden;$('#pTel').hidden=m!=='tel'||!$('#pTel').hidden;if(m==='plein')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});else if(m==='cale'||m==='place'||m==='accueil')setMode(m)};
$('#cHeure').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)regle({heure:v})};$('#cAss').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)regle({assiettes:v})};$('#cPoi').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)regle({poissons:+v})};
$('#cMoment').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)VIE.moment(v)};$('#kMsg').onchange=e=>regle({messages:e.target.checked});$('#kSur').onchange=e=>regle({surprises:e.target.checked});$('#kVer').onchange=e=>regle({verres:e.target.checked});$('#kSon').onchange=e=>regle({son:e.target.checked});$('#gCla').oninput=e=>regle({clarte:+e.target.value});
$$('[data-ferme]').forEach(b=>b.onclick=()=>{$('#pAmb').hidden=$('#pTel').hidden=true});
$('#eau').addEventListener('pointerdown',e=>{if(mode!=='marche')return;SONS.init();const[x,y]=cm(e.clientX,e.clientY);if(TABLE.bord(x,y)<-1&&!VISITE.touche(x,y))VIE.miette(x,y,4)});
addEventListener('keydown',e=>{if(e.target.closest?.('input,select'))return;const p=e.shiftKey?.01:.0015,f={ArrowLeft:[-p,0],ArrowRight:[p,0],ArrowUp:[0,-p],ArrowDown:[0,p]}[e.key];
  if(mode==='cale'){if(f){e.preventDefault();e.stopImmediatePropagation();pousse(choisi,...f);trait()}else if(/^[1-4]$/.test(e.key)){choisi=e.key-1;trait()}else if(e.key==='0'){choisi=-1;trait()}else if(e.key==='+'||e.key==='='){GESTES.plus();trait()}else if(e.key==='-'){GESTES.moins();trait()}else if(e.key==='Enter'||e.key==='Escape')setMode('marche')}
  else if(mode==='place'){if(e.key==='Escape')setMode('marche')}else if(mode==='marche'&&(e.key==='c'||e.key==='C'))setMode('place')},true);
let tm=0;const montre=()=>{document.body.classList.add('montre');document.body.classList.remove('calme');clearTimeout(tm);tm=setTimeout(()=>{if($('#pAmb').hidden&&$('#pTel').hidden&&!$('#barre').contains(document.activeElement))document.body.classList.remove('montre');if(mode==='marche')document.body.classList.add('calme')},3500)};addEventListener('pointermove',montre);
/* touche → : une surprise tout de suite (commandes communes de Geogame) */
if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>mode==='marche',nom:()=>'Une surprise',suite(){const M_=AMB.suite(reg.heure==='nuit'||heure>.6);VIE.moment(M_[surp++%M_.length])}});let surp=0;

/* ---------- la lumière du moment ---------- */
const LUM=AMB.lumieres||{jour:{amb:[1,1,1],sol:1,nuit:0,f:.85},soir:{amb:[1.04,.72,.50],sol:.62,nuit:.25,f:.7},nuit:{amb:[.24,.36,.62],sol:.12,nuit:1,f:.25}};
const mel=(a,b,u)=>({amb:a.amb.map((v,i)=>v+(b.amb[i]-v)*u),sol:a.sol+(b.sol-a.sol)*u,nuit:a.nuit+(b.nuit-a.nuit)*u,f:a.f+(b.f-a.f)*u});
/* « la journée défile » : 12 min de jour, 8 de soir, 14 de nuit, et on recommence ; deux minutes et demie de fondu à chaque fois */
const PH=AMB.phases||[['jour',12],['soir',8],['nuit',14]],HE={jour:0,soir:.5,nuit:1};
function lumiere(){if(reg.heure!=='defile'){heure=HE[reg.heure]??0;return LUM[reg.heure]||LUM.jour}const tot=PH.reduce((s,p)=>s+p[1],0);let m=(T/60)%tot;for(let i=0;i<3;i++){const[n,d]=PH[i];if(m<d){const u=Math.max(0,(m-d+2.5)/2.5),v=u*u*(3-2*u);const s=PH[(i+1)%3][0];heure=HE[n]+(HE[s]-HE[n])*v;return mel(LUM[n],LUM[s],v)}m-=d}return LUM.jour}
let cour=null;
function image(dt){T+=dt;const c=lumiere();cour=cour?mel(cour,c,Math.min(1,dt*1.2)):c;const pl=VIE.pluie,sol=cour.sol*(1-.45*pl);fondu=Math.min(1,fondu+dt*.8);
  VIE.reg.nuit=cour.nuit>.6;VIE.pas(dt);VISITE.pas(dt);SONS.averse(pl);RENDU.debut();VIE.dessine({sol,nuit:cour.nuit,amb:cour.amb.map(v=>v*reg.clarte*(1-.16*pl))});for(const m of VIE.mots)RENDU.mot(m.slot,m.x,m.y,25,m.r,Math.min(1,m.t*1.6,(m.d-m.t)*1.2));
  RENDU.fin(VIE.T,dt,{amb:cour.amb.map(v=>v*(1-.16*pl)),sol,feuillage:cour.f*(1-.5*pl),vent:pl,pluie:pl,reg:[reg.clarte*1.04,1.08,1.0,fondu]});VISITE.dessine(M,cour.amb,reg.clarte,fondu)}
let avant=0,lent=0,nb=0,som=0;
function boucle(t){if(fini)return;requestAnimationFrame(boucle);if(!RENDU.pret||!G)return;const d=Math.min(.05,(t-avant)/1000||.016);const brut=t-avant;avant=t;if(ESSAI&&!P.has('vif'))return;image(d);
  /* si l'ordinateur peine, l'image est calculée un peu plus petite */
  if(document.visibilityState==='visible'&&brut<400){som+=brut;if(++nb>=50){const m=som/nb;nb=som=0;if(m>27&&++lent>=2&&RENDU.finesse>.5){RENDU.finesse-=.12;lent=0}else if(m<=27)lent=0}}}

/* ---------- le téléphone (m.html) ---------- */
let code=lis('nappe_code',null);if(!code||!/^[A-Z]{4}$/.test(code.c||'')||!code.k){const L='ABCDEFGHJKLMNPQRSTUVWXYZ',h=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>L[v%24]).join('');code={c:h(4),k:h(10)};garde('nappe_code',code)}
const BASE=SUJET+code.c+'/'+code.k+'/',LI=[];let telVu=0,tEtat=0;
const etat=()=>({k:'etat',amb:AMB_ID,f:[TABLE.F.long,TABLE.F.large,TABLE.F.coin],forme:reg.forme,n:reg.n,mode,o:objets.map(o=>[o.t,o.x,o.y,o.r,o.n||0]),q:Q,s:G&&!G.trace?[G.source.slice(0,2),G.sortie.slice(0,2)]:0,v:G&&G.trace||0,r:{heure:reg.heure,poissons:reg.poissons,messages:reg.messages,surprises:reg.surprises,assiettes:reg.assiettes,verres:reg.verres,son:reg.son,clarte:reg.clarte,cote:reg.cote},ho:hotte?hotte.c:'',hv:VISITE.la,vis:VISITE.q});
const envoie=m=>{const s=JSON.stringify(m);for(const c of LI)if(c.connected)c.publish(BASE+'e',s)};
function etatBientot(){if(tEtat||!LI.length)return;tEtat=setTimeout(()=>{tEtat=0;if(Date.now()-telVu<90e3)envoie(etat())},90)}
const nombre=v=>typeof v==='number'&&isFinite(v);
/* la hotte de la cuisine : son adresse vient du téléphone (lib/paire.js), ses messages vont à VISITE. S'abonner ici suffit : la même liste sert à chaque reconnexion. */
let hotte=lis('nappe_hotte',null);if(!PAIRE.bon(hotte))hotte=null;const SUJ=[BASE+'t'],ponts=()=>'jeuxausol-hotte-v1/'+hotte.c+'/'+hotte.k+'/p';if(hotte)SUJ.push(ponts());
function relieHotte(c,k){const h={c,k};if(!PAIRE.bon(h)||hotte&&hotte.c===c&&hotte.k===k)return;for(const x of LI)if(hotte)x.unsubscribe(ponts());hotte=h;garde('nappe_hotte',h);SUJ[1]=ponts();for(const x of LI)if(x.connected)x.subscribe(ponts(),{qos:0});etatBientot()}
VISITE.init({objets:()=>objets,occupe:()=>mode!=='marche'||!RENDU.pret||fini,envoie:m=>{if(!hotte)return;const s=JSON.stringify(m);for(const c of LI)if(c.connected)c.publish(ponts(),s)}});
/* la page montre les trois boutons quand la hotte répond ; les téléphones voient la visite bouger */
let hvu=null,rien=1;setInterval(()=>{const h=VISITE.la;if(h!==hvu){hvu=h;$('#gVis').hidden=!h;etatBientot()}if(Date.now()-telVu<90e3){const o=VISITE.points;if(o.length||!rien){rien=!o.length;envoie({k:'v',o,q:VISITE.q})}}},170);
$('#cVis').onclick=e=>{const v=e.target.closest('button')?.dataset.v;if(v)VISITE.veut(v)};
function recoit(t,m){if(!m||typeof m!=='object')return;if(t!==BASE+'t'){if(hotte&&t===ponts())VISITE.recoit(m);return}telVu=Date.now();$('#telEtat').textContent='Un téléphone est relié.';const o=nombre(m.i)?objets[m.i]:null;
  switch(m.k){case'salut':envoie(etat());break;case'pose':if(o&&nombre(m.x)&&nombre(m.y)){bougeObjet(m.i,m.x,m.y)}break;case'lache':if(o)lache(m.i);etatBientot();break;case'ajoute':if(['a','v','p'].includes(m.t)&&objets.length<40)ajoute(m.t);break;case'ote':if(o){objets.splice(m.i,1);choisi=-1;sauve();terrainBientot(30);trait()}break;case'taille':if(o&&nombre(m.d))grandit(m.i,Math.max(-2,Math.min(2,m.d)));break;
    case'choisi':choisi=nombre(m.i)?m.i:-1;trait();break;case'forme':if(FORMES[m.v]||m.v==='autre')changeForme(m.v),trait();break;case'n':if(nombre(m.v)){changeN(Math.round(m.v));trait()}break;case'replace':neufs();terrain();trait();break;case'pousse':if(nombre(m.dx)&&nombre(m.dy)){choisi=nombre(m.i)?m.i:-1;pousse(choisi,Math.max(-.1,Math.min(.1,m.dx)),Math.max(-.1,Math.min(.1,m.dy)));trait()}break;case'geste':if(GESTES[m.v]){GESTES[m.v]();trait()}break;
    case'mode':if(['marche','cale','place'].includes(m.v))setMode(m.v);break;case'moment':VIE.moment(String(m.v));break;case'decor':if(Object.hasOwn(AMBIANCES,String(m.v))&&m.v!==AMB_ID)changeDecor(m.v);break;case'miette':if(nombre(m.x)&&nombre(m.y)&&TABLE.bord(m.x,m.y)<-1&&!VISITE.touche(m.x,m.y))VIE.miette(m.x,m.y,5);break;case'hotte':relieHotte(m.c,m.r);break;case'visite':if(m.v==='rappel')VISITE.rappelle();else if(['oeil','langue','petits'].includes(m.v))VISITE.veut(m.v);break;
    case'reg':{const r={},v=m.v||{};for(const k of['messages','surprises','verres','son'])if(typeof v[k]==='boolean')r[k]=v[k];if(['defile','jour','soir','nuit'].includes(v.heure))r.heure=v.heure;if(['lumiere','noir','eau'].includes(v.assiettes))r.assiettes=v.assiettes;if([-1,0,1,2,3].includes(v.cote))r.cote=v.cote;if([0,1,2].includes(v.poissons))r.poissons=v.poissons;if(nombre(v.clarte))r.clarte=Math.max(.6,Math.min(1.8,v.clarte));regle(r)}}}
/* un autre décor, demandé par le téléphone. Seule dans sa fenêtre, la page garde le plein écran : le nouveau décor s'ouvre dans un cadre, par-dessus l'ancien qui s'arrête. Le calage et les couverts sont communs. */
let fini=false;function changeDecor(v){if(fini)return;fini=true;const u=new URL(location.href);v==='riviere'?u.searchParams.delete('ambiance'):u.searchParams.set('ambiance',v);u.searchParams.set('marche','1');
  if(window!==parent)return location.replace(u.href);
  SONS.regle(false);for(const c of LI)try{c.end(true)}catch(e){}LI.length=0;const f=document.createElement('iframe');f.name='geogame-jeu';f.title=AMBIANCES[v].titre;f.allow='autoplay; fullscreen; screen-wake-lock';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#000';f.src=u.href;
  try{(RENDU.gl||$('#eau').getContext('webgl2'))?.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}document.body.className='';document.body.replaceChildren(f);f.onload=()=>{document.title=AMBIANCES[v].titre;f.contentWindow.focus()}}
function telephone(){const u=new URL('m.html',location.href);let rel=P.get('relais');u.search=paramsManette(rel);u.searchParams.delete('p');u.hash=code.c+'-'+code.k;for(const id of['#qr1','#qr2'])try{const q=qrcode(0,'M');q.addData(u.href);q.make();$(id).innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){}
  NAPPE.lien=u.href;for(const r of listeRelais())try{LI.push(brancheRelais(r,SUJ,recoit,()=>{}))}catch(e){}}

/* les mots de l'ambiance dans la page */
function habille(){document.title=AMB.titre;for(const e of $$('[data-mot]'))e.textContent=e.dataset.mot.split('.').reduce((o,k)=>o[k],AMB);$('#cMoment').replaceChildren(...AMB.moments.map(([v,t])=>{const b=document.createElement('button');b.dataset.v=v;b.textContent=t;return b}));
  for(const a of $$('#decors a')){const u=new URL(location.href);a.dataset.a==='riviere'?u.searchParams.delete('ambiance'):u.searchParams.set('ambiance',a.dataset.a);u.searchParams.delete('marche');a.href=u.href;if(a.dataset.a===AMB_ID)a.setAttribute('aria-current','true')}}
async function demarre(){habille();poseForme();peint();document.body.classList.add('debut');
  try{await RENDU.init($('#eau'))}catch(e){console.error(e);const s=$('#souci');s.hidden=false;s.textContent=e.message==='webgl2'?'Ce navigateur ne sait pas dessiner cette table (il manque WebGL 2). Ouvre la page dans Chrome ou Edge à jour, sur l’ordinateur relié au projecteur.':'Le décor n’a pas pu se charger ('+e.message+'). Recharge la page.';return}
  RENDU.surTaille=()=>{calageSuit();trait()};calageSuit();objets=Array.isArray(reg.objets)&&reg.objets.length?reg.objets.map(o=>({t:o[0],x:o[1],y:o[2],r:o[3],n:o[4]})):[];if(!objets.length)neufs();VIE.son=(n,v)=>SONS.joue(n,v);regle({});terrain();setMode(P.has('marche')?'marche':'accueil');telephone();requestAnimationFrame(boucle);NAPPE.pret=true}
for(const f of['700 20px Lora','italic 600 40px Lora'])document.fonts?.load(f).catch(()=>{});
const api={mode:setMode,regle,pret:false,lien:'',get objets(){return objets},get q(){return Q},get reg(){return reg},get etat(){return etat()},changeForme,changeN,relieHotte,poseQ,pousse,geste:n=>GESTES[n](),cm,ecr,
  avance(s,pas=1/30){fondu=1;let n=Math.round(s/pas);while(--n>0){T+=pas;VIE.pas(pas);VISITE.pas(pas)}image(pas)},image,saute(m){T=m*60;cour=null}};
setTimeout(demarre,0);return api})();
