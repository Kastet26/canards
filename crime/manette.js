/* Le téléphone de « La scène de crime » : un outil de la police scientifique, qu'on promène dans la pièce du bout du doigt.
   La vue du téléphone est une fenêtre sur la pièce : on la fait glisser comme une carte, l'outil reste au centre.
   La lampe UV, le détecteur de métaux et la caméra thermique TROUVENT (on s'arrête sur ce qui réagit) ;
   la loupe, la poudre et le kit ADN ANALYSENT (mise au point, pinceau, tube à agiter). Les fichiers des suspects sont dans l'onglet d'à côté.
   Les positions partent en liaison directe vers l'écran quand c'est possible ; les gestes sont numérotés et répétés jusqu'à confirmation. */
{
const C=CRIME,{SUSPECTS,OUTILS,ORDRE,TYPES,TRAITS,REGISTRES,LEURRES,IW,IH,LX,LY,clamp,mix,TAU,PI}=C;
const MUR=AU_MUR;
/* les téléphones un peu anciens ne savent pas dessiner un rectangle arrondi */
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){const R=Array.isArray(r)?r:[r,r,r,r],[a,b,d,e]=R.length>=4?R:[R[0],R[0],R[0],R[0]];this.moveTo(x+a,y);this.lineTo(x+w-b,y);this.quadraticCurveTo(x+w,y,x+w,y+b);this.lineTo(x+w,y+h-d);this.quadraticCurveTo(x+w,y+h,x+w-d,y+h);this.lineTo(x+e,y+h);this.quadraticCurveTo(x,y+h,x,y+h-e);this.lineTo(x,y+a);this.quadraticCurveTo(x,y,x+a,y);this.closePath()};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Columbo','Maigret','Sherlock','Poirot','Marple','Clouseau','Navarro','Adamsberg','Moulin','Lupin','Watson','Derrick'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const ST='"Saira Stencil One","Arial Black",sans-serif',BA='"Barlow Semi Condensed",system-ui,sans-serif';
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,hx],i)=>{const b=document.createElement('button');b.style.background=hx;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer dans la brigade.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0;if(id==='jeu')toiles()}
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- le son, les secousses ---------- */
let ac=null;function ouvreSon(){try{if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(K)ac=new K()}else ac.resume()}catch(e){}}
function bip(f=880,d=.05,v=.07,type='square',quand=0){if(!ac)return;try{const os=ac.createOscillator(),g=ac.createGain(),T=ac.currentTime+quand;os.type=type;os.frequency.value=f;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.004);g.gain.exponentialRampToValueAtTime(.0008,T+d);os.connect(g);g.connect(ac.destination);os.start(T);os.stop(T+d+.03)}catch(e){}}
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let secoue=0,gx=0,gy=0,gz=0,g0=false,derM=0;
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration;if(!a||a.x==null)return;const t=reel(),dt=clamp(derM?t-derM:.016,.001,.1);derM=t;if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}
  const k=1-Math.exp(-dt/.4);gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);secoue+=(d-secoue)*(1-Math.exp(-dt/.12))}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);ouvreSon();await autorise();eveil();montre('attente');$('a_ti').textContent='Connexion…';$('pret').style.display='none';connecte(pref,0)};

/* ---------- liaison avec l'écran : relais, puis liaison directe dès qu'elle est possible ---------- */
let client=null,ok=false,der=0,derRel=0,vu=0,vuE=-1,na=Math.floor(Date.now()/1000)%1e8*100,file=[];
let pc=null,dc=null,direct=false,essais=0,kSig=0;
const etat=t=>{$('etat').textContent=t||''};
function connecte(i,essai){const Lr=listeRelais(),url=Lr[i%Lr.length];ok=false;etat('Connexion au relais '+(i%Lr.length+1)+'…');
  const k=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true);setTimeout(lanceDirect,600)}else if(k===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=k;
  setTimeout(()=>{if(client===k&&(!ok||!vu)&&essai<Lr.length*3)connecte(i+1,essai+1)},8000)}
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(typeof directPossible==='undefined'||!directPossible||!ok||essais>=5||direct)return;essais++;fermeDirect();const k=kSig;
  try{const r=await directAppelle();if(k!==kSig){r.pc.close();return}pc=r.pc;dc=r.dc;
    dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;envoie(true)};
    dc.onclose=()=>{if(k!==kSig)return;direct=false;setTimeout(lanceDirect,2000)};
    dc.onmessage=e=>{let m;try{m=JSON.parse(String(e.data))}catch(_){return}recoit(m)};
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:moi.id+k}),{qos:0});
    setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||m.k!==moi.id+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
let X=0,Y=0,W=0,o='',eX=9,eY=9,eW=-1,eO='';
function envoie(force){const t=reel(),enJeu=page==='jeu',d=direct&&dc&&dc.readyState==='open',change=enJeu&&(Math.abs(X-eX)>.004||Math.abs(Y-eY)>.004||Math.abs(W-eW)>.02||o!==eO);
  if(!force&&t-der<(file.length?.25:change?(d?.033:.11):1))return;der=t;
  const m={id:moi.id,n:moi.n,c:moi.c,h:+t.toFixed(3),x:file};
  if(enJeu){m.px=+X.toFixed(3);m.py=+Y.toFixed(3);m.o=o;m.w=+W.toFixed(2);eX=X;eY=Y;eW=W;eO=o}
  const s=JSON.stringify(m);let parti=false;if(d)try{dc.send(s);parti=true}catch(e){}
  if(client&&ok&&(!parti||t-derRel>(file.length?.3:1))){derRel=t;client.publish(SUJET+code+'/j/'+moi.id,s,{qos:0})}}
function geste(...a){file.push([++na,...a]);if(file.length>12)file.shift();envoie(true)}

/* ---------- ce que dit l'écran ---------- */
let S=null,PS=[],vus=new Set(),sigA='',sigT='',sigO='',fbVu=null,onglet='outil',UVC=null,THERM=null,rot=MUR?0:(+(ls('cr_rot')||0)&3);
const IMG=new Image();let imgOk=false;IMG.onload=()=>{imgOk=true;sigT='';cuit();mini0=null};IMG.src='img/piece.webp';
function recoit(m){if(!m)return;if(typeof m.sdp==='string'){reponse(m);return}if(typeof m.ph!=='string')return;
  if(typeof m.e==='number'){if(m.e<vuE&&vuE-m.e<6)return;vuE=m.e}
  vu=reel();m.t=vu;S=m;file=file.filter(g=>g[0]>(m.ack||0));
  if(m.fb!==undefined){if(fbVu!==null&&m.fb!==fbVu&&m.ft)toast(m.ft,m.fc);fbVu=m.fb}
  applique()}
function toast(t,cl='bien',d=3.2){const e=$('toast');e.textContent=t;e.className='on '+(cl==='bien'?'':cl);clearTimeout(toast.h);toast.h=setTimeout(()=>e.className='',d*1000);if(cl==='bien'){bip(880,.09,.08,'sine');bip(1320,.16,.08,'sine',.09);vib([30,40,60])}else{bip(660,.1,.06,'sine');vib(25)}}
function cuit(){if(!S||!PS.length)return;const A={chemin:S.ch?S.ch[0]:-1,coupable:0,traits:{semelle:[S.ch?S.ch[1]:'chevrons']},pistes:PS};
  if(!UVC||UVC.sig!==sigA){UVC=C.calqueUV(A,96);UVC.sig=sigA}
  const st=sigA+PS.map(q=>q.e>1?1:0).join('');if(imgOk&&st!==sigT){sigT=st;try{THERM=C.thermique(IMG,A,360)}catch(e){THERM=null}}}
