/* Le téléphone du « Fantôme de la maison » : un aspirateur à fantômes.
   Un onglet par pièce de la maison (une par écran). Quand le fantôme est caché, on touche le meuble où l'on pense qu'il est ;
   quand il est débusqué, on garde le doigt sur ASPIRER (dans l'onglet de sa pièce) ; quand il veut fuir, on touche la rune affichée
   sur l'écran où il veut aller. Une mauvaise rune hante le téléphone : il faut le secouer.
   Tout ce qui s'affiche vient de l'écran principal ; le téléphone renvoie ses gestes, numérotés, et les répète jusqu'à confirmation. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,{PIECES,SPECTRES,RUNES}=FANTOME;
const NOMS=['Spectre','Chouette','Lanterne','Minuit','Brume','Grimoire','Corbeau','Citrouille','Hibou','Chandelle','Frisson','Farfadet'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer dans la chasse.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());
const etat=t=>{$('etat').textContent=t};

/* ---------- relier un écran de plus : ce téléphone chasse déjà ailleurs, et vient de scanner le QR code d'un autre écran ---------- */
let ancienne=null;try{ancienne=JSON.parse(ls('fa_salle'))}catch(e){}
const formulaire=v=>{for(const i of['intro','nom','couleurs','go'])$(i).style.display=v?'':'none'};
if(code&&ancienne&&/^[A-Z]{4}$/.test(ancienne.c||'')&&ancienne.c!==code&&typeof ancienne.u==='string'&&Date.now()-ancienne.t<30*60e3){$('lie').classList.add('on');$('l_code').textContent=ancienne.c;formulaire(false);
  $('l_non').onclick=()=>{$('lie').classList.remove('on');formulaire(true)};
  $('l_oui').onclick=()=>{$('l_oui').disabled=true;etat('Liaison de l’écran…');const t=JSON.stringify({id:moi.id,lie:ancienne.c});
    for(const url of listeRelais())brancheRelais(url,[],()=>{},(e,c)=>{if(e==='ok')for(const d of[0,500,1100])setTimeout(()=>{try{c.publish(SUJET+code+'/j/'+moi.id,t,{qos:0})}catch(x){}},d)});
    /* retour dans sa partie (si seule la fin de l'adresse change, il faut recharger la page) */
    setTimeout(()=>{const u=new URL(ancienne.u,location.href);location.replace(u.href);if(u.pathname+u.search===location.pathname+location.search)location.reload()},2800)}}

/* ---------- secouer le téléphone (quand il est hanté) ---------- */
let capteur=false,gx=0,gy=0,gz=0,g0=false,sm=0,derT=0,amp=0,pic=0;
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derT?t-derT:.016,.001,.1);derT=t;if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}
  const k=1-Math.exp(-dt/.4);gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.09));pic=Math.max(pic,clamp(sm/12,0,1))}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}else lache()});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');$('a_titre').textContent='Bienvenue, '+moi.n+' !';$('a_texte').textContent='On cherche la maison hantée…';connecte(pref,0)};

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],tab='',tenu=false;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  /* relais branché mais l'écran ne répond pas dessus : on essaie le suivant */
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel();if(!force&&t-der<(tenu||file.length||hanteF>t?.4:1))return;der=t;if(capteur){amp=pic;pic=clamp(sm/12,0,1)}else amp=0;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,p:tab,h:tenu?1:0,s:+amp.toFixed(2),x:file}),{qos:0})}
/* un geste : numéro, clé de l'instant (l'écran ignore un geste arrivé trop tard), quoi */
function geste(a){file.push([++na,S&&S.cle||'',a]);if(file.length>14)file.shift();envoie(true)}
setInterval(()=>envoie(false),150);

