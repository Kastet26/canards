/* L'écran de la bestiole : relie la vie (moteur.js), le dessin (creature.js), les sons et les téléphones.

   Plusieurs écrans, un seul « maître » : celui qui tient la vie de la bestiole et répond aux téléphones. Les autres recopient
   (un écran ouvert par le QR code « autre écran », ou une seconde fenêtre sur le même appareil) : ils reçoivent l'état (…/e, toutes
   les secondes) et les événements (…/v), et montrent la même chose.
   Sujets (jeuxausol-bestiole-v1/<code>) : /j/<id> un téléphone se signale ou agit, /r/<id> la réponse, /e l'état, /v les événements. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),
  PARAM=new URLSearchParams(location.search),CODE=/^[A-Z]{4}$/,LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
const nettoie=(n,l)=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,l);
const CADRE=window!==parent;

/* ---------- comment cette page a été ouverte : #suit=ABCD = elle recopie l'écran qui porte ce code ---------- */
let suit='';{const h=new URLSearchParams(location.hash.slice(1)),s=(h.get('suit')||'').toUpperCase();if(CODE.test(s)){suit=s;try{sessionStorage.setItem('be_suit',s)}catch(e){}}else try{suit=sessionStorage.getItem('be_suit')||''}catch(e){}
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
let code=suit||ls('be_code');if(!CODE.test(code||'')){code=gen();ls('be_code',code)}
const MOI='mur'+Math.random().toString(36).slice(2,9).padEnd(7,'0');
let role=suit?'copie':'cherche',relaisOk=-1,V=null,vuE=0;
if(suit)APPLIS.copie=true;

/* ---------- la scène ---------- */
let grib=null,bet='';
BETE.init($('bete'),{pelage:VIE.R.pelage});SON.actif=!!+VIE.R.son;
function taille(){const W=innerWidth,H=innerHeight,debout=H>W*1.05,u=debout?Math.min(W/78,H/130):Math.min(W/160,H/96);document.documentElement.style.setProperty('--u',u+'px');
  $('scene').classList.toggle('debout',debout);BETE.cadre(debout?{dx:0,dy:.03,zoom:.95}:{dx:-.03,dy:-.012,zoom:.92});const v=$('vitre');v.width=W;v.height=H;if(grib)dessineGrib(1)}
addEventListener('resize',taille);taille();

/* ---------- relais ---------- */
const clients=[];
const publie=(g,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+g,s,{qos:0})};
function relie(){const S=[SUJET+code+'/j/+',SUJET+code+'/e',SUJET+code+'/v'];
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,S,recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk){relaisOk=i;lien()}})));
  /* personne d'autre ne tient cette bestiole : c'est nous */
  setTimeout(()=>{if(role==='cherche'){role='chef';VIE.surEvenement(evenement);etat(true)}},suit?1e9:2600);lien()}