function applique(){const m=S;
  if(m.ph==='att'){fermeLabo();$('a_ti').textContent=m.ti||'';$('a_tx').textContent=m.tx||'';const att=m.np!==undefined;$('pret').style.display=att&&!m.pr?'':'none';$('a_np').textContent=att?(m.np>1?m.np+' enquêteurs dans la brigade, '+m.npr+' prêt'+(m.npr>1?'s':'')+'.':'Tu es le premier : les autres peuvent encore scanner le code.'):'';
    $('a_aide').style.display=att?'':'none';$('a_ti').style.color=m.bien===undefined?'':m.bien?'var(--vert)':'var(--rouge)';montre('attente');return}
  if(m.ph==='vote'){fermeLabo();if(page!=='vote'){construitVote();montre('vote')}majVote();return}
  /* l'annonce et l'enquête : les pistes, mes outils, mes fichiers */
  PS=(m.ps||[]).map(a=>({i:a[0],type:a[1],x:a[2],y:a[3],e:a[4],n:a[5],val:a[6]||'',dud:a[7]?1:0,k:a[8]}));vus=new Set(m.vus||[]);
  const sg=(m.ch?m.ch.join():'-')+'|'+PS.map(q=>q.type+q.x+','+q.y).join(';');
  if(sg!==sigA){sigA=sg;X=-1.4+Math.random()*1.6;Y=1.2+Math.random()*.8;glisse=null;tenue={sur:null,t:0};fermeLabo();choisit('outil');nFaits=-1;nFich=-1;sigF='';sigI=''}
  cuit();
  const so=(m.ou||[]).join();if(so!==sigO){if(sigO&&page==='jeu'&&m.ou.length)toast('Nouvelle répartition : tu tiens '+m.ou.map(k=>OUTILS[k].la).join(' et ')+'.','info',4.5);sigO=so;if(!m.ou.includes(o))prend(m.ou[0]||'');fermeLabo()}
  if(!m.ou.includes(o))prend(m.ou[0]||'');
  if(m.ph==='brief'){if(page!=='brief'||sigB!==so+sg)construitBrief();$('compris').style.display=m.pr?'none':'';montre('brief');return}
  if(page!=='jeu'&&!aGlisse)bulle('Fais glisser l’image du doigt : ton outil reste au centre.',14);
  montre('jeu');majOutils();majFichiers();majIndices();majTete();
  if(L&&L.q&&PS[L.q.i]){L.q=PS[L.q.i];if(L.q.e===2&&L.m!=='fini')resultat()}}
const tient=k=>S&&S.ou&&S.ou.includes(k);
const quiTient=k=>{const a=S&&S.qui&&S.qui[k]||'';return tient(k)?(a?'toi, '+a:'toi'):a};
const quiFichier=k=>{const a=S&&S.qf&&S.qf[k]||'',m=S&&S.rg&&S.rg[k];return m?(a?'toi, '+a:'toi'):a};
function prend(k){o=k;$('jeu').dataset.o=k;const ot=OUTILS[k];if(!ot)return;document.documentElement.style.setProperty('--o',ot.coul);$('t_ico').innerHTML=C.svg(k);$('o_ico').innerHTML=C.svg(k);$('o_ico').firstChild.style.cssText='width:25px;height:25px;display:block';tenue={sur:null,t:0};W=0;panSig='';majTete();majOutils(true)}
function majTete(){const ot=OUTILS[o];if(!ot)return;const miens=PS.filter(q=>TYPES[q.type][ot.cherche?'ch':'an']===o),n=miens.filter(q=>ot.cherche?q.e>0:q.e>1).length;$('t_nom').textContent=ot.nom;$('t_role').textContent=(ot.cherche?'Trouve les pistes':'Analyse les indices')+'  ·  '+n+' sur '+miens.length}
let sigOu='';
function majOutils(force){const ou=S&&S.ou||[],att=k=>PS.filter(q=>q.e===1&&TYPES[q.type].an===k).length,sg=ou.join()+'|'+o+'|'+ou.map(att).join();if(!force&&sg===sigOu)return;sigOu=sg;
  $('outils').innerHTML=ou.length>1?ou.map(k=>'<button data-o="'+k+'" class="'+(k===o?'choisi':'')+'" style="--o:'+OUTILS[k].coul+'" aria-label="'+OUTILS[k].nom+'">'+C.svg(k)+(att(k)?'<i>'+att(k)+'</i>':'')+'</button>').join(''):'';toiles()}
$('outils').onclick=e=>{const b=e.target.closest('button');if(b&&tient(b.dataset.o)){prend(b.dataset.o);bip(700,.04,.05,'sine');envoie(true)}};
function choisit(p){onglet=p;$('jeu').dataset.p=p;for(const b of $('onglets').children)b.classList.toggle('choisi',b.dataset.p===p);if(p==='fichier')$('onglets').children[1].classList.remove('neuf');if(p==='indices')$('onglets').children[2].classList.remove('neuf');if(p==='outil')toiles();else W=0}
$('onglets').onclick=e=>{const b=e.target.closest('button');if(b)choisit(b.dataset.p)};
$('pret').onclick=()=>{geste('P');$('pret').style.display='none'};
$('compris').onclick=()=>{geste('K');$('compris').style.display='none'};

/* ---------- l'annonce ---------- */
let sigB='';
function construitBrief(){const m=S;sigB=(m.ou||[]).join()+sigA;
  $('b_outils').innerHTML=m.ou.map(k=>{const ot=OUTILS[k],part=[...new Set(PS.filter(q=>TYPES[q.type][ot.cherche?'ch':'an']===k).map(q=>TYPES[q.type][ot.cherche?'an':'ch']))];
    const avec=part.map(p=>OUTILS[p].la+(quiTient(p)?' ('+esc(quiTient(p))+')':'')).join(', ');
    return'<div class="carte outil" style="--o:'+ot.coul+'">'+C.svg(k)+'<div class="role">'+(ot.cherche?'Tu trouves les pistes':'Tu analyses les indices')+'</div><div class="nom">'+ot.nom+'</div><p>'+ot.but+'</p><div class="avec">'+(ot.cherche?'Ce que tu trouves sera analysé par : ':'Tu analyseras ce que trouve : ')+avec+'.</div></div>'}).join('');
  const R=Object.keys(m.rg||{});$('b_fichiers').innerHTML='<h2>'+(R.length>1?'Tes fichiers':'Ton fichier')+' sur les suspects</h2><p style="margin-top:6px">'+R.map(k=>'<b>'+TRAITS[k].titre+'</b>').join(', ')+'.</p><p class="petit" style="margin-top:4px">Tu es '+(m.seul?'le seul':'parmi les seuls')+' à '+(R.length>1?'les':'le')+' détenir : quand un indice en parle, lis-'+(R.length>1?'les':'le')+' à voix haute. Onglet « Fichiers ».</p>'}

/* ---------- les fichiers des suspects ---------- */
function vignette(cv,trait,val){const x=cv.getContext('2d'),s=cv.width;x.clearRect(0,0,s,s);
  if(trait==='semelle')C.semelle(x,val,s/2,s/2,s*.94,.5,'#bfeaff',1,1);else if(trait==='empreinte')C.empreinte(x,val,s/2,s/2,s*.92,'#e8edf2',5);else if(trait==='bijou')C.bijou(x,val,s/2,s/2,s*.9);
  else{x.font='400 '+s*.62+'px '+ST;x.textAlign='center';x.textBaseline='middle';x.fillStyle=trait==='groupe'?'#ff8a7a':'#ffd98a';x.fillText(trait==='groupe'?val:{argent:'€',jalousie:'♥',chantage:'!'}[val]||'?',s/2,s*.54)}}
