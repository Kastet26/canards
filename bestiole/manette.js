/* La bestiole sur le téléphone : la nourrir, la câliner, la faire danser. Aucun compte, aucune installation.
   Le téléphone ne décide de rien : il envoie ses gestes à l'écran, qui tient la vie de la bestiole et renvoie son état. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const METS={clementine:['Clémentine','🍊'],chocolat:['Chocolat','🍫'],fromage:['Fromage','🧀'],carotte:['Carotte','🥕'],fraise:['Fraise','🍓'],biscuit:['Biscuit','🍪'],popcorn:['Pop-corn','🍿'],sucette:['Sucette','🍭'],cornichon:['Cornichon','🥒'],piment:['Piment','🌶️']};
const ICONE={calinde:'🤗',calins:'🤗',danse:'💃',guilis:'😆',neuf:'🎁',gribouille:'🖍️',noir:'💡',envers:'🙃'},ONGLET={met:'nourrir',neuf:'nourrir',calinde:'caliner',calins:'caliner',guilis:'caliner',danse:'danser',c:'caliner',d:'danser',t:'caliner'};
let V=null,vu=0,dedans=false,onglet='nourrir',derVoeu=0,derBet='';
let tDit=0;const dit=(t,d=4)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=document.createElement('button');b.type='button';b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peintC()};$('couleurs').append(b)});
const peintC=()=>[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));peintC();
if(!code){$('pascode').textContent='Scanne le QR code affiché à côté de la bestiole pour entrer.';$('go').disabled=true}
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
function entre(){tEntree=tCoupe=now();ls('cn_nom',moi.n);ls('cn_coul',moi.c);APPLIS.entree();dedans=true;$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);connecte(pref,0);eveil()}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return $('pascode').textContent='Écris ton prénom : elle saura qui s’occupe d’elle.'}moi.n=n;entre()};

/* ---------- relais ---------- */
let client=null,ok=false,tEntree=0,tCoupe=0;const attente=new Map();
function connecte(i,essai){const R=listeRelais(),url=R[i%R.length];if(ok||!tCoupe)tCoupe=now();ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){V=m;vu=now();peint()}else{const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}},e=>{if(c!==client)return;if(e==='ok'){ok=true;tCoupe=0;coucou()}else{if(ok||!tCoupe)tCoupe=now();ok=false}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu||now()-vu>12))connecte(i+1,essai+1)},essai<R.length*3?8000:20000)}
const publie=m=>{if(client&&ok)client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...m}),{qos:0})},coucou=()=>{if(dedans)publie({})};
/* une demande est répétée jusqu'à la réponse de l'écran */
function demande(m,s=10){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie({...m,k})})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2){a.t=now();publie(a.m)}}
  souci();secondes()},500);
/* rien ne vient : on dit ce qui manque et quoi faire, plutôt que de laisser chercher sans fin */
function souci(){if(!dedans)return;const s=$('souci'),muet=!vu||now()-vu>8;let t='',a='';
  if(muet){$('humeur').textContent=vu?'L’écran ne répond plus…':'On la cherche…';
    if(!ok&&now()-tCoupe>9){t='Pas de connexion à Internet';a='Vérifie le Wi-Fi ou les données mobiles de ton téléphone. Ça repart tout seul dès que le réseau revient.'}
    else if(!vu&&now()-tEntree>10){t='L’écran de la bestiole ne répond pas';a='Elle doit rester ouverte sur la tablette, le PC ou la télé. Ouvre « La bestiole de la fête » sur l’écran, puis scanne le QR code qu’elle affiche.'}
    else if(vu&&now()-vu>12){t='L’écran de la bestiole s’est endormi';a='Rallume la tablette ou rouvre la page de la bestiole : tu la retrouveras ici sans rien refaire.'}}
  if(s.hidden===!t&&$('sTitre').textContent===t)return;s.hidden=!t;$('sTitre').textContent=t;$('sAide').textContent=a;document.body.classList.toggle('seul',!!t)}
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}});
async function eveil(){try{if('wakeLock'in navigator&&dedans)await navigator.wakeLock.request('screen')}catch(e){}}

