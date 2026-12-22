/* Manette du téléphone pour « Le DJ fou » : il montre l'ordre secret, sent les gestes et les juge lui-même.
   Le téléphone connaît l'heure de l'écran (horloges accordées par allers-retours), donc l'instant exact de chaque battement :
   le retard du réseau ne compte pas dans la note. L'échauffement mesure en plus le décalage propre à chacun
   (enceinte Bluetooth, habitude de frapper un peu tard) et le retire ensuite. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Platine','Vinyle','Paillette','Zigzag','Tempo','Biscotte','Scratch','Praline','Boogie','Disco','Refrain','Maracas'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- accueil ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la piste.';$('go').disabled=true;$('go').style.opacity=.4}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}

/* ---------- la manche en cours, reçue de l'écran ---------- */
let S=null,moiJ=null,phase='',mi=-1,Q=[],nJ=0,nAtt=0,dh=null,ech=[],off=.05,coh=0,cale=[],vu=0;
const heure=()=>reel()+dh,temps=T=>(T-S.b0)/S.per;
const debut=()=>S.sg[0][0],ordre=i=>i<0?ESSAI:ORDRES[i]||ESSAI;
function moment(k){for(let i=0;i<S.sg.length;i++){const[b,n]=S.sg[i];if(k<b)return{e:i?'pause':'lit',i,b,n,r:b-k};if(k<b+n)return{e:'joue',i,b,n,r:b+n-k}}return{e:'fini',i:S.sg.length-1,b:S.fin,n:0,r:0}}
/* ce qu'on attend au temps b (numéro entier) : [ordre, geste attendu ?, silence surveillé ?] */
function attendu(b){for(let i=0;i<S.sg.length;i++){const[d,n]=S.sg[i];if(b>=d&&b<d+n){const o=ordre(moiJ[5][i]),g=o[3];if(g!=='coup'&&g!=='saut')return{o,g,i,p:b-d};const m=o[4],q=(b-d)%4,un=m[q]==='1';
      /* juste avant une frappe, on arme son geste : ce silence-là n'est pas surveillé, sauf dans « trois coups et silence » */
      return{o,g,i,p:b-d,un,garde:!un&&(m==='1110'||m[(q+1)%4]!=='1')}}}return null}
function pose(b,v){const i=b-debut();if(i<0||i>=Q.length||Q[i]!=='-')return false;Q[i]=v;affiche(v);envoieDirect(true);return true}
function nouvelleManche(){mi=S.mi;Q=Array(S.fin-debut()).fill('-');nJ=nAtt=0;cale=[];niv=8;for(let b=debut();b<S.fin;b++)if(!attendu(b))Q[b-debut()]='_';
  if(!S.mi)coh=0;else if(coh<=.5&&S.om!==null)off0=S.om;off=off0;seg=0;vib([60,40,60])}
/* off0 : décalage mesuré à l'échauffement ; off : le même, qui s'ajuste un peu pendant un ordre */
let off0=.05,niv=8,seg=0;