/* les faits établis sur un fichier : [numéro de l'indice, valeur] */
const faitsDe=(trait,F)=>F.filter(f=>!f[3]&&TYPES[f[1]].trait===trait).map(f=>[f[0],f[2]]);
function fichierHTML(k,vals,F){const fs=faitsDe(k,F),tr=TRAITS[k];let hh='<div class="carte fichier"><h2>'+C.svg('dossier')+tr.titre+'</h2><div class="sous">'+(fs.length?'':'Aucun indice n’en parle encore.')+'</div>';
  SUSPECTS.forEach((s,i)=>{const v=vals[i],cl=fs.length?(fs.every(f=>f[1]===v)?'oui':'non'):'';hh+='<div class="rang '+cl+'"><img src="img/p_'+s.id+'.webp" alt=""><span class="qui">'+s.nom+'</span><span class="val">'+tr.val[v]+'</span><canvas width="92" height="92" data-t="'+k+'" data-v="'+v+'"></canvas></div>'});
  if(fs.length){const bons=SUSPECTS.filter((s,i)=>fs.every(f=>f[1]===vals[i])).map(s=>s.court);hh+='<div class="verdict">Indice n° '+fs.map(f=>f[0]).join(' et ')+' : '+tr.val[fs[0][1]].toLowerCase()+'. Ça colle pour '+bons.join(', ')+'.</div>'}
  return hh+'</div>'}
let sigF='',nFich=-1;
function majFichiers(){const m=S,R=Object.keys(m.rg||{}),F=PS.filter(q=>q.e>1).map(q=>[q.n,q.type,q.val,q.dud]),sg=R.join()+JSON.stringify(m.rg)+JSON.stringify(F);if(sg===sigF)return;sigF=sg;
  const n=R.reduce((a,k)=>a+faitsDe(k,F).length,0);if(nFich>=0&&n>nFich&&onglet!=='fichier')$('onglets').children[1].classList.add('neuf');nFich=n;
  $('fichiers').innerHTML='<p class="petit" style="max-width:none">'+(m.seul?'Tu enquêtes seul : tu as tous les fichiers.':'Chaque enquêteur a ses fichiers. Lis les tiens à voix haute quand un indice en parle.')+'</p>'+R.map(k=>fichierHTML(k,m.rg[k],F)).join('');
  for(const cv of $('fichiers').querySelectorAll('canvas'))vignette(cv,cv.dataset.t,cv.dataset.v)}

/* ---------- la liste des indices, et le bouton pour accuser ---------- */
function indiceHTML(n,type,val,dud,e,i){if(e>1){const f=C.fait(type,val,dud),tr=TYPES[type].trait,qf=tr==='sexe'?'':quiFichier(tr);return'<div class="carte indice '+(f.dud?'dud':'fait')+'"><span class="num">'+n+'</span><div><div class="t">'+f.t+'</div><div class="v">'+f.v+'</div>'+(f.dud?'<div class="petit">Fausse piste : ça vient de la victime.</div>':qf?'<div class="petit">À comparer : '+TRAITS[tr].titre.toLowerCase()+' ('+esc(qf)+')</div>':'')+'</div></div>'}
  const an=TYPES[type].an,q=quiTient(an);return'<div class="carte indice att"><span class="num">'+n+'</span><div><div class="t">'+TYPES[type].nom+'</div><div class="v">Attend '+OUTILS[an].la+(q?' ('+esc(q)+')':'')+'</div></div>'+(tient(an)&&i>=0?'<button class="pastille" data-i="'+i+'">Y aller</button>':'')+'</div>'}
let sigI='',nFaits=-1;
function majIndices(){const m=S,Lp=PS.filter(q=>q.e>0).sort((a,b)=>a.n-b.n),nf=Lp.filter(q=>q.e>1).length,sg=JSON.stringify(Lp.map(q=>[q.n,q.e,q.val]))+JSON.stringify(m.qui)+(m.ou||[]).join()+'|'+m.acc+'|'+m.na+'|'+m.nb+'|'+m.seul;if(sg===sigI)return;sigI=sg;
  if(nFaits>=0&&nf>nFaits&&onglet!=='indices')$('onglets').children[2].classList.add('neuf');nFaits=nf;
  let hh=Lp.map(q=>indiceHTML(q.n,q.type,q.val,q.dud,q.e,q.i)).join('');for(let i=Lp.length;i<PS.length;i++)hh+='<div class="carte indice vide">Indice à trouver</div>';$('indices').innerHTML=hh;
  const b=$('accuse');b.textContent=m.acc?'Finalement, on cherche encore':'On accuse !';b.className='gros '+(m.acc?'creux':'rouge');
  $('accuse_txt').textContent=m.seul?'Tu enquêtes seul : touche le bouton dès que tu tiens ton coupable.':(m.na||0)+' sur '+m.nb+' le demande'+(m.na>1?'nt':'')+'. Quand '+m.nb+' enquêteur'+(m.nb>1?'s le demandent':' le demande')+', on passe au vote.'}
$('indices').onclick=e=>{const b=e.target.closest('button');if(!b)return;const q=PS[+b.dataset.i];if(!q)return;const an=TYPES[q.type].an;if(tient(an)){prend(an);choisit('outil');glisse=[q.x,q.y];envoie(true)}};
$('accuse').onclick=()=>{if(!S)return;const v=S.acc?0:1;S.acc=v;sigI='';geste('Q',v);majIndices()};

/* ---------- le vote ---------- */
let monVote=-1;
function construitVote(){monVote=-1;$('suspects').innerHTML=SUSPECTS.map((s,i)=>'<button data-i="'+i+'"><img src="img/p_'+s.id+'.webp" alt=""><span>'+s.nom+'</span><small>'+s.role+'</small></button>').join('');
  const F=S.fs||[];$('v_faits').innerHTML='<h2>Ce que disent les indices</h2>'+(F.length?F.map(f=>indiceHTML(f[0],f[1],f[2],f[3],2,-1)).join(''):'<p class="petit">Aucun indice analysé… Il va falloir du flair.</p>');
  const R=Object.keys(S.rg||{});$('v_fichiers').innerHTML=R.length?'<h2>'+(R.length>1?'Tes fichiers':'Ton fichier')+'</h2>'+R.map(k=>fichierHTML(k,S.rg[k],F)).join(''):'';for(const cv of $('v_fichiers').querySelectorAll('canvas'))vignette(cv,cv.dataset.t,cv.dataset.v)}
function majVote(){if(S.v>=0&&monVote<0)monVote=S.v;for(const b of $('suspects').children)b.classList.toggle('choisi',+b.dataset.i===monVote);const r=Math.max(0,Math.ceil(S.r-(reel()-S.t)));
  $('v_r').textContent=(monVote<0?'Touche ton coupable. ':'Tu accuses '+SUSPECTS[monVote].court+'. Tu peux encore changer. ')+'Encore '+r+' s  ·  '+S.nv+' sur '+S.np+(S.nv>1?' ont voté.':' a voté.')}
$('suspects').onclick=e=>{const b=e.target.closest('button');if(!b)return;monVote=+b.dataset.i;geste('V',monVote);bip(520,.08,.07,'sine');vib(20);majVote()};

/* ---------- la vue : une fenêtre sur la pièce ---------- */
const cv=$('v'),c=cv.getContext('2d'),mn=$('mini'),mc=mn.getContext('2d');let dpr=1,mini0=null;
function toiles(){dpr=Math.min(2,window.devicePixelRatio||1);const r=$('vue');if(!r.clientWidth)return;cv.width=Math.round(r.clientWidth*dpr);cv.height=Math.round(r.clientHeight*dpr);
  const mw=rot&1?76:120,mh=rot&1?114:80;mn.style.width=mw+'px';mn.style.height=mh+'px';mn.width=mw*dpr;mn.height=mh*dpr;mini0=null}