/* ---------- ce que dit l'écran ---------- */
function peint(){const v=V;if(!v)return;const img='img/portrait-'+(/^[a-z]+$/.test(v.pel||'')?v.pel:'roux')+'.webp';for(const i of['pS','pC'])if(!$(i).src.endsWith(img))$(i).src=img;
  $('nomB').textContent=v.nom;$('humeur').textContent='Elle '+v.dit;$('tete').classList.toggle('triste',['boude','pleure','ennui'].includes(v.h));
  [...$('jauges').children].forEach((e,i)=>{e.querySelector('b').style.width=Math.max(3,v.j[i])+'%';e.classList.toggle('bas',v.j[i]<=38)});
  const e=$('envie'),w=v.voeu,b=v.bet,x=b||w;e.hidden=!x;e.classList.toggle('alerte',!!b);
  for(const o of $('onglets').children)o.classList.remove('voulu');
  if(b){$('eIcone').textContent=ICONE[b.k];$('eTitre').textContent='Bêtise ! '+v.nom+' '+b.titre;$('eAide').textContent=b.quoi;$('eBarre').hidden=false;$('eBarre').firstChild.style.width=b.p*100+'%';$('eSec').textContent='';e.classList.remove('moi');
    marque(ONGLET[b.r]);if(derBet!==b.k){derBet=b.k;vib([80,60,80]);va(ONGLET[b.r])}}
  else{derBet='';if(w){const amoi=w.k==='calinde'&&w.cible===moi.id;e.classList.toggle('moi',amoi);$('eIcone').textContent=w.met?METS[w.met][1]:ICONE[w.k]||'✨';
    $('eTitre').textContent=amoi?'C’est TOI qu’elle réclame !':v.nom+' '+w.txt;$('eAide').textContent=amoi?'Vite, un câlin !':w.aide;$('eBarre').hidden=w.k==='met'||w.k==='neuf';$('eBarre').firstChild.style.width=clamp(w.p,0,1)*100+'%';
    marque(ONGLET[w.k]);if(derVoeu!==w.i){derVoeu=w.i;vib(amoi?[120,80,120,80,200]:60);if(amoi)va('caliner')}}}
  for(const bt of $('mets').children){const k=bt.dataset.k,g=v.con&&v.con[k];bt.classList.toggle('adore',g==='adore');bt.classList.toggle('beurk',g==='beurk');bt.querySelector('em').textContent=g==='adore'?'♥':g==='beurk'?'✗':g==='bon'?'✓':'';
    bt.classList.toggle('voulu',!!w&&!b&&((w.k==='met'&&w.met===k)||(w.k==='neuf'&&!g&&k!=='piment')))}
  $('danseurs').textContent=v.nd>1?v.nd+' danseurs en même temps !':v.nd===1?'1 danseur… qui d’autre ?':'';
  const p=$('pied');p.replaceChildren();const g=document.createElement('b');g.textContent=v.xp+(v.xp>1?' vœux exaucés':' vœu exaucé');p.append(g,v.suiv?' · encore '+v.suiv[1]+' pour lui offrir '+v.suiv[0]:' · elle a tout gagné !');secondes()}
const marque=o=>{for(const b of $('onglets').children)b.classList.toggle('voulu',b.dataset.v===o&&o!==onglet)};
function secondes(){if(V&&V.voeu&&!V.bet)$('eSec').textContent=Math.max(0,Math.round(V.voeu.r-(now()-vu)))+' s'}
function va(o){onglet=o;for(const b of $('onglets').children)b.setAttribute('aria-selected',b.dataset.v===o);for(const s of document.querySelectorAll('.volet'))s.classList.toggle('on',s.id===o);if(V)peint()}
$('onglets').onclick=e=>{const b=e.target.closest('button');if(b)va(b.dataset.v)};