function recoit(t,m){if(!m||typeof m!=='object')return;const g=t.slice((SUJET+code).length);
  if(g==='/e'){if(m.moi===MOI)return;
    if(role==='chef'){if(m.moi<MOI)return;role='copie';APPLIS.copie=true}        /* deux maîtres : le plus ancien nom cède */
    if(role==='cherche'){role='copie';APPLIS.copie=true}
    V=m;vuE=Date.now();peint();return}
  if(g==='/v'){if(role==='copie'&&m.moi!==MOI)montre(m.e,m.a||{});return}
  if(role!=='chef'||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;
  const p=VIE.invite(m.id,m.ecran?'':nettoie(m.n,12)||'Invité',clamp(m.c|0,0,COULEURS.length-1));if(!p)return;
  if(m.t==='c')VIE.calin(p,+m.x);else if(m.t==='d')VIE.danse(p);else if(m.t==='g')VIE.guili(p,m.q);
  else if(m.t==='m'&&typeof m.k==='string'&&m.k.length<20){p.fait=p.fait||new Map();if(!p.fait.has(m.k)){p.fait.set(m.k,VIE.repas(p,String(m.met)));if(p.fait.size>30)p.fait.delete(p.fait.keys().next().value)}publie('/r/'+p.id,{k:m.k,...p.fait.get(m.k)});etat(true)}}
/* un écran qui recopie et n'entend plus rien, sur le même appareil que le maître : il reprend la bestiole là où elle en était */
setInterval(()=>{if(role==='copie'&&!suit&&Date.now()-vuE>9000){location.reload()}},3000);

/* ---------- le maître : ce qui arrive à la bestiole ---------- */
let derE=0;
function etat(vite){if(role!=='chef')return;const t=Date.now();if(!vite&&t-derE<1000)return;derE=t;V=VIE.vue();publie('/e',{...V,moi:MOI,jl:VIE.E.jl.slice(-3)});peint()}
setInterval(()=>etat(false),250);
function evenement(e,a){montre(e,a);if(['mange','calin','danse','guili','voeu','exauce','rate','betise','finbetise','reveil','arrive','journal','neuve','geste'].includes(e))publie('/v',{moi:MOI,e,a});etat(e!=='calin'&&e!=='danse'&&e!=='guili')}

/* ---------- ce qu'on voit et entend (maître comme copies) ---------- */
let derRon=0,derRire=0,derCoucou=0,derRegarde=0;
const regardeMoi=(s,fort)=>{if(!CADRE)return;const t=Date.now();if(!fort&&t-derRegarde<8*60e3)return;derRegarde=t;try{parent.postMessage({geogame:'regarde',s},location.origin)}catch(e){}};
function montre(e,a){const t=Date.now();
  if(e==='mange'){BETE.joue('mange',a);SON.joue('hop');setTimeout(()=>SON.joue(a.gout==='plein'?'plein':'miam'),950);
    if(a.gout!=='plein'&&a.gout!=='bon')setTimeout(()=>SON.joue(a.gout==='adore'?'adore':a.gout==='beurk'?'beurk':'feu'),2500)}
  else if(e==='calin'){BETE.joue('calin',{x:a.x,col:COULEURS[a.c]&&COULEURS[a.c][1]});if(t-derRon>1250){derRon=t;SON.joue('ronron')}}
  else if(e==='danse'){BETE.dansePulse(a.n);if(a.bpm)BETE.bpm(a.bpm)}
  else if(e==='guili'){if(t-derRire>900){derRire=t;BETE.joue('chatouille');SON.joue('rire')}}
  else if(e==='voeu'){BETE.joue('saute');SON.joue('coucou');saute()}
  else if(e==='exauce'){BETE.joue('bravo',{n:a.cadeau?140:60});SON.joue('bravo');if(a.cadeau)setTimeout(()=>cadeau(a.cadeau),1200)}
  else if(e==='rate'){BETE.joue('soupir');SON.joue('soupir')}
  else if(e==='betise'){betise(a.k);regardeMoi(25,true)}
  else if(e==='finbetise'){finBetise(a)}
  else if(e==='reveil'||e==='arrive'){if(t-derCoucou>6000){derCoucou=t;BETE.joue('coucou');SON.joue('coucou')}}
  else if(e==='journal'){fil(a)}
  else if(e==='geste'){BETE.joue(a.g);if(a.s)SON.joue(a.s)}
  else if(e==='neuve'){BETE.porte([]);$('fil').replaceChildren();finBetise({})}
  else if(e==='regl'){if(a.k==='pelage')BETE.pelage(a.v);if(a.k==='son')SON.actif=!!+a.v}}

/* le fil : qui vient de faire quoi */
function fil(l){const p=document.createElement('p'),i=document.createElement('i');if(l.c>=0&&COULEURS[l.c])i.style.setProperty('--c',COULEURS[l.c][1]);else i.style.setProperty('--c','#ffd23a');p.append(i,l.txt);$('fil').append(p);
  while($('fil').children.length>3)$('fil').firstChild.remove();setTimeout(()=>{p.classList.add('part');setTimeout(()=>p.remove(),900)},Math.max(7000,l.txt.split(' ').length*650))}
function cadeau(c){$('fTitre').textContent=(V?V.nom:'')+' gagne '+c[1]+' !';$('fete').hidden=false;SON.joue('cadeau');BETE.confettis(80);regardeMoi(20,true);setTimeout(()=>$('fete').hidden=true,9000)}
const saute=()=>{$('bulle').classList.add('saute');setTimeout(()=>$('bulle').classList.remove('saute'),500)};

/* ---------- les bêtises ---------- */
function betise(k){bet=k;SON.joue('malice');
  if(k==='gribouille'){BETE.joue('gribouille');grib={t0:performance.now(),traits:gribouillis(),efface:0};requestAnimationFrame(animeGrib)}
  else if(k==='noir'){BETE.joue('chatouille')}
  else if(k==='envers'){BETE.joue('chatouille');$('monde').classList.add('envers')}}
function finBetise(a){if(bet==='envers')$('monde').classList.remove('envers');if(grib){grib.efface=1;dessineGrib(1);grib=null}BETE.nuit(0);$('scene').classList.remove('sombre');
  if(bet&&a&&a.gagne){BETE.joue('bravo',{n:40});SON.joue('bravo')}bet=''}
/* des gribouillis au feutre sur la vitre : moustaches, spirales, bonshommes, « COUCOU » */
function gribouillis(){const L=[],C=['#ff4d6d','#ffd23a','#59d6ff','#7dff6a','#ffffff','#ff9a3a'],r=(a,b)=>a+Math.random()*(b-a);
  const trait=(pts,c,l)=>L.push({pts,c:c||C[L.length%C.length],l:l||r(.006,.012)});
  for(let n=0;n<7;n++){const cx=r(.08,.92),cy=r(.2,.9),k=Math.random();const pts=[];
    if(k<.3){const R=r(.04,.09);for(let i=0;i<70;i++){const a=i*.33;pts.push([cx+Math.cos(a)*R*i/70,cy+Math.sin(a)*R*i/70*1.4])}}
    else if(k<.55){for(let i=0;i<26;i++)pts.push([cx+(i-13)*.008+r(-.004,.004),cy+(i%2?-1:1)*r(.02,.05)])}
    else if(k<.8){const R=r(.03,.05);for(let i=0;i<=24;i++){const a=i/24*6.283;pts.push([cx+Math.cos(a)*R,cy-R*1.5+Math.sin(a)*R*1.5])}pts.push([cx,cy],[cx,cy+R*3],[cx-R,cy+R*5],[cx,cy+R*3],[cx+R,cy+R*5],[cx,cy+R*3],[cx,cy+R],[cx-R*1.4,cy+R*2],[cx,cy+R],[cx+R*1.4,cy+R*2])}
    else{for(let i=0;i<=30;i++){const a=i/30*6.283*2;pts.push([cx+16*Math.pow(Math.sin(a),3)*.004,cy-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.006])}}
    trait(pts)}
  L.push({mot:pick(['COUCOU !','J’AI FAIM','HI HI HI','C’EST MOI','BOUH !']),x:r(.2,.55),y:r(.42,.62),a:r(-.2,.2),c:C[L.length%C.length]});return L}
const pick=L=>L[Math.random()*L.length|0];
function dessineGrib(u){const v=$('vitre'),x=v.getContext('2d'),W=v.width,H=v.height;x.clearRect(0,0,W,H);if(!grib||grib.efface>=1)return;x.globalAlpha=1-grib.efface;x.lineCap=x.lineJoin='round';const N=grib.traits.length;
  grib.traits.forEach((t,i)=>{const f=clamp(u*N-i,0,1);if(f<=0)return;x.strokeStyle=x.fillStyle=t.c;x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=6;
    if(t.mot){x.save();x.translate(t.x*W,t.y*H);x.rotate(t.a);x.font='800 '+Math.round(Math.min(W,H)*.13)+'px Bricolage,system-ui,sans-serif';x.fillText(t.mot.slice(0,Math.ceil(t.mot.length*f)),0,0);x.restore();return}
    x.lineWidth=t.l*Math.min(W,H);x.beginPath();const n=Math.max(2,Math.ceil(t.pts.length*f));for(let k=0;k<n;k++){const p=t.pts[k];k?x.lineTo(p[0]*W,p[1]*H):x.moveTo(p[0]*W,p[1]*H)}x.stroke()});x.globalAlpha=1}
function animeGrib(now){if(!grib)return;const u=clamp((now-grib.t0-700)/5000,0,1);dessineGrib(u);if(u<1)requestAnimationFrame(animeGrib)}

/* ---------- l'affichage : la bulle, les jauges, la carte ---------- */
const ICONE={calinde:'🤗',calins:'🤗',danse:'💃',guilis:'😆',neuf:'🎁',gribouille:'🖍️',noir:'💡',envers:'🙃'},AMB={joie:'doux',content:'doux',faim:'doux',ennui:'boude',seule:'rose',boude:'boude',pleure:'triste',dort:'triste',malice:'doux'};
let derH='',derVoeu=0,idle=Date.now()+8000;
function peint(){if(!V)return;const v=V,b=$('bulle');
  /* la créature */
  if(v.h!==derH){if(role==='chef'&&(v.h==='boude'||v.h==='pleure'))regardeMoi(15);if(v.h==='pleure')SON.joue('pleur');derH=v.h;BETE.humeur(v.h)}
  BETE.pelage(v.pel);BETE.porte(v.acc);
  const d=BETE.etat().danse>.1;BETE.ambiance(v.bet&&v.bet.k==='noir'?'noir':d?'fete':AMB[v.h]||'doux');
  if(v.bet){if(v.bet.k!==bet&&role==='copie')betise(v.bet.k);if(v.bet.k==='noir'){BETE.nuit(1-v.bet.p*.85);$('scene').classList.add('sombre')}if(grib&&v.bet.k==='gribouille'){grib.efface=v.bet.p*.9;if(performance.now()-grib.t0>5800)dessineGrib(1)}}
  else if(bet&&role==='copie')finBetise({});
  /* la bulle */
  b.classList.toggle('envie',!!v.voeu&&!v.bet);b.classList.toggle('alerte',!!v.bet);
  const x=v.bet||v.voeu;$('bIcone').hidden=!x;$('bAide').hidden=!x;$('bTemps').hidden=!v.voeu||!!v.bet;$('bBarre').hidden=!(v.bet||(v.voeu&&v.voeu.k!=='met'&&v.voeu.k!=='neuf'));
  if(v.bet){$('bSur').textContent='Bêtise !';$('bTitre').textContent=v.nom+' '+v.bet.titre;$('bAide').textContent=v.bet.quoi;$('bIcone').textContent=ICONE[v.bet.k];$('bBarre').firstChild.style.width=v.bet.p*100+'%'}
  else if(v.voeu){const w=v.voeu;$('bSur').textContent='Une envie !';$('bTitre').textContent=v.nom+' '+w.txt;$('bAide').textContent=w.aide;$('bIcone').textContent=w.met?VIE.METS[w.met][1]:ICONE[w.k]||'✨';
    $('bArc').style.strokeDashoffset=119.4*(1-w.r/w.d);$('bSec').textContent=w.r;$('bBarre').firstChild.style.width=clamp(w.p,0,1)*100+'%'}
  else $('bTitre').textContent=v.nom+' '+v.dit;
  /* jauges */
  [['jV',0],['jF',1],['jC',2]].forEach(([id,i])=>{const e=$(id);e.querySelector('b').style.width=Math.max(3,v.j[i])+'%';e.classList.toggle('bas',v.j[i]<=38)});
  const c=$('cadeau');c.replaceChildren();const g=document.createElement('b');g.textContent=v.xp+(v.xp>1?' vœux exaucés':' vœu exaucé');c.append(g);
  if(v.suiv)c.append(' · encore '+v.suiv[1]+' pour gagner '+v.suiv[0]);else c.append(' · '+v.nom+' a tout gagné !');
  if(v.ch){c.append(document.createElement('br'),'Son chouchou : ');const k=document.createElement('b');k.textContent=v.ch[0];c.append(k)}
  $('cTitre').replaceChildren('Occupe-toi',document.createElement('br'),'de '+v.nom+' !');$('cAide').textContent=v.pr>1?v.pr+' invités s’en occupent':v.pr===1?'1 invité s’en occupe':PARAM.has('mur')?'Du bout du doigt : caresse, chatouille…':APPLIS.sansQR?'Avec ton téléphone':'Scanne avec ton téléphone';
  document.title=v.nom+' · la bestiole de la fête'}
/* de petits gestes spontanés, selon l'humeur (le maître les décide, les copies les reçoivent) */
setInterval(()=>{if(role!=='chef'||!V||Date.now()<idle||V.bet)return;idle=Date.now()+9000+Math.random()*14000;
  const G={faim:[['gargouille','gargouille']],ennui:[['baille','baille'],['soupir','soupir']],seule:[['soupir','soupir'],['coucou','']],boude:[['coupdoeil',''],['non','']],joie:[['saute','hop'],['coucou','coucou']],content:[['renifle',''],['eternue',''],['coucou','']],pleure:[['renifle','pleur']],dort:[]}[V.h]||[];
  if(!G.length)return;const g=pick(G);evenement('geste',{g:g[0],s:g[1]})},1000);

/* le juke-box ouvert sur le même appareil (même site) garde sa liste dans jb_etat : on y lit seulement quelle chanson passe */
{let der=null;const lis=()=>{try{const s=JSON.parse(ls('jb_etat')||'null');if(!s||!Array.isArray(s.items)||Date.now()-s.vu>60e3)return null;const c=s.items.find(i=>i&&i.e===1);return c?String(c.k):null}catch(e){return null}};
  setInterval(()=>{const k=lis();if(role==='chef'&&k&&der&&k!==der&&VIE.chanson()){evenement('geste',{g:'saute',s:'hop'});BETE.dansePulse(2)}if(k)der=k},3000)}

/* ---------- le QR code ---------- */
function qr(cv,u){const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;cv.width=cv.height=n*k;const x=cv.getContext('2d');x.clearRect(0,0,n*k,n*k);x.fillStyle='#17100f';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k)}
function lien(){const base=new URL('.',location.href).href,r=PARAM.get('relais');const u=base+'m.html'+paramsManette(r)+APPLIS.ancre(code,relaisOk);qr($('qr'),u);$('carte').dataset.lien=u;
  qr($('qr2'),base+(r?'?relais='+encodeURIComponent(r):'')+'#suit='+code+'&'+APPLIS.lien());$('leCode').textContent=code}