addEventListener('resize',()=>{toiles();if(L)toileLabo()});
const ppm=()=>Math.min(cv.width,cv.height)/(2*(OUTILS[o]?OUTILS[o].vue:1.6));
/* de la pièce vers la vue (pixels), en tenant compte du quart de tour choisi */
const ROT=[[1,0],[0,1],[-1,0],[0,-1]];
function E(x,y){const[co,si]=ROT[rot],dx=(x-X)*ppm(),dy=(y-Y)*ppm();return[cv.width/2+dx*co-dy*si,cv.height/2+dx*si+dy*co]}
let aGlisse=false,glisse=null,vit=0,doigt=null,tenue={sur:null,t:0},proche=null,sig=0,pBip=0,derTic=0;
cv.addEventListener('pointerdown',e=>{if(doigt)return;doigt={id:e.pointerId,x:e.clientX,y:e.clientY,t:reel()};try{cv.setPointerCapture(e.pointerId)}catch(_){}glisse=null});
cv.addEventListener('pointermove',e=>{if(!doigt||e.pointerId!==doigt.id)return;const t=reel(),dx=(e.clientX-doigt.x)*dpr/ppm(),dy=(e.clientY-doigt.y)*dpr/ppm(),[co,si]=ROT[rot],rx=dx*co+dy*si,ry=-dx*si+dy*co;
  if(!aGlisse&&Math.hypot(rx,ry)>.02){aGlisse=true;$('bulle').classList.remove('on')}X=clamp(X-rx,-LX-.1,LX+.1);Y=clamp(Y-ry,-LY-.1,LY+.1);const dt=Math.max(.008,t-doigt.t);vit+=(Math.hypot(rx,ry)/dt-vit)*.5;doigt.x=e.clientX;doigt.y=e.clientY;doigt.t=t});
const leve=e=>{if(doigt&&e.pointerId===doigt.id)doigt=null};cv.addEventListener('pointerup',leve);cv.addEventListener('pointercancel',leve);
$('tourne').style.display=MUR?'none':'';if(MUR||ls('cr_tourne'))$('tourne_txt').style.display='none';$('tourne').onclick=()=>{rot=(rot+1)&3;ls('cr_rot',rot);ls('cr_tourne',1);$('tourne_txt').style.display='none';toiles();bip(600,.04,.05,'sine')};
/* la mini-carte : toucher pour y aller */
function versPiece(e){const r=mn.getBoundingClientRect(),u=(e.clientX-r.left)/r.width-.5,v=(e.clientY-r.top)/r.height-.5,[co,si]=ROT[rot],w=rot&1?IH:IW,hh=rot&1?IW:IH,dx=u*w,dy=v*hh;return[clamp(dx*co+dy*si,-LX,LX),clamp(-dx*si+dy*co,-LY,LY)]}
const surMini=e=>{e.preventDefault();glisse=versPiece(e)};mn.addEventListener('pointerdown',e=>{try{mn.setPointerCapture(e.pointerId)}catch(_){}surMini(e)});mn.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')surMini(e)});
/* le signal du détecteur : les gros objets en métal (moins forts une fois reconnus), et ce qui est caché */
function signal(){let v=0;for(const q of PS)if(q.e===0&&TYPES[q.type].ch==='det')v=Math.max(v,clamp(1-Math.hypot(q.x-X,q.y-Y)/.75,0,1));
  LEURRES.forEach((s,i)=>{if(s.o==='det')v=Math.max(v,(vus.has(i)?.35:1)*s.f*clamp(1-Math.hypot(s.p[0]-X,s.p[1]-Y)/s.r,0,1))});return v}
function bulle(t,d=5){const e=$('bulle');e.textContent=t;e.classList.add('on');clearTimeout(bulle.h);bulle.h=setTimeout(()=>e.classList.remove('on'),d*1000)}
const TENIR=1.2;
function joue(T,dt){if(glisse){const k=1-Math.exp(-dt*13);X+=(glisse[0]-X)*k;Y+=(glisse[1]-Y)*k;if(Math.hypot(glisse[0]-X,glisse[1]-Y)<.012){X=glisse[0];Y=glisse[1];glisse=null}}
  vit*=Math.exp(-dt*7);const ot=OUTILS[o];proche=null;if(!ot){W=0;return}
  if(!ot.cherche){W=0;let bd=.45;for(const q of PS)if(q.e===1&&TYPES[q.type].an===o){const d=Math.hypot(q.x-X,q.y-Y);if(d<bd){bd=d;proche=q}}return}
  /* un outil qui cherche : on s'arrête sur ce qui réagit, le temps que l'outil confirme */
  let best=null,bd=9,lb=-1,ld=9;for(const q of PS)if(q.e===0&&TYPES[q.type].ch===o){const d=Math.hypot(q.x-X,q.y-Y);if(d<bd){bd=d;best=q}}
  LEURRES.forEach((s,i)=>{if(s.o!==o||!s.t)return;const d=Math.hypot(s.p[0]-X,s.p[1]-Y);if(d<ld){ld=d;lb=i}});
  const R1=o==='det'?.25:.28,R2=lb<0?0:o==='th'?Math.min(.3,LEURRES[lb].r*.95):o==='det'?.27:.3;
  let sur=null;if(best&&bd<R1)sur={k:'F',i:best.i};else if(lb>=0&&ld<R2&&!vus.has(lb))sur={k:'L',i:lb};
  if(sur&&tenue.sur&&tenue.sur.k===sur.k&&tenue.sur.i===sur.i){if(!glisse&&vit<.7)tenue.t+=dt;else tenue.t=Math.max(0,tenue.t-dt)}else tenue={sur,t:0,fait:0};
  W=sur&&!tenue.fait?clamp(tenue.t/TENIR,0,1):0;
  if(sur&&W>0&&W<1&&T-derTic>.22){derTic=T;bip(500+700*W,.035,.045,'sine')}
  if(sur&&tenue.t>=TENIR&&!tenue.fait){tenue.fait=1;geste(sur.k,sur.i);if(sur.k==='L'){vus.add(sur.i);bulle(LEURRES[sur.i].t,6);bip(233,.2,.06,'sawtooth');bip(165,.4,.06,'sawtooth',.22);vib([20,60,20])}else{bip(1175,.1,.08,'sine');vib(60)}}
  if(lb>=0&&ld<R2&&vus.has(lb)&&!(tenue.fait&&tenue.sur&&tenue.sur.k==='L')&&T-(bulle.t||0)>4&&!sur){bulle.t=T;bulle('Déjà vu : fausse alerte.',2.2)}
  if(o==='det'){const v=signal();sig+=(v-sig)*(1-Math.exp(-dt*12));$('jauge').firstChild.style.transform='scaleY('+sig.toFixed(3)+')';if(v>.05&&T>=pBip){bip(620+900*v,.045,.05+.04*v);pBip=T+mix(.85,.075,v);if(v>.72)vib(12)}}
  else if(o==='th'&&THERM&&T-(joue.tm||0)>.15){joue.tm=T;$('mesure').textContent=C.degres(THERM.lit(X,Y))+' °C'}}
function cavalier(x,y,n,z,et,T,an){c.save();c.translate(x,y);const bat=et===1?1+.07*Math.sin(T*5):1;c.scale(bat,bat);c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(z*.12,z*.5,z*.62,z*.2,0,0,TAU);c.fill();
  c.beginPath();c.moveTo(-z*.36,-z*.62);c.lineTo(z*.36,-z*.62);c.lineTo(z*.56,z*.5);c.lineTo(-z*.56,z*.5);c.closePath();c.fillStyle=et===2?'#c9a100':'#f5c400';c.fill();c.lineWidth=Math.max(1.5,z*.07);c.strokeStyle='#14110a';c.stroke();
  c.font='400 '+z*.86+'px '+ST;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#14110a';c.fillText(n,0,z*.04);
  if(et===2){c.fillStyle='#5fe08a';c.beginPath();c.arc(z*.5,-z*.58,z*.3,0,TAU);c.fill();C.icone(c,'ok',z*.5,-z*.58,z*.42,'#06210f',3.4)}
  else if(an){c.fillStyle='rgba(9,11,16,.92)';c.beginPath();c.arc(z*.66,-z*.7,z*.46,0,TAU);c.fill();c.lineWidth=1.5*dpr;c.strokeStyle=OUTILS[an].coul;c.stroke();C.icone(c,an,z*.66,-z*.7,z*.62,OUTILS[an].coul,2.4)}
  c.restore()}