/* ---------- capteurs ---------- */
let capteur=false,gyro=false,gx=0,gy=0,gz=0,g0=false,sm=0,derT=0,vol=0,tVol=-9,cand=null,tPic=-9,arme=true,wx=0,wy=0,wz=0,wm=0;
/* mesures cumulées sur le temps en cours (tour, immobilité, ralenti) */
let cu={b:-1,n:0,s:0,m:0,w:0};
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration,r=e.rotationRate;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derT?t-derT:.016,.001,.1);derT=t;
  if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}const kg=1-Math.exp(-dt/.35);gx+=(a.x-gx)*kg;gy+=(a.y-gy)*kg;gz+=(a.z-gz)*kg;
  const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.022));
  if(Math.hypot(a.x,a.y,a.z)<5){vol+=dt;if(vol>.06)tVol=t}else vol=0;
  if(r&&r.alpha!=null){gyro=true;const kw=1-Math.exp(-dt/.3);wx+=(r.alpha-wx)*kw;wy+=(r.beta-wy)*kw;wz+=(r.gamma-wz)*kw;wm=Math.hypot(wx,wy,wz)}
  /* compte de toutes les secousses franches, pour repérer celui qui secoue sans arrêt */
  if(!haut&&sm>niv*.6){haut=true;secousse()}else if(haut&&sm<niv*.5)haut=false;
  cu.n++;cu.s+=sm;cu.m=Math.max(cu.m,sm);cu.w+=wm;
  /* un geste = un sommet d'accélération ; il faut redescendre avant d'en compter un autre */
  if(arme){if(sm>2&&(!cand||sm>cand.v))cand={v:sm,t};if(cand&&(sm<cand.v*.8||t-cand.t>.07)){geste(cand.t,cand.v,cand.t-tVol<.4);tPic=cand.t;cand={...cand};arme=false}}
  else if(sm<cand.v*.55||t-tPic>.3){if(t-tPic>.13){arme=true;cand=null}}}
let haut=false;function secousse(){if(!S||S.ph!=='manche'||dh===null||!moiJ)return;const A=attendu(Math.floor(temps(reel()+dh-off)));if(A&&A.un!==undefined)nJ++}
/* un geste vient d'être senti à l'instant t (heure du téléphone), de force v ; saute = il suit un court vol */
function geste(t,v,saute){if(!S||S.ph!=='manche'||dh===null||!moiJ)return;const T=t+dh,per=S.per,kb=temps(T);
  if(!S.mi&&v>3&&kb>debut()-4.5&&kb<S.fin+.4)calibre(kb-Math.round(kb),v);
  const k=temps(T-off),b=Math.round(k),e=(k-b)*per,A=attendu(b);if(!A||A.un===undefined)return;if(A.i!==seg){seg=A.i;off=off0}
  if(!A.un){if(A.garde&&Math.abs(k-b)<.3&&v>Math.max(3.5,niv*.65))pose(b,'x');return}
  if(v<clamp(niv*.42,2.4,6.5)||A.g==='saut'&&!saute&&v<15)return;
  const x=Math.abs(e),lim=Math.min(.21,per*.4);if(x>lim)return;
  if(pose(b,x<.075?'3':x<.125?'2':'1')){niv+=(clamp(v,3,22)-niv)*.2;const sa=A.g==='saut';if(x<.17)off=clamp(off+e*(sa?.2:.07),off0-(sa?.16:.08),off0+(sa?.16:.08))}}
/* l'échauffement : moyenne circulaire du décalage entre les coups et les temps */
function calibre(f,v){cale.push([f,v]);if(cale.length<4)return;const med=cale.map(q=>q[1]).sort((a,b)=>a-b)[cale.length>>1];let x=0,y=0,n=0;for(const[f,v]of cale){if(v<med*.6)continue;x+=Math.cos(f*TAU);y+=Math.sin(f*TAU);n++}
  coh=n>=4?Math.hypot(x,y)/n:0;if(coh>.5){off=Math.atan2(y,x)/TAU*S.per;off0=off}}
/* à la fin de chaque temps : on note les ordres continus et les gestes oubliés */
function finsDeTemps(T){const k=temps(T-off);const b=Math.floor(k);
  if(b!==cu.b){const A=attendu(cu.b);if(A&&A.un===undefined&&cu.n>2){const s=cu.s/cu.n,m=cu.m,w=cu.w/cu.n;let v='0';
      if(A.g==='fige')v=m<.75?'3':m<1.4?'2':m<2.6?'1':'0';
      else if(A.g==='tour'){const r=w*A.o[4]*S.per/360;v=r>.72&&r<1.4?'3':r>.52&&r<1.8?'2':r>.3&&r<2.6?'1':'0'}
      else{const bouge=gyro?w>11||s>.45:s>.25;v=!bouge?'0':m<3.2&&w<95?'3':m<5&&w<140?'2':m<7?'1':'0'}
      if(A.p>0)pose(cu.b,v);else{const i=cu.b-debut();if(Q[i]==='-')Q[i]='_'}}
    cu={b,n:0,s:0,m:0,w:0}}
  /* un temps passé sans geste */
  const lim=(Math.min(.21,S.per*.4)+.13)/S.per;for(let i=Math.floor(k-lim);i>=debut()&&i>k-6;i--){if(Q[i-debut()]!=='-')continue;const A=attendu(i);if(!A)continue;if(A.un)pose(i,'0');else if(A.un===false)pose(i,'.');else if(k-i>2)pose(i,'0')}}