/* ---------- on la touche directement sur la tablette : caresse en glissant, chatouille en tapotant ---------- */
{const c=$('bete');let bas=false,der=0,chemin=0,x0=0,y0=0,t0=0;const moi=()=>VIE.invite(MOI,'',0);
  /* en copie (un autre écran tient la bestiole), le geste part à celui qui la tient, comme celui d'un téléphone */
  const geste=(t,o)=>{if(role==='chef')return t==='c'?VIE.calin(moi(),o.x):VIE.guili(moi(),o.q);if(role==='copie')publie('/j/'+MOI,{id:MOI,ecran:1,t,...o})};
  c.addEventListener('pointerdown',e=>{bas=true;chemin=0;x0=e.clientX;y0=e.clientY;t0=Date.now()});
  c.addEventListener('pointermove',e=>{if(!bas)return;chemin+=Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0);x0=e.clientX;y0=e.clientY;const t=Date.now();if(chemin>40&&t-der>330){der=t;chemin=0;geste('c',{x:(e.clientX/innerWidth-.45)*4})}});
  const fin=()=>{if(bas&&Date.now()-t0<260&&chemin<30)geste('g',{q:2});bas=false};c.addEventListener('pointerup',fin);c.addEventListener('pointercancel',()=>bas=false)}

/* ---------- commandes, réglages ---------- */
let tCalme=0;const reveille=()=>{document.body.classList.remove('calme');clearTimeout(tCalme);tCalme=setTimeout(()=>{if(!$('fiche').open)document.body.classList.add('calme')},5000)};
for(const e of['pointermove','pointerdown','keydown'])addEventListener(e,reveille,{passive:true});reveille();
const HP='<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zM16.500 12A4.500 4.500 0 0 0 14 8v8a4.500 4.500 0 0 0 2.500-4zM14 3.200v2.100a7 7 0 0 1 0 13.400v2.100a9 9 0 0 0 0-17.600z"/></svg>',MUET='<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zM22 9.400 20.600 8 18 10.600 15.400 8 14 9.400l2.600 2.600L14 14.600l1.400 1.400 2.600-2.600 2.600 2.600 1.400-1.400-2.600-2.600z"/></svg>';
const boutonSon=()=>{$('bSon').innerHTML=SON.actif?HP:MUET;$('bSon').setAttribute('aria-label',SON.actif?'Couper le son':'Remettre le son')};boutonSon();
$('bSon').onclick=()=>{VIE.regle('son',SON.actif?0:1);SON.actif=!!+VIE.R.son;boutonSon();pastilles();if(SON.actif)SON.joue('coucou')};
$('bPlein').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};
if(CADRE||!document.documentElement.requestFullscreen)$('bPlein').hidden=true;
function pastilles(){for(const g of document.querySelectorAll('.pastilles[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(VIE.R[g.dataset.k])===b.dataset.v)}
for(const k in BETE.PELAGES){const b=document.createElement('button'),i=document.createElement('i');b.type='button';b.dataset.v=k;i.style.background=BETE.PELAGES[k].a;b.append(i,BETE.PELAGES[k].nom);$('pelages').append(b)}
document.addEventListener('click',e=>{const b=e.target.closest('.pastilles[data-k] button');if(b){const k=b.parentNode.dataset.k;VIE.regle(k,k==='son'?+b.dataset.v:b.dataset.v);montre('regl',{k,v:VIE.R[k]});boutonSon();pastilles();etat(true)}
  if(e.target.closest('[data-ferme]'))e.target.closest('dialog').close()});
$('bReglages').onclick=()=>{$('iNom').value=VIE.R.nom;pastilles();const s=VIE.E.stats,chef=role==='chef';$('chef').hidden=!chef;$('copieT').hidden=chef;$('copieT').textContent='Cet écran recopie la bestiole d’un autre écran. Les réglages se font là-bas.';
  $('bilan').textContent='Ce soir : '+s.voeux+' vœux exaucés, '+s.repas+' bouchées, '+s.calins+' caresses, '+s.betises+' bêtises.';installation();$('fiche').showModal()};
$('fNom').onsubmit=e=>{e.preventDefault();$('iNom').blur()};$('iNom').onchange=()=>{const n=nettoie($('iNom').value,12);if(n){VIE.regle('nom',n);etat(true)}};
$('bEnvie').onclick=()=>{if(!VIE.E.voeu&&!VIE.E.betise)VIE.nouvelleEnvie();$('fiche').close()};
$('bBetise').onclick=()=>{if(!VIE.E.betise)VIE.betise();$('fiche').close()};
let tNeuve=0;$('bNeuve').onclick=()=>{if(Date.now()-tNeuve<4000){VIE.neuve();$('bNeuve').textContent='Recommencer la soirée';$('fiche').close()}else{tNeuve=Date.now();$('bNeuve').textContent='Appuie encore pour tout remettre à zéro'}};
let invite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;installation()});addEventListener('appinstalled',()=>{invite=null;installation()});
function installation(){const seule=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches&&!document.fullscreenElement;$('installe').hidden=CADRE;$('insB').hidden=!invite;
  $('insT').textContent=seule?'La bestiole est installée sur cet appareil.':invite?'Elle aura sa propre icône, et s’ouvrira en plein écran.':'Dans le menu du navigateur : « Installer l’application » ou « Ajouter à l’écran d’accueil ».'}
$('insB').onclick=async()=>{if(!invite)return;invite.prompt();await invite.userChoice.catch(()=>{});invite=null;installation()};
/* → : une envie tout de suite (la touche commune à tous les jeux Geogame) */
if(window.GEOGAME)GEOGAME.commandes({suite:()=>{if(role==='chef'&&!VIE.E.voeu&&!VIE.E.betise)VIE.nouvelleEnvie()},nom:()=>'Une envie',actif:()=>role==='chef'});

/* ---------- dans la page qui réunit les applis (ensemble/) : on ne dessine que si on est devant ---------- */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||typeof e.data.geogame!=='string')return;if(e.data.geogame==='montre'){BETE.montre(true);SON.cache(false)}else if(e.data.geogame==='cache'){BETE.montre(false);SON.cache(true)}});
document.addEventListener('visibilitychange',()=>{const v=document.visibilityState==='visible';BETE.montre(v);if(!v)SON.cache(true);else SON.cache(false)});

window.__ecran={get role(){return role},get code(){return code},get V(){return V},MOI};
relie();
}