function vue(T){const w=cv.width,hh=cv.height,ot=OUTILS[o];if(!ot||!w)return;const m=ppm(),coul=ot.coul;
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#05070b';c.fillRect(0,0,w,hh);
  c.save();c.translate(w/2,hh/2);c.rotate(rot*PI/2);c.scale(m,m);c.translate(-X,-Y);
  const piece=()=>{if(imgOk)c.drawImage(IMG,-IW/2,-IH/2,IW,IH);else{c.fillStyle='#20160e';c.fillRect(-IW/2,-IH/2,IW,IH)}};piece();
  if(o==='uv'){const R=.62;c.save();c.beginPath();c.arc(X,Y,R,0,TAU);c.clip();c.globalCompositeOperation='multiply';c.fillStyle='#2c1f8f';c.fillRect(X-R,Y-R,2*R,2*R);c.globalCompositeOperation='lighter';if(UVC)c.drawImage(UVC,-IW/2,-IH/2,IW,IH);
    const g=c.createRadialGradient(X,Y,R*.2,X,Y,R);g.addColorStop(0,'rgba(140,90,255,.2)');g.addColorStop(1,'rgba(90,40,220,.02)');c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R);c.restore();
    c.save();c.beginPath();c.rect(X-9,Y-9,18,18);c.arc(X,Y,R,0,TAU,true);c.fillStyle='rgba(5,6,16,.5)';c.fill();c.restore()}
  else if(o==='th'){const R=.56;c.save();c.beginPath();c.rect(X-R,Y-R,2*R,2*R);c.clip();if(THERM)c.drawImage(THERM.cv,-IW/2,-IH/2,IW,IH);else{c.fillStyle='#2a0a6e';c.fillRect(X-R,Y-R,2*R,2*R)}c.restore();
    c.save();c.beginPath();c.rect(X-9,Y-9,18,18);c.rect(X-R,Y-R,2*R,2*R);c.fillStyle='rgba(5,6,16,.45)';c.fill('evenodd');c.restore()}
  else if(o==='loupe'){const R=.34,k=2.1;c.save();c.beginPath();c.arc(X,Y,R,0,TAU);c.clip();c.translate(X,Y);c.scale(k,k);c.translate(-X,-Y);piece();c.restore();
    const g=c.createRadialGradient(X-R*.3,Y-R*.35,R*.05,X,Y,R);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.3)');c.fillStyle=g;c.beginPath();c.arc(X,Y,R,0,TAU);c.fill()}
  c.restore();
  /* les cavaliers de la police : numérotés, avec l'outil qu'ils attendent */
  const z=clamp(Math.min(w,hh)*.062,13*dpr,34*dpr);for(const q of PS){if(q.e<1)continue;const[x,y]=E(q.x,q.y);if(x<-z*2||y<-z*2||x>w+z*2||y>hh+z*2)continue;cavalier(x,y,q.n,z,q.e,T,q.e===1?TYPES[q.type].an:null)}
  /* le viseur de l'outil, au centre */
  const cx=w/2,cy=hh/2,R=(o==='uv'?.62:o==='th'?.56:o==='loupe'?.34:.3)*m;c.lineWidth=4*dpr;c.strokeStyle='rgba(5,7,11,.7)';
  if(o==='th'){c.strokeRect(cx-R,cy-R,2*R,2*R);c.lineWidth=2*dpr;c.strokeStyle=coul;c.strokeRect(cx-R,cy-R,2*R,2*R)}
  else{c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();c.lineWidth=2*dpr;c.strokeStyle=coul;if(o==='uv'){c.setLineDash([m*.08,m*.06]);c.lineDashOffset=-T*m*.1}c.stroke();c.setLineDash([])}
  if(o==='det'){const v=sig,per=mix(1.6,.28,v);for(let i=0;i<3;i++){const k=((T/per)+i/3)%1;c.globalAlpha=(1-k)*(.25+.6*v);c.lineWidth=2.5*dpr;c.beginPath();c.arc(cx,cy,R*(1+k*(.8+1.4*v)),0,TAU);c.stroke()}c.globalAlpha=1}
  c.strokeStyle='#fff';c.lineWidth=1.5*dpr;const b=9*dpr;c.beginPath();c.moveTo(cx-b,cy);c.lineTo(cx-b*.35,cy);c.moveTo(cx+b*.35,cy);c.lineTo(cx+b,cy);c.moveTo(cx,cy-b);c.lineTo(cx,cy-b*.35);c.moveTo(cx,cy+b*.35);c.lineTo(cx,cy+b);c.stroke();
  if(o!=='uv'&&o!=='th'&&o!=='loupe')C.icone(c,o,cx,cy-R-16*dpr,24*dpr,coul,2.2);
  /* l'outil confirme : l'anneau se remplit */
  if(W>0&&W<1){c.lineWidth=7*dpr;c.strokeStyle='#fff';c.lineCap='round';c.beginPath();c.arc(cx,cy,(o==='th'?R*1.2:R)+9*dpr,-PI/2,-PI/2+TAU*W);c.stroke();c.lineCap='butt'}
  if(proche){c.lineWidth=3*dpr;c.strokeStyle='#5fe08a';c.setLineDash([8*dpr,6*dpr]);c.lineDashOffset=-T*30;const[x,y]=E(proche.x,proche.y);c.beginPath();c.arc(x,y,z*1.5,0,TAU);c.stroke();c.setLineDash([])}}
function carte(T){if(T-(carte.t||0)<.12)return;carte.t=T;const w=mn.width,hh=mn.height;if(!w)return;
  if(!mini0&&imgOk){mini0=document.createElement('canvas');mini0.width=w;mini0.height=hh;const x=mini0.getContext('2d');x.translate(w/2,hh/2);x.rotate(rot*PI/2);const k=(rot&1?hh:w)/IW;x.scale(k,k);x.drawImage(IMG,-IW/2,-IH/2,IW,IH)}
  mc.setTransform(1,0,0,1,0,0);mc.fillStyle='#14100c';mc.fillRect(0,0,w,hh);if(mini0)mc.drawImage(mini0,0,0);mc.fillStyle='rgba(5,7,11,.3)';mc.fillRect(0,0,w,hh);
  const k=(rot&1?hh:w)/IW,[co,si]=ROT[rot],P=(x,y)=>[w/2+(x*co-y*si)*k,hh/2+(x*si+y*co)*k];
  for(const q of PS){if(q.e<1)continue;const[x,y]=P(q.x,q.y),pour=q.e===1&&tient(TYPES[q.type].an);mc.fillStyle=q.e>1?'#8a7a30':'#f5c400';mc.beginPath();mc.arc(x,y,(pour?4.2+1.2*Math.sin(T*6):3.2)*dpr,0,TAU);mc.fill();if(pour){mc.lineWidth=1.5*dpr;mc.strokeStyle='#5fe08a';mc.stroke()}}
  const[x,y]=P(X,Y),v=OUTILS[o]?OUTILS[o].vue:1.6,vw=cv.width/ppm()*k,vh=cv.height/ppm()*k;mc.strokeStyle='rgba(255,255,255,.8)';mc.lineWidth=1*dpr;mc.strokeRect(x-vw/2,y-vh/2,vw,vh);
  mc.fillStyle=COULEURS[moi.c][1]==='#3a3a40'?'#8a8a96':COULEURS[moi.c][1];mc.beginPath();mc.arc(x,y,3.6*dpr,0,TAU);mc.fill();mc.lineWidth=1.5*dpr;mc.strokeStyle='#fff';mc.stroke()}