/* ---------- ce que dit l'écran ---------- */
let S=null,tR=0,mgVu=-1,tMsg=0,salles='',grilleDe='',runesDe='',repLoc=-1,froidF=0,grilleF=0,hanteF=0,finFu=0,durFu=1,chT=0,ch0=0;
const COURT={annonce:1,pris:1},court=e=>e!=='annonce'&&e!=='pris';
function recoit(m){if(!m||!m.ph)return;const t=reel();if(!vu)ls('fa_salle',JSON.stringify({c:code,u:location.href,t:Date.now()}));vu=t;etat('');
  if(m.ack)file=file.filter(f=>f[0]>m.ack);
  if(m.co!==undefined&&m.co!==moi.c&&COULEURS[m.co]){moi.c=m.co;peint()}
  S=m;tR=t;
  if(m.ph==='jeu'){montre('jeu');jeu(m,t)}
  else if(m.ph==='bilan'){lache();montre('bilan');$('hante').classList.remove('on');$('b_titre').textContent=m.ti||'';$('b_texte').textContent=m.tx||'';const s=m.st||[0,0,0,0];
    $('b_stats').innerHTML=[['cachettes trouvées',s[0]],['secondes d’aspiration',s[1]],['passages barrés',s[2]],['frayeurs',s[3]]].map(x=>'<div><b>'+(x[1]|0)+'</b>'+x[0]+'</div>').join('')}
  else{lache();montre('attente');$('hante').classList.remove('on');$('a_titre').textContent=m.ti||'';$('a_texte').textContent=m.tx||''}}
function message(t,bien){const e=$('msg');e.textContent=t;e.className='on'+(bien?' bien':'');clearTimeout(tMsg);tMsg=setTimeout(()=>e.className='',2200)}
function lache(){if(tenu){tenu=false;$('tenir').classList.remove('tenu');envoie(true)}}
const nomPiece=k=>PIECES[k]?PIECES[k].n:'';
function onglets(m){const k=m.sa.join();if(!m.sa.includes(tab))tab=m.sa[0];if(k!==salles){salles=k;const o=$('onglets');o.textContent='';if(m.sa.length>1)for(const s of m.sa){const b=document.createElement('button');b.textContent=PIECES[s].o;b.dataset.k=s;b.style.setProperty('--k',PIECES[s].c);b.onclick=()=>{if(tab===s)return;tab=s;lache();vib(15);envoie(true);jeu(S,reel())};o.appendChild(b)}}
  const vu=m.et==='sort'||m.et==='asp'||m.et==='sonne'||m.et==='fuite';for(const b of $('onglets').children){b.classList.toggle('choisi',b.dataset.k===tab);b.classList.toggle('ici',vu&&b.dataset.k===m.ou&&m.ou!==tab)}}
function jeu(m,t){const sp=SPECTRES[m.k]||SPECTRES[0],e=m.et,seule=m.sa.length<2;onglets(m);document.documentElement.style.setProperty('--f','rgb('+sp.c.map(v=>Math.round((.35+.65*v)*255)).join(',')+')');
  $('t_nom').textContent=sp.n;const B=$('t_bocaux');if(B.children.length!==5)B.innerHTML='<i></i><i></i><i></i><i></i><i></i>';[...B.children].forEach((b,i)=>b.classList.toggle('plein',i<m.pris));
  if(m.mg&&m.mg.k!==mgVu){if(mgVu>=0||m.mg.k>0){message(m.mg.x,m.mg.b);vib(m.mg.b?[40,40,90]:140)}mgVu=m.mg.k}
  froidF=t+(m.cd||0);grilleF=t+(m.hot||0);chT=t;ch0=m.ch||0;
  if(m.ha>0){if(hanteF<=t)vib([200,80,200,80,300]);hanteF=t+m.ha}else hanteF=0;
  let ti='',tx='',G=false,A=false,R=false;
  if(e==='annonce'){ti=sp.n;tx=sp.d}
  else if(e==='vol'){ti='Suis-le des yeux !';tx=seule?'Regarde l’écran : il va se cacher dans un meuble.':'Regarde les écrans : il va se cacher dans un meuble, dans l’une des pièces.'}
  else if(e==='cache'){G=true;ti='Où se cache-t-il ?';tx=(seule?'':'Choisis la pièce, puis t')+(seule?'T':'')+'ouche sa cachette. Une erreur coûte '+m.pen+' secondes à tout le monde.'}
  else if(e==='sort'){ti='Débusqué !';tx='Il sort '+(PIECES[m.ou]?PIECES[m.ou].de:'')+'. Prépare ton aspirateur !'}
  else if(e==='asp'||e==='sonne'){if(tab===m.ou||seule){A=true;ti=e==='sonne'?'Il est sonné !':'Aspire-le !';tx=''}else{ti='Il est '+PIECES[m.ou].dans+' !';tx='Touche l’onglet « '+nomPiece(m.ou)+' » pour l’aspirer.'}}
  else if(e==='fuite'&&m.fu){R=true;const f=m.fu,reste=f.bes-f.ok;ti=seule?'Il va s’enfuir !':'Il veut fuir '+PIECES[f.vers].vers+' !';
    tx=f.rep>0?'Bonne rune ! '+(reste>0?'Encore '+reste+' à trouver par les autres.':''):f.rep<0?'Mauvaise rune…':'Quelle rune est affichée '+(seule?'à l’écran':'sur l’écran '+PIECES[f.vers].de)+' ? Touche-la vite !';
    if(runesDe!==m.cle){runesDe=m.cle;repLoc=-1;durFu=Math.max(1,f.fin);const r=$('runes');r.textContent='';for(const i of f.ru){const b=document.createElement('button');b.innerHTML='<svg viewBox="-8 -8 116 116"><path d="'+RUNES[i]+'"/></svg>';b.onclick=()=>{if(repLoc>=0||S.fu&&S.fu.rep)return;repLoc=i;b.classList.add('moi');r.classList.add('fait');vib(30);geste(['r',i])};r.appendChild(b)}}
    finFu=t+f.fin;$('runes').classList.toggle('fait',repLoc>=0||!!f.rep)}
  else if(e==='pris'){ti='Dans le bocal !';tx=sp.n+' ne hantera plus personne.'}
  if(!A)lache();if(!R)runesDe='';
  $('z_titre').textContent=ti;$('z_texte').textContent=tx;$('z_texte').style.display=tx?'':'none';
  $('grille').classList.toggle('on',G);$('asp').classList.toggle('on',A);$('runes').classList.toggle('on',R);$('sablier').classList.toggle('on',R);
  if(G&&grilleDe!==tab){grilleDe=tab;const g=$('grille');g.textContent='';FANTOME.objets(tab).forEach((o,i)=>{const b=document.createElement('button');b.style.backgroundImage='url(img/'+tab+'-'+o.k+'.webp)';b.innerHTML='<span></span>';b.firstChild.textContent=o.t;
      b.onclick=()=>{const n=reel();if(n<froidF||!S||S.et!=='cache')return;froidF=n+.7;vib(25);geste(['s',tab,i])};g.appendChild(b)})}
  if(A)$('energie').firstChild.style.transform='scaleX('+clamp(m.en,0,1)+')';
  minuteur()}
