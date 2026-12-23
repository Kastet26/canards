/* Le téléphone de « La bombe à désamorcer » : il montre un morceau du mode d'emploi et, parfois, une commande de la bombe.
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie les gestes, chacun avec son heure exacte (horloges accordées),
   et les répète jusqu'à ce que l'écran confirme. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Étincelle','Pétard','Fusible','Boulon','Tournevis','Pince','Bobine','Ampoule','Sécateur','Détonant','Zinzin','Ressort'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché sur la bombe pour rejoindre l’équipe.';$('go').disabled=true;$('go').style.opacity=.4}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
/* sans la souris de l'écran tactile : pas de menu, pas de sélection */
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- mouvements (surchauffe et capteur de vibrations) ---------- */
let capteur=false,gx=0,gy=0,gz=0,g0=false,sm=0,derT=0,amp=0,pic=0;
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derT?t-derT:.016,.001,.1);derT=t;if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}
  const k=1-Math.exp(-dt/.4);gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.09));pic=Math.max(pic,clamp(sm/12,0,1))}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- relais ---------- */
let client=null,ok=false,der=0,dh=null,ech=[],vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],derPic=0;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  /* relais branché mais l'écran ne répond pas dessus : on essaie le suivant */
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),capte=type==='secoue'||type==='fige';if(!force&&t-der<(capte?.16:file.length?.45:1))return;der=t;
  if(!capteur)amp=type==='secoue'?amp*.8:0;else{amp=pic;pic=clamp(sm/12,0,1)}
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,h:+t.toFixed(3),a:+amp.toFixed(2),cap:capteur?1:0,x:file}),{qos:0})}
/* un geste : numéro, épreuve, contenu, heure de l'écran */
function geste(...a){if(!S||!S.m)return;file.push([++na,S.m,a,dh===null?0:+(reel()+dh).toFixed(3)]);if(file.length>12)file.shift();vib(18);envoie(true)}
const etat=t=>{$('etat').textContent=t};

/* ---------- ce que dit l'écran ---------- */
let S=null,cle='',type='',err=-1,tMsg=0;
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');
  if(m.h){const d=t-m.h;if(d>=0&&d<3){ech.push([d,m.e+d/2-t]);if(ech.length>12)ech.shift();dh=ech.reduce((a,b)=>b[0]<a[0]?b:a)[1]}}
  if(m.ack)file=file.filter(f=>f[0]>m.ack);
  if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  S=m;if(err>=0&&m.er>err){message(m.em||'Erreur !');vib([200,80,200])}err=m.er|0;
  if(m.ph!=='jeu'||!m.d){type='';if(cle){cle='';lache()}montre('attente');$('a_titre').textContent=m.ti||'';$('a_texte').textContent=m.tx||'';return}
  montre('jeu');const k=m.m+'/'+m.v;if(k!==cle){const neuf=!cle||cle.split('/')[0]!==String(m.m);cle=k;affiche(m);if(neuf)vib([50,40,50])}}
function message(t,bien){const e=$('msg');e.textContent=t;e.className='on'+(bien?' bien':'');clearTimeout(tMsg);tMsg=setTimeout(()=>e.className='',1700)}