/* sous la vue : quoi faire, où aller */
let panSig='',derPan=0;
function panneau(T){if(T-derPan<.18)return;derPan=T;const ot=OUTILS[o];if(!ot)return;let t='';const B=[],miens=PS.filter(q=>TYPES[q.type][ot.cherche?'ch':'an']===o);
  if(ot.cherche){const reste=miens.filter(q=>q.e===0).length;
    if(tenue.sur&&W>0&&!tenue.fait)t='<b>Ne bouge plus…</b> '+(o==='det'?'ça sonne fort, on creuse !':o==='th'?'c’est chaud, on regarde de près !':'ça brille, on regarde de près !');
    else if(!reste)t=miens.length?'<b>'+ot.nom+' : tout est trouvé.</b> Aide maintenant à comparer les fichiers.':'Rien à trouver avec cet outil dans cette affaire.';
    else t=ot.but+' <b>Encore '+reste+' à trouver.</b>'}
  else{const att=miens.filter(q=>q.e===1).sort((a,b)=>a.n-b.n),faites=miens.filter(q=>q.e===2).length;
    if(proche)B.push(['forte','Analyser l’indice n° '+proche.n,'A'+proche.i]);for(const q of att)if(q!==proche)B.push(['','Indice n° '+q.n+' : y aller','G'+q.i]);
    t=att.length?(proche?'Tu es sur l’indice n° '+proche.n+' : à toi de jouer.':'Un indice attend <b>'+ot.la+'</b>. Rejoins son cavalier jaune.'):miens.length&&faites>=miens.length?'<b>Tes analyses sont finies.</b> Croise tes fichiers avec les autres.':'Rien à analyser pour l’instant. Dès qu’une piste réclame <b>'+ot.la+'</b>, elle s’affiche ici.'}
  const sg=t+'|'+B.join();if(sg!==panSig){panSig=sg;$('conseil').innerHTML=t;$('cibles').innerHTML=B.map(b=>'<button class="pastille '+b[0]+'" data-a="'+b[2]+'">'+b[1]+'</button>').join('')}}
$('cibles').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,q=PS[+a.slice(1)];if(!q)return;if(a[0]==='A')ouvreLabo(q);else glisse=[q.x,q.y]};

/* ---------- le labo : la mise au point de la loupe, le pinceau de la poudre, le tube du kit ADN ---------- */
let L=null;const lab=$('lab'),lc=lab.getContext('2d');
function toileLabo(){const r=$('l_cadre');lab.width=Math.round(r.clientWidth*dpr);lab.height=Math.round(r.clientHeight*dpr);if(L)prepare()}
const toile2=(w,hh)=>{const k=document.createElement('canvas');k.width=w;k.height=hh;return k};
function ouvreLabo(q){if(L||q.e!==1||TYPES[q.type].an!==o)return;L={q,m:o==='adn'?'adn1':o,prog:0,t0:reel(),tient:0,ok:0};$('labo').dataset.m=L.m;$('labo').classList.add('on');$('l_ico').innerHTML=C.svg(o);$('l_ti').textContent='Indice n° '+q.n+' : '+TYPES[q.type].nom;
  $('l_prog').firstChild.style.transform='scaleX(0)';lab.style.filter='';
  if(o==='loupe'){L.cible=180+Math.random()*640|0;$('net').value=L.cible>500?40:960;$('l_txt').innerHTML='Fais glisser la molette jusqu’à ce que l’image soit <b>parfaitement nette</b>.'}
  else if(o==='poudre')$('l_txt').innerHTML='<b>Frotte l’écran</b> avec ton doigt : la poudre révèle l’empreinte.';
  else{$('l_txt').innerHTML='Garde le bouton enfoncé pour <b>prélever</b> avec le coton-tige.';$('l_tenir').textContent='Prélever'}
  toileLabo();bip(520,.06,.06,'sine');bip(780,.1,.06,'sine',.07)}
function fermeLabo(){if(!L)return;L=null;$('labo').classList.remove('on');lab.style.filter='';W=0;panSig=''}
$('l_ferme').onclick=fermeLabo;$('l_ok').onclick=fermeLabo;
/* les fonds : un parquet, un tapis, des cendres, une surface sombre */
function fond(x,w,hh,type){const r=C.alea(TYPES[type]?type.length*13+5:3);
  if(type==='pas'||type==='sang'){x.fillStyle='#2a180c';x.fillRect(0,0,w,hh);const lp=w/3.2;for(let i=-1;i<5;i++){x.fillStyle=['#3a2212','#33200f','#402614','#2e1c0d'][(i+4)%4];x.fillRect(i*lp+lp*.3,0,lp-2*dpr,hh);for(let k=0;k<14;k++){x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=dpr;const y0=r()*hh;x.beginPath();x.moveTo(i*lp+lp*.3+r()*lp,y0);x.lineTo(i*lp+lp*.3+r()*lp,y0+hh*.3*r());x.stroke()}}x.fillStyle='rgba(20,10,60,.5)';x.fillRect(0,0,w,hh)}
  else if(type==='bijou'){x.fillStyle='#4a1414';x.fillRect(0,0,w,hh);for(let i=0;i<900;i++){x.strokeStyle=r()<.5?'rgba(120,40,40,.5)':'rgba(30,6,6,.5)';x.lineWidth=dpr;const px=r()*w,py=r()*hh,a=r()*TAU;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*w*.03,py+Math.sin(a)*w*.03);x.stroke()}}
  else if(type==='papier'||type==='megot'){x.fillStyle='#1a1816';x.fillRect(0,0,w,hh);for(let i=0;i<260;i++){x.fillStyle=r()<.5?'rgba(90,86,80,.35)':'rgba(0,0,0,.4)';x.beginPath();x.arc(r()*w,r()*hh,r()*w*.03,0,TAU);x.fill()}}
  else{const g=x.createLinearGradient(0,0,w,hh);g.addColorStop(0,'#1c2230');g.addColorStop(.5,'#0d1118');g.addColorStop(1,'#1a2028');x.fillStyle=g;x.fillRect(0,0,w,hh)}}
function prepare(){const w=lab.width,hh=lab.height,q=L.q,s=Math.min(w,hh);if(!w)return;
  if(L.m==='loupe'){const k=toile2(w,hh),x=k.getContext('2d');fond(x,w,hh,q.type);
    if(q.type==='pas')C.semelle(x,q.val,w/2,hh/2,Math.min(hh*.9,w*1.9),-.14,'#bfeaff',1,1);else if(q.type==='bijou'){x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=s*.04;x.shadowOffsetY=s*.02;C.bijou(x,q.val,w/2,hh/2,s*.72)}else C.lettre(x,q.val,w/2,hh/2,Math.min(w*.82,hh*.9),q.i);L.sujet=k}
  else if(L.m==='poudre'){const k=toile2(w,hh),x=k.getContext('2d');fond(x,w,hh,'');x.lineCap='round';
    if(q.type==='cle'){/* la clé du coffre, en laiton */const g=x.createLinearGradient(0,hh*.2,w,hh*.8);g.addColorStop(0,'#c9a24a');g.addColorStop(.5,'#8a6a24');g.addColorStop(1,'#b8923c');x.fillStyle=g;x.beginPath();x.arc(w/2,hh*.42,s*.4,0,TAU);x.fill();x.fillRect(w/2-s*.09,hh*.42,s*.18,hh);x.fillStyle='#0d1118';x.beginPath();x.arc(w/2,hh*.2,s*.06,0,TAU);x.fill()}
    else if(q.type==='torche'){/* le manche de la lampe torche */const g=x.createLinearGradient(w*.12,0,w*.88,0);g.addColorStop(0,'#0c0d10');g.addColorStop(.35,'#3a3e48');g.addColorStop(.6,'#22252c');g.addColorStop(1,'#08090b');x.fillStyle=g;x.fillRect(w*.12,-10,w*.76,hh+20);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=2*dpr;for(let y=hh*.04;y<hh;y+=hh*.035){x.beginPath();x.moveTo(w*.12,y);x.lineTo(w*.88,y);x.stroke()}}
    else{/* une surface vernie, avec la marque de la paume */x.fillStyle='rgba(255,255,255,.03)';x.beginPath();x.ellipse(w/2,hh*.56,s*.46,s*.58,0,0,TAU);x.fill()}
    L.sujet=k;const e=toile2(w,hh);C.empreinte(e.getContext('2d'),q.val,w/2,hh*.46,Math.min(hh*.7,w*1.1),'#eef2f6',q.i*5+2);L.trace=e;L.masque=toile2(w,hh);L.tmp=toile2(w,hh);L.petit=toile2(18,24);L.eh=Math.min(hh*.7,w*1.1)}
  else L.sujet=null}