/* secouer sans arrêt finit toujours par tomber sur un temps : on baisse alors la note */
function soin(){let n=0;for(let b=debut();b<S.fin&&b<temps(heure());b++){const A=attendu(b);if(A&&A.un!==undefined)n+=A.un?1:.5}const r=nJ/Math.max(1,n);return n>3&&r>2.1?clamp((2.1/r)**2,.25,1):1}
function vigueur(){if(!S||S.ph!=='manche'||dh===null||!moiJ)return clamp(sm/14,0,1);const A=attendu(Math.floor(temps(heure()-off)));if(A&&A.g==='tour')return clamp(wm*A.o[4]*S.per/360*.6,0,1);if(A&&A.g==='lent')return clamp(wm/160+sm/8,0,.6);return clamp(sm/14,0,1)}

async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
$('tape').addEventListener('pointerdown',e=>{e.preventDefault();sm=12;geste(reel(),12,true)});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- relais : présentation et secours ---------- */
let client=null,ok=false,seq=0,derRelais=0,derDirect=0,derH=0;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;majEtat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(t.endsWith('/e')){if(!direct||reel()-vuDirect>2)recoit(m)}else if(m.h!==undefined){if(!direct)accorde(+m.h,+m.e)}else reponse(m)},e=>{if(e==='ok'){ok=true;majEtat();envoieRelais(true);essais=0;setTimeout(lanceDirect,300)}else if(c===client){ok=false;majEtat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoieRelais(force){if(!client||!ok)return;const t=reel(),vite=!direct&&phase==='manche';if(!force&&t-derRelais<(vite?.12:1))return;derRelais=t;
  const m={id:moi.id,n:moi.n,c:moi.c,s:seq++,cap:capteur?gyro?3:1:0,off:+off.toFixed(3),coh:+coh.toFixed(2),tr:mi,a:+vigueur().toFixed(2),f:phase==='manche'&&S?+soin().toFixed(2):1,q:direct?'':Q.join('')};if(!direct)m.h=+t.toFixed(4);
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify(m),{qos:0})}

/* ---------- liaison directe (voir serveur/direct.js) ---------- */
let pc=null,dc=null,direct=false,essais=0,kSig=0,rtt=-1,vuDirect=0;
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(!directPossible||!ok||essais>=5)return;essais++;fermeDirect();const k=kSig;
  try{const o=await directAppelle();if(k!==kSig){o.pc.close();return}pc=o.pc;dc=o.dc;
    dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;vuDirect=reel();ech=[];derH=0;majEtat()};
    dc.onclose=()=>{if(k!==kSig)return;direct=false;ech=[];majEtat();setTimeout(lanceDirect,1500)};
    dc.onmessage=e=>{const d=String(e.data);vuDirect=reel();if(d[0]==='h'){const a=d.slice(1).split(',');accorde(+a[0],+a[1])}else if(d[0]==='s'){let m;try{m=JSON.parse(d.slice(1))}catch(e){return}recoit(m)}};
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({sdp:o.sdp,k:moi.id+k}),{qos:0});
    setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||!m||m.k!==moi.id+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