/* ---------- nourrir ---------- */
const ERR={muet:'L’écran n’a pas répondu. Réessaie.',vite:'Doucement ! Laisse-la avaler.',file:'Tout le monde la nourrit en même temps ! Attends un peu.',betise:'Pas maintenant : il faut d’abord réparer sa bêtise !',quoi:'Elle ne connaît pas ça.'};
for(const k in METS){const b=document.createElement('button'),s=document.createElement('span');b.type='button';b.dataset.k=k;s.textContent=METS[k][1];b.append(s,METS[k][0],document.createElement('em'));$('mets').append(b);
  b.onclick=async()=>{if(b.disabled)return;b.disabled=true;b.classList.add('part');vib(30);const r=await demande({t:'m',met:k});setTimeout(()=>{b.classList.remove('part');b.disabled=false},900);
    if(r.err)return dit(ERR[r.err]||ERR.muet);
    setTimeout(()=>{dit({adore:'Elle ADORE ça ! Note-le bien.',beurk:'Beurk ! Elle déteste ça.',piment:'Au feu ! Ça pique !',plein:'Elle n’a plus faim : elle te le rend.',bon:'Miam, elle se régale.'}[r.gout]||'Miam !');if(r.gout==='adore')vib([60,40,60])},r.rang>1?400:2400);
    if(r.rang>1)dit('Lancé ! Elle finit d’abord sa bouchée.',2.2)}}

/* ---------- câliner : glisser le doigt = caresse, tapoter = chatouilles ---------- */
{const z=$('caresse');let bas=false,der=0,chemin=0,x0=0,y0=0,t0=0,tapes=0,total=0;
  const signe=(e,s)=>{const r=z.getBoundingClientRect(),b=document.createElement('b');b.textContent=s;b.style.left=(e.clientX-r.left)+'px';b.style.top=(e.clientY-r.top)+'px';z.append(b);setTimeout(()=>b.remove(),1000)};
  z.addEventListener('pointerdown',e=>{bas=true;chemin=total=0;x0=e.clientX;y0=e.clientY;t0=now();z.classList.add('touche');try{z.setPointerCapture(e.pointerId)}catch(x){}});
  z.addEventListener('pointermove',e=>{if(!bas)return;const d=Math.hypot(e.clientX-x0,e.clientY-y0);chemin+=d;total+=d;x0=e.clientX;y0=e.clientY;
    if(chemin>36&&now()-der>.33){der=now();chemin=0;const r=z.getBoundingClientRect();publie({t:'c',x:+(((e.clientX-r.left)/r.width)*2-1).toFixed(2)});signe(e,'💗');vib(12)}});
  const fin=e=>{if(bas&&now()-t0<.25&&total<24){tapes++;signe(e,'✨');vib(8)}bas=false;z.classList.remove('touche')};z.addEventListener('pointerup',fin);z.addEventListener('pointercancel',()=>{bas=false;z.classList.remove('touche')});
  setInterval(()=>{if(tapes){publie({t:'g',q:Math.min(6,tapes)});tapes=0}},400)}

/* ---------- danser : secouer le téléphone, ou taper sur le bouton ---------- */
{let derPas=0,capteur=false,demandee=false,gx=0,gy=0,gz=0;
  const pas=()=>{if(now()-derPas<.24)return;derPas=now();publie({t:'d'});$('boum').classList.add('bat');setTimeout(()=>$('boum').classList.remove('bat'),110);vib(15)};
  function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;gx+=(a.x-gx)*.1;gy+=(a.y-gy)*.1;gz+=(a.z-gz)*.1;
    if(onglet==='danser'&&dedans&&document.visibilityState==='visible'&&Math.hypot(a.x-gx,a.y-gy,a.z-gz)>7)pas()}
  function ecoute(){addEventListener('devicemotion',mouvement)}
  $('boum').onclick=async()=>{pas();if(!demandee){demandee=true;try{if(window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission){if(await DeviceMotionEvent.requestPermission()==='granted')ecoute()}}catch(e){}}};
  if(!(window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission))ecoute()}

window.__manette={get V(){return V},moi,va};
/* déjà présenté dans une autre appli de la soirée : on entre directement. À laisser tout en bas : entre() se sert de tout ce qui précède. */
if(code&&APPLIS.entre&&moi.n)entre();
}