/* la poudre : le doigt dépose, l'empreinte apparaît là où il est passé */
function frotte(e){if(!L||L.m!=='poudre'||!L.masque)return;const r=lab.getBoundingClientRect(),x=(e.clientX-r.left)*dpr,y=(e.clientY-r.top)*dpr,m=L.masque.getContext('2d'),R=lab.width*.13;
  const pas=L.dx===undefined?1:Math.max(1,Math.ceil(Math.hypot(x-L.dx,y-L.dy)/(R*.4)));for(let i=1;i<=pas;i++){const px=L.dx===undefined?x:mix(L.dx,x,i/pas),py=L.dx===undefined?y:mix(L.dy,y,i/pas),g=m.createRadialGradient(px,py,0,px,py,R);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');m.fillStyle=g;m.fillRect(px-R,py-R,2*R,2*R)}
  L.dx=x;L.dy=y;L.frot=reel()}
lab.addEventListener('pointerdown',e=>{if(!L)return;try{lab.setPointerCapture(e.pointerId)}catch(_){}if(L.m==='poudre'){L.dx=undefined;frotte(e)}else if(L.m==='adn2')tape()});
lab.addEventListener('pointermove',e=>{if(L&&L.m==='poudre'&&(e.buttons||e.pointerType==='touch'))frotte(e)});
lab.addEventListener('pointerup',()=>{if(L)L.dx=undefined});
const tenir=$('l_tenir');tenir.addEventListener('pointerdown',e=>{if(!L)return;e.preventDefault();try{tenir.setPointerCapture(e.pointerId)}catch(_){}if(L.m==='adn1')L.tient=1;else if(L.m==='adn2')tape()});
const lache=()=>{if(L)L.tient=0};tenir.addEventListener('pointerup',lache);tenir.addEventListener('pointercancel',lache);
function tape(){if(!L||L.m!=='adn2')return;L.prog=Math.min(1,L.prog+.075);L.choc=reel();bip(300+L.prog*500,.04,.05,'triangle');vib(10)}
function reussi(){const q=L.q;L.m='envoi';L.te=reel();$('labo').dataset.m='envoi';$('l_txt').innerHTML='Envoi au labo…';geste('A',q.i);bip(880,.08,.07,'sine');bip(1175,.14,.07,'sine',.08);vib([40,40,80]);lab.style.filter=''}
function resultat(){const q=L.q,f=C.fait(q.type,q.val,q.dud),tr=TYPES[q.type].trait,qf=tr==='sexe'?'':quiFichier(tr);L.m='fini';L.tf=reel();$('labo').dataset.m='fini';lab.style.filter='';
  $('l_txt').innerHTML='<b>'+f.l+'</b>'+(f.dud?'':tr==='sexe'?'<br>Dis-le à toute l’équipe !':'<br>À comparer avec : '+TRAITS[tr].titre.toLowerCase()+(qf?' ('+esc(qf)+')':'')+'.')}
function labo(T,dt){const w=lab.width,hh=lab.height,q=L.q,s=Math.min(w,hh),x=lc;if(!w)return;let prog=L.prog;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';
  if(L.m==='loupe'){const v=+$('net').value,ec=Math.abs(v-L.cible),net=ec<30;lab.style.filter=ec<8?'':'blur('+(ec/1000*46).toFixed(1)+'px)';x.fillStyle='#000';x.fillRect(0,0,w,hh);if(L.sujet)x.drawImage(L.sujet,0,0);
    L.ok=net?L.ok+dt:Math.max(0,L.ok-dt*2);prog=L.prog=clamp(L.ok/.8,0,1);if(net&&T-derTic>.2){derTic=T;bip(700+500*prog,.03,.04,'sine')}if(L.ok>=.8)reussi()}
  else if(L.m==='poudre'){x.drawImage(L.sujet,0,0);x.globalAlpha=.2;x.drawImage(L.masque,0,0);x.globalAlpha=1;const t=L.tmp.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,w,hh);t.drawImage(L.trace,0,0);t.globalCompositeOperation='destination-in';t.drawImage(L.masque,0,0);x.drawImage(L.tmp,0,0);
    if(T-(L.tm||0)>.2){L.tm=T;const p=L.petit.getContext('2d',{willReadFrequently:true});p.clearRect(0,0,18,24);const eh=L.eh,ew=eh*.72;p.drawImage(L.masque,w/2-ew/2,hh*.46-eh/2,ew,eh,0,0,18,24);const d=p.getImageData(0,0,18,24).data;let n=0,tot=0;for(let j=0;j<24;j++)for(let i=0;i<18;i++){if(((i-8.5)/9)**2+((j-11.5)/12)**2>1)continue;tot++;if(d[(j*18+i)*4+3]>110)n++}L.prog=clamp(n/tot/.82,0,1)}
    prog=L.prog;if(T-(L.frot||0)<.12&&T-derTic>.09){derTic=T;bip(2400+Math.random()*1800,.02,.012,'sawtooth')}if(prog>=1)reussi()}
  else if(L.m==='adn1'||L.m==='adn2'){fond(x,w,hh,q.type==='gomme'?'':q.type);const cx=w/2,cy=hh*.5;
    if(L.m==='adn1'){/* ce qu'on prélève */
      if(q.type==='sang'){const r=C.alea(q.i*7+3);x.fillStyle='rgba(190,225,255,.75)';x.shadowColor='#6ab8ff';x.shadowBlur=s*.05;for(let i=0;i<11;i++){const a=r()*TAU,d=r()*s*.24;x.beginPath();x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8,s*(.02+r()*.05),0,TAU);x.fill()}x.shadowBlur=0}
      else if(q.type==='gomme'){x.save();x.translate(cx,cy);x.rotate(-.3);const g=x.createLinearGradient(-s*.3,-s*.2,s*.3,s*.2);g.addColorStop(0,'#e8ecf0');g.addColorStop(.3,'#8a929c');g.addColorStop(.55,'#f4f6f8');g.addColorStop(1,'#7a828c');x.fillStyle=g;x.beginPath();const r=C.alea(9);for(let i=0;i<=16;i++){const a=i/16*TAU,d=s*(.26+.06*r());x.lineTo(Math.cos(a)*d*1.2,Math.sin(a)*d*.8)}x.fill();x.fillStyle='#ff8fb0';x.beginPath();x.ellipse(0,0,s*.14,s*.1,.3,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.4)';x.beginPath();x.ellipse(-s*.04,-s*.03,s*.05,s*.025,.3,0,TAU);x.fill();x.restore()}
      else{x.save();x.translate(cx,cy);x.rotate(.35);x.fillStyle='#d98a3a';x.fillRect(-s*.3,-s*.055,s*.26,s*.11);x.fillStyle='#f1ece2';x.fillRect(-s*.04,-s*.055,s*.26,s*.11);x.fillStyle='#3a3632';x.beginPath();x.ellipse(s*.23,0,s*.035,s*.058,0,0,TAU);x.fill();x.fillStyle='#ff7a3a';x.beginPath();x.arc(s*.235,0,s*.02*(1+.3*Math.sin(T*5)),0,TAU);x.fill();x.restore()}
      /* le coton-tige descend sur l'échantillon */
      L.prog=L.tient?Math.min(1,L.prog+dt/1.5):Math.max(0,L.prog-dt*1.5);const k=L.prog,tx=cx+s*.34*(1-k),ty=cy-s*.5*(1-k)-s*.02,fr=L.tient?Math.sin(T*26)*s*.012:0;x.strokeStyle='#e9e4d8';x.lineWidth=s*.022;x.lineCap='round';x.beginPath();x.moveTo(tx+fr,ty);x.lineTo(tx+s*.5,ty-s*.72);x.stroke();x.fillStyle=k>.5?'#d8f2f6':'#fff';x.beginPath();x.ellipse(tx+fr,ty,s*.034,s*.052,.6,0,TAU);x.fill();
      if(L.tient&&T-derTic>.12){derTic=T;bip(1500+600*k,.025,.03,'sine')}prog=k*.5;if(k>=1){L.m='adn2';L.prog=0;$('labo').dataset.m='adn2';$('l_txt').innerHTML='<b>Agite ton téléphone</b> comme un tube à essai… ou tapote le bouton !';tenir.textContent='Tapoter';bip(990,.1,.07,'sine');vib(40)}}
    else{/* le tube à essai : on agite jusqu'à ce que le réactif vire au bleu */
      if(secoue>2.4)L.prog=Math.min(1,L.prog+dt*clamp((secoue-2.4)/9,0,1)*.9+dt*.12);const k=L.prog,choc=Math.max(0,1-(T-(L.choc||0))/.25),sx=(Math.sin(T*40)*choc+clamp(secoue/14,0,1)*Math.sin(T*33))*s*.03,tw=s*.2,th=hh*.62,tx=cx-tw/2+sx,ty=hh*.16;
      x.save();x.beginPath();x.roundRect(tx,ty,tw,th,[tw*.1,tw*.1,tw/2,tw/2]);x.fillStyle='rgba(255,255,255,.06)';x.fill();x.clip();const col=C.chaleur?[mix(232,88,k),mix(236,216,k),mix(240,234,k)]:[88,216,234];x.fillStyle='rgb('+col.map(Math.round).join()+')';const niv=ty+th*.34;x.beginPath();x.moveTo(tx,niv);for(let i=0;i<=10;i++)x.lineTo(tx+tw*i/10,niv+Math.sin(T*9+i*.9)*s*.012*(1+choc*3));x.lineTo(tx+tw,ty+th);x.lineTo(tx,ty+th);x.fill();
      for(let i=0;i<9;i++){const b=((T*.5+i*.37)%1);x.fillStyle='rgba(255,255,255,'+(.5*(1-b))+')';x.beginPath();x.arc(tx+tw*(.2+.6*((i*.61)%1)),ty+th-b*th*.62,tw*.05,0,TAU);x.fill()}x.restore();
      x.lineWidth=3*dpr;x.strokeStyle='rgba(243,239,226,.75)';x.beginPath();x.roundRect(tx,ty,tw,th,[tw*.1,tw*.1,tw/2,tw/2]);x.stroke();x.fillStyle='#3a4150';x.fillRect(tx-tw*.08,ty-tw*.22,tw*1.16,tw*.26);
      C.icone(x,'adn',cx+s*.3,hh*.3,s*.22,'rgba(88,216,234,'+(.25+.75*k)+')',1.6);prog=.5+k*.5;if(k>=1)reussi()}}
  else{/* le résultat, en grand */
    fond(x,w,hh,'');const f=C.fait(q.type,q.val,q.dud),tr=TYPES[q.type].trait,k=L.m==='fini'?clamp((T-L.tf)*3,0,1):0,cy=hh*.4,z=s*.62;
    if(L.m==='envoi'){x.lineWidth=5*dpr;x.strokeStyle=OUTILS[o]?OUTILS[o].coul:'#fff';x.beginPath();x.arc(w/2,hh/2,s*.12,T*5,T*5+4.4);x.stroke();if(T-L.te>6)$('l_txt').innerHTML='L’écran ne répond pas encore… Reste près de l’indice.'}
    else{x.globalAlpha=k;x.save();x.translate(w/2,cy);x.scale(.8+.2*k,.8+.2*k);x.translate(-w/2,-cy);
      if(f.dud){x.font='400 '+z*.5+'px '+ST;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#a9b0bd';x.fillText('✗',w/2,cy)}
      else if(tr==='semelle')C.semelle(x,q.val,w/2,cy,z*1.15,.25,'#bfeaff',1,1);else if(tr==='empreinte')C.empreinte(x,q.val,w/2,cy,z,'#eef2f6',q.i*5+2);else if(tr==='bijou')C.bijou(x,q.val,w/2,cy,z*.9);else if(tr==='mobile')C.lettre(x,q.val,w/2,cy,Math.min(w*.8,z*1.3),q.i);
      else{x.font='400 '+z*.8+'px '+ST;x.textAlign='center';x.textBaseline='middle';x.fillStyle=tr==='groupe'?'#ff8a7a':'#58d8ea';x.fillText(tr==='groupe'?q.val:q.val==='F'?'♀':'♂',w/2,cy)}
      x.restore();x.textAlign='center';x.textBaseline='middle';let zt=s*.105;x.font='400 '+zt+'px '+ST;const lw=x.measureText(f.v).width;if(lw>w*.9){zt*=w*.9/lw;x.font='400 '+zt+'px '+ST}x.fillStyle=f.dud?'#a9b0bd':'#5fe08a';x.fillText(f.v,w/2,hh*.84);x.font='700 '+s*.05+'px '+BA;x.fillStyle='#a9b0bd';x.fillText(f.t.toUpperCase(),w/2,hh*.84-zt*.95);x.globalAlpha=1}
    prog=1}
  W=clamp(prog,0,1);if(L)$('l_prog').firstChild.style.transform='scaleX('+W.toFixed(3)+')'}

/* ---------- la boucle ---------- */
let derT=reel(),derCh=-1;
function image(){const T=reel(),dt=Math.min(.1,T-derT);derT=T;
  if(page==='jeu'&&S){const r=Math.max(0,Math.ceil(S.r-(T-S.t)));if(r!==derCh){derCh=r;$('chrono').textContent=(r/60|0)+':'+String(r%60).padStart(2,'0');$('chrono').classList.toggle('fin',r<60)}
    if(L)labo(T,dt);else if(onglet==='outil'){joue(T,dt);vue(T);carte(T);panneau(T)}else W=0}
  else if(page==='vote'&&S)majVote();
  else if(page==='brief'&&S){const r=Math.max(0,Math.ceil(S.r-(T-S.t)));$('b_r').textContent='L’enquête démarre dans '+r+' s, ou dès que tout le monde a compris.'}
  envoie(false);requestAnimationFrame(image)}
requestAnimationFrame(image);setInterval(()=>{if(document.hidden)envoie(false)},500);
/* pour les bancs d'essai */
window.__manette={moi,get S(){return S},get PS(){return PS},get pos(){return[X,Y]},get o(){return o},get W(){return W},get page(){return page},get onglet(){return onglet},get L(){return L&&{m:L.m,cible:L.cible,prog:L.prog,i:L.q.i}},get direct(){return direct},get proche(){return proche&&proche.i},
  va(x,y){X=clamp(x,-LX,LX);Y=clamp(y,-LY,LY);glisse=null;vit=0},prend,choisit,geste,ouvreLabo:i=>ouvreLabo(PS[i]),fermeLabo,secoue:v=>{secoue=v},recoit};
}