/* le doigt sur ASPIRER */
const T=$('tenir');
T.addEventListener('pointerdown',e=>{e.preventDefault();if(!S||S.ph!=='jeu'||reel()<grilleF||reel()<hanteF)return;try{T.setPointerCapture(e.pointerId)}catch(x){}tenu=true;T.classList.add('tenu');vib(30);envoie(true)});
for(const k of['pointerup','pointercancel','lostpointercapture'])T.addEventListener(k,()=>lache());
/* ce qui bouge entre deux nouvelles de l'écran : l'heure, la chauffe, les attentes */
function minuteur(){if(!S||S.ph!=='jeu')return;const t=reel(),m=S,va=court(m.et),rs=Math.max(0,m.rs-(va?t-tR:0)),s=86400-Math.ceil(rs),H=$('t_heure');
  H.textContent=s>=86400?'00:00:00':'23:'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');H.classList.toggle('vite',rs<60);
  $('grille').classList.toggle('froid',t<froidF&&froidF-t>.75||t<hanteF);
  const gr=t<grilleF,ch=clamp(ch0+(tenu&&!gr?(t-chT)/6:-(t-chT)/2.6),0,1);$('chauffe').firstChild.style.transform='scaleX('+(gr?1:ch)+')';T.classList.toggle('grille',gr);if(gr&&tenu)lache();
  $('tenir_t').textContent=gr?'SURCHAUFFE '+Math.ceil(grilleF-t)+' s':'ASPIRER';$('asp_t').textContent=gr?'Laisse refroidir…':tenu?(m.nh>1?m.nh+' aspirateurs en marche. Lâche avant la surchauffe !':'Tiens bon, et lâche avant la surchauffe !'):'Garde le doigt appuyé.';
  if(tenu&&!gr)vib(18);
  $('sablier').firstChild.style.transform='scaleX('+clamp((finFu-t)/durFu,0,1)+')';
  const ha=t<hanteF;$('hante').classList.toggle('on',ha);if(ha)$('h_texte').textContent=(capteur?'Secoue-le pour chasser l’esprit':'L’esprit s’en va')+' ('+Math.ceil(hanteF-t)+' s)'}
setInterval(minuteur,120);
}