function envoieDirect(force){if(!direct||!dc||dc.readyState!=='open')return;const t=reel();if(!force&&t-derDirect<.03)return;derDirect=t;
  try{dc.send('v'+[seq++,mi,vigueur().toFixed(2),phase==='manche'&&S?soin().toFixed(2):1,phase==='manche'?Q.join(''):''].join())}catch(e){}}
/* accord des horloges : l'aller-retour le plus court des derniers essais est le plus sûr */
function accorde(tel,ecran){const t=reel(),d=t-tel;if(!(d>=0&&d<3)||!isFinite(ecran))return;ech.push([d,ecran+d/2-t]);if(ech.length>16)ech.shift();dh=ech.reduce((a,b)=>b[0]<a[0]?b:a)[1];if(direct){rtt=Math.round(d*1000);try{dc.send('r'+rtt)}catch(e){}}majEtat()}
function majEtat(txt){$('etat').textContent=txt||(!ok&&!direct?'Connexion…':direct?'Liaison directe'+(rtt>=0?' · '+rtt+' ms':''):'Liaison par relais · piste '+code)}

/* ---------- ce que dit l'écran ---------- */
const rang=r=>r===1?'1er':r+'e';
function recoit(m){if(!m||!m.j)return;vu=reel();S=m;moiJ=m.j.find(x=>x[0]===moi.id)||null;if(moiJ&&moiJ[2]!==moi.c){moi.c=moiJ[2];peint()}
  if(m.ph!==phase){phase=m.ph;if(phase!=='manche')mi=-1;if(phase==='fin'||phase==='bilan'&&m.g===moi.id)vib([80,60,80,60,200])}
  if(phase==='manche'&&moiJ&&moiJ[5].length&&m.mi!==mi)nouvelleManche();
  if(!moiJ||phase==='attente'||phase==='intro'){montre('attente');$('att_titre').textContent=!moiJ?'On t’ajoute à la piste…':phase==='intro'?'Prépare-toi !':'C’est bon, '+moi.n+' !';
    $('att_texte').textContent=!moiJ?(m.plein?'La piste est pleine : tu danseras la prochaine partie.':m.ph!=='attente'?'Une partie est en cours : tu danseras la prochaine.':'Patiente une seconde.'):phase==='intro'?'Ton premier ordre arrive ici. Garde-le secret !':m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':'Ça va commencer.'}
  else if(phase==='bilan'){montre('bilan');const es=!m.mi,roi=m.g===moi.id;$('b_haut').textContent=es?'Échauffement':'Manche '+m.mi+' : '+MANCHES[m.mi].nom;$('pct').textContent=es?'🎧':moiJ[6]+' %';
    $('b_titre').textContent=es?(coh>.5?'Ton téléphone est calé !':'On continue !'):roi?'Tu fais briller la piste !':moiJ[6]>=75?'Quel sens du rythme !':moiJ[6]>=45?'Pas mal du tout !':'Le DJ t’a à l’œil…';
    $('b_texte').textContent=es?'Les prochains ordres sont secrets : ne montre plus ton écran.':(moiJ[7]?'Ton duo secret : '+moiJ[7]+'. ':'')+moiJ[3]+' points, tu es '+rang(moiJ[4])+' sur '+m.j.length+'.'}
  else if(phase==='fin'){montre('bilan');$('b_haut').textContent='Fin de la partie';$('pct').textContent=rang(moiJ[4]);$('b_titre').textContent=moiJ[4]===1?'DJ de la soirée !':moiJ[3]+' points';$('b_texte').textContent='Une nouvelle partie repart toute seule. Garde cette page ouverte.'}
  else montre('jeu')}
let tJuge=-9;function affiche(v){if(v==='.'||v==='_')return;$('juge').textContent={3:'Parfait !',2:'Bien !',1:'Presque…',0:'Raté',x:'Trop tôt !'}[v];$('jeu').classList.toggle('parfait',v==='3');tJuge=reel()}

/* ---------- boucle : l'ordre à l'écran, le métronome, les envois ---------- */
let vuOrdre='',derK=-1;
function dessine(){if(phase!=='manche'||!moiJ||page!=='jeu')return;if(dh===null){$('titre').textContent='Une seconde…';return}
  const T=heure(),k=temps(T),m=moment(k),o=ordre(moiJ[5][m.i]),coup=o[3]==='coup'||o[3]==='saut',cle=mi+'/'+m.i,bat=k>0?Math.pow(1-(k%1),2):0;
  if(cle!==vuOrdre){vuOrdre=cle;$('emo').textContent=o[0];$('titre').textContent=o[1];$('consigne').textContent=o[2];$('motif').innerHTML=coup?[...o[4]].map(q=>'<i class="'+(q==='1'?'oui':'non')+'"></i>').join(''):'';$('juge').textContent='';if(m.e==='pause')vib([200,80,200])}
  $('jeu').classList.toggle('change',m.e==='pause');
  $('haut').textContent=m.e==='pause'?'CHANGEMENT ! Nouvel ordre secret':!mi?'Échauffement, tous ensemble':m.e==='lit'?'Ton ordre secret'+(MANCHES[mi].duo?' (quelqu’un a le même)':MANCHES[mi].meme?' (le même pour tous)':''):'Manche '+mi+' sur '+(MANCHES.length-1);
  if(m.e==='lit'||m.e==='pause'){const r=Math.ceil(m.r);$('juge').textContent=r<=4?String(r):'Lis bien…';if(r!==derK){derK=r;if(r<=4)vib(r===1?90:35)}}
  else if(m.e==='joue'){derK=-1;if(T&&reel()-tJuge>.7||m.n-m.r<.4&&reel()-tJuge>m.n*S.per-.4)$('juge').textContent=m.n-m.r<1?'Go !':''}
  else $('juge').textContent='Stop !';
  document.documentElement.style.setProperty('--b',bat.toFixed(2));
  const j=m.e==='joue'?(Math.floor(k)-m.b)%4:-1;[...$('motif').children].forEach((e,i)=>e.classList.toggle('ici',i===j));
  const E=$('emo').style,on=!coup||m.e!=='joue'||o[4][Math.max(0,j)]==='1'?bat:0;
  E.transform=o[3]==='saut'?'translateY('+(-9*Math.sin(Math.PI*clamp(on?1-(k%1):0,0,1)))+'vh)':o[3]==='tour'?'rotate('+(k/o[4]*360%360)+'deg)':o[3]==='fige'?'none':o[3]==='lent'?'translateX('+Math.sin(k*.6)*8+'vw)':'scale('+(1+.2*on)+') rotate('+(-9*on)+'deg)';
  $('tape').style.display=!capteur&&coup?'block':'none'}
function pas(){if(S&&S.ph==='manche'&&moiJ&&dh!==null&&Q.length&&S.mi===mi)finsDeTemps(heure());if(!capteur)sm*=.8;
  const t=reel();if(direct&&t-derH>(ech.length<8?.2:1)){derH=t;try{dc.send('h'+t.toFixed(4))}catch(e){}}
  if(direct&&t-vuDirect>3.5){essais=0;lanceDirect()}envoieDirect(false);envoieRelais(false);
  if((ok||direct)&&vu&&t-vu>6)majEtat('L’écran ne répond plus… vérifie qu’il est allumé.')}
setInterval(pas,20);(function f(){dessine();requestAnimationFrame(f)})();
window.__manette={moi,geste,mouvement,get dh(){return dh},get off(){return off},get coh(){return coh},get Q(){return Q.join('')},get S(){return S},get phase(){return phase},get direct(){return direct},get rtt(){return rtt},get soin(){return S&&phase==='manche'?soin():1},temps:()=>S&&dh!==null?temps(heure()):null,ordre:()=>{if(!S||!moiJ||phase!=='manche'||dh===null)return null;const m=moment(temps(heure()));return{...m,o:ordre(moiJ[5][m.i]),per:S.per}}};
}