/* les noms de couleur du mode d'emploi portent leur pastille */
const esc=s=>String(s).replace(/[&<>"]/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[q])),
  texte=s=>esc(s).replace(/(rouge|bleu|jaune|vert|blanc|noir)(s?)(?![a-zé])/g,(q,c,s)=>'<span class="mot" style="--t:'+TEINTES[c]+'">'+c+s+'</span>');
function plan(p){const N=p.N,u=40,W=N*u,o=16;let s='<svg class="plan" viewBox="0 0 '+(W+2*o)+' '+(W+2*o)+'"><g transform="translate('+o+' '+o+')">';
  for(const[c,x,y,w,h]of[['jaune',0,-o,W,o-4],['rouge',W+4,0,o-4,W],['bleu',0,W+4,W,o-4],['vert',-o,0,o-4,W]])s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+TEINTES[c]+'" stroke="#241f18" stroke-width="1"/>';
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(x<p.a||x>=p.z)s+='<rect x="'+x*u+'" y="'+y*u+'" width="'+u+'" height="'+u+'" fill="#8b7f68"/>';
  let d='M0 0H'+W+'V'+W+'H0Z';for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(x>=p.a&&x<p.z){if(x<N-1&&p.dr[y*N+x]==='1')d+='M'+(x+1)*u+' '+y*u+'v'+u;if(y<N-1&&p.ba[y*N+x]==='1')d+='M'+x*u+' '+(y+1)*u+'h'+u;s+='<circle cx="'+(x+.5)*u+'" cy="'+(y+.5)*u+'" r="2.4" fill="#8b7f68"/>'}else if(x===p.a-1&&p.dr[y*N+x]==='1')d+='M'+(x+1)*u+' '+y*u+'v'+u}
  if(p.a||p.z<N){const x=p.a?p.a/2*u:(p.z+N)/2*u;s+='<text x="'+x+'" y="'+W/2+'" fill="#fff" font-family="Barlow" font-size="17" text-anchor="middle" transform="rotate(-90 '+x+' '+W/2+')">Demande à un autre</text>'}
  return s+'<path d="'+d+'" fill="none" stroke="#241f18" stroke-width="6" stroke-linecap="round"/></g></svg>'}
let appuis=[];function lache(){for(const f of appuis)f();appuis=[]}
/* bouton tenu : un seul relâchement, même si le doigt glisse hors du bouton ou si le téléphone reçoit un appel */
function tenu(b,bas,haut){let on=false;const up=()=>{if(!on)return;on=false;b.classList.remove('bas');haut()};b.onpointerdown=e=>{e.preventDefault();if(on)return;on=true;try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('bas');bas()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;appuis.push(()=>{on=false})}
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},bt=(x,f,cl)=>{const b=el('button',cl,x);b.type='button';b.onpointerdown=e=>{e.preventDefault();f(b)};b.onclick=e=>{if(!e.detail)f(b)};return b};
function affiche(m){lache();const P=m.d.pages,C=m.d.cmd,pa=$('papier'),cm=$('cmd');$('t_nom').textContent=moi.n+(m.eq?' · panneau '+m.eq:'');$('t_ep').textContent=m.nom;cm.innerHTML='';type=C.length?C[0].t:'';$('jeu').scrollTop=0;
  const cols=P.filter(p=>p.t==='col');
  pa.innerHTML=P.length?'<h2>Mode d’emploi<span>Lis-le à voix haute</span></h2>'+(P.some(p=>p.t==='anneau')?'<div>Lâcher quand le compte à rebours finit par :</div>':'')+P.map(p=>p.t==='regle'?'<div class="regle"><b>'+(p.n|0)+'</b><div>'+texte(p.x)+'<small>règle '+(p.n|0)+' sur '+(p.s|0)+'</small></div></div>':p.t==='p'?'<div>'+texte(p.x)+'</div>':p.t==='anneau'?'<div class="ann" style="--t:'+TEINTES[p.c]+'"><i></i><span>Anneau '+esc(p.c)+'</span><b>'+(p.x|0)+'</b></div>':
    p.t==='tab'?'<div class="tab">'+p.l.map(([g,d])=>'<div>'+svgGlyphe(g|0)+'<span>= '+(d|0)+'</span></div>').join('')+'</div>':p.t==='plan'?'<div>Les murs du labyrinthe. Tourne ton téléphone pour que les couleurs des bords tombent comme sur la bombe.</div>'+plan(p):p.t==='gros'?'<div class="chiffre">'+(p.x|0)+'</div><div>'+esc(p.y)+'</div>':'').join('')+
    (cols.length?'<div>'+(cols.length>1?'Ces colonnes contiennent-elles':'Cette colonne contient-elle')+' les quatre symboles de la bombe ?</div><div class="cols">'+cols.map(p=>'<div class="col">'+p.l.map(g=>svgGlyphe(g|0)).join('')+'</div>').join('')+'</div>':''):'';
  for(const c of C){const T=x=>cm.appendChild(el('h3','',x));
    if(c.t==='pince'){T('Tu as la pince');let k=-1;const g=el('div','fils'),v=bt('Choisis un fil',()=>{if(k<0)return;geste(k);k=-1;maj()},'couper'),maj=()=>{[...g.children].forEach((b,i)=>b.classList.toggle('choisi',i===k));v.disabled=k<0;v.textContent=k<0?'Choisis un fil':'Couper le fil '+(k+1)};for(let i=0;i<c.n;i++)g.appendChild(bt(i+1,()=>{k=i;maj()}));cm.append(g,v);maj()}
    else if(c.t==='bouton'){T('Tu as le gros bouton');const b=el('button','rond','Garder appuyé');tenu(b,()=>{b.textContent='Ne lâche pas !';geste('d')},()=>{b.textContent='Garder appuyé';geste('u')});cm.append(b,el('p','petit','Regarde la couleur de l’anneau sur la bombe, et demande quand lâcher.'))}
    else if(c.t==='touches'){T(c.l.length>1?'Tu as ces touches':'Tu as cette touche');const g=el('div','touches');for(const x of c.l){const b=bt('',()=>geste(x));b.innerHTML=svgGlyphe(x|0);b.setAttribute('aria-label','Symbole');g.appendChild(b)}cm.append(g,el('p','petit','Appuie quand c’est ton tour dans l’ordre.'))}
    else if(c.t==='leviers'){T(c.l.length>1?'Tu as ces leviers':'Tu as ce levier');for(const[i,co,v0]of c.l){let v=v0;const d=el('div','lev'),n=el('b','',v),f=k=>{const w=clamp(v+k,1,9);if(w===v)return;v=w;n.textContent=v;geste(i,v)};d.style.setProperty('--t',TEINTES[co]);const s=el('span');s.innerHTML=texte('Levier '+co);d.append(s,bt('−',()=>f(-1)),n,bt('+',()=>f(1)));cm.appendChild(d)}}
    else if(c.t==='clavier'){T('Tu as le clavier');let s='';const a=el('div');a.id='code';const maj=()=>{a.textContent=s.padEnd(4,'·')},g=el('div','pave');for(const k of['1','2','3','4','5','6','7','8','9','Effacer','0','Valider'])g.appendChild(bt(k,()=>{if(k==='Effacer')s=s.slice(0,-1);else if(k==='Valider'){if(s.length<4){message('Il faut quatre chiffres');return}geste('v',s);s='';maj();return}else if(s.length<4)s+=k;maj();geste('c',s)},k==='Valider'?'val':k==='Effacer'?'eff':''));for(const b of g.children)if(b.textContent.length>1)b.style.fontSize='19px';maj();cm.append(a,g)}
    else if(c.t==='fleches'){T(c.l.length>1?'Tu pousses le point blanc vers ces bords':'Tu pousses le point blanc vers ce bord');const g=el('div','fleches');for(const[i,co]of c.l){const b=bt('Bord '+co,()=>geste(i));b.style.setProperty('--t',TEINTES[co]);b.style.setProperty('--e',co==='jaune'?'#1c1503':'#fff');g.appendChild(b)}cm.append(g,el('p','petit','Demande avant d’avancer : tu ne vois pas les murs.'))}
    else if(c.t==='doigt'){T('Tout le monde pose un doigt');const b=el('button','rond vert','Pose ton doigt');tenu(b,()=>{b.textContent='Ne lâche pas !';geste('d')},()=>{b.textContent='Pose ton doigt';geste('u')});cm.append(b,el('p','petit','Lâchez tous ensemble, au chiffre secret.'))}
    else if(c.t==='secoue'){cm.appendChild(el('div','enorme','Secoue ton téléphone !'));const j=el('div','jauge');j.appendChild(el('i'));cm.appendChild(j);if(!capteur){const b=bt('Tape vite ici !',()=>{amp=Math.min(1,amp+.35);envoie(true)},'rond');cm.appendChild(b)}else cm.appendChild(el('p','petit','Tiens-le fermement et garde de la place autour de toi.'))}
    else if(c.t==='fige'){cm.appendChild(el('div','enorme','Ne bouge plus !'));cm.appendChild(el('p','','La pose : '+c.x+', téléphone en main.'));const j=el('div','jauge');j.appendChild(el('i'));cm.appendChild(j)}}
  if(!C.length)cm.append(el('p','petit',P.length?'Tu n’as pas de commande : guide les autres !':'Rien sur ton téléphone cette fois : regarde la bombe et aide à faire passer les messages.'))}
setInterval(()=>{envoie(false);const j=document.querySelector('.jauge i');if(j)j.style.transform='scaleX('+clamp(capteur?sm/12:amp,0,1)*(type==='fige'?3:1)+')';if(j&&type==='fige')j.style.maxWidth='100%';
  if(ok&&vu&&reel()-vu>6)etat('L’écran ne répond plus… vérifie qu’il est allumé.')},40);
window.__manette={moi,mouvement,geste,get S(){return S},get dh(){return dh},get file(){return file}};
}
