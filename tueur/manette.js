/* Le tueur de la ville : le téléphone d'un enquêteur. Chacun suit une ou plusieurs pistes (écoute, témoins, caméras, archives)
   et ne voit que sa part du dossier : il faut se parler. L'onglet « Assaut » est le même pour tous : notes personnelles, équipe, vote.
   Le téléphone envoie toutes les 1,5 s tout ce qu'il a fait (doigt posé, bruits isolés, passages épinglés, proposition, vote). */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),pref=+h[1]||0;let code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||''};ls('cn_id',moi.id);$('nom').value=moi.n;if(code.length<4)$('code').hidden=false;
const vib=p=>{try{navigator.vibrate?.(p)}catch(e){}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},bouton=(x,f,cl='gros')=>{const b=el('button',cl,x);b.type='button';b.onclick=f;return b},
  carte=(...k)=>{const c=el('div','carte');c.append(...k.filter(Boolean));return c},pile=(...k)=>{const d=el('div','pile');d.append(...k.filter(Boolean));return d};
let client=null,ok=false,E=null,F=null,vu=0,der=0,pasOk=-1,ong='X',choix=-1,choisit=false,tenu=false;const points={};
/* ce que ce téléphone a fait dans l'enquête en cours (g) ; gardé si la page est rechargée */
const neuf=g=>({g,tr:[-1,0],sn:[],pin:[],pr:[0,0],vo:[0,0],q:{},notes:Array(NB).fill(0),raye:{},cam:0,pas:0,nT:0,nA:0});
let M=neuf(0);try{const x=JSON.parse(ls('tu_tel')||'null');if(x&&x.code===code&&x.M)M=Object.assign(neuf(0),x.M,{tr:[-1,0]})}catch(e){}
const garde=()=>ls('tu_tel',JSON.stringify({code,M}));
let tBulle=0;const dit=t=>{const b=$('bulle');b.textContent=t;b.classList.remove('parti');clearTimeout(tBulle);tBulle=setTimeout(()=>b.classList.add('parti'),5200)};

$('go').onclick=()=>{moi.n=$('nom').value.trim().slice(0,12);if(code.length<4){code=$('code').value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);if(code.length<4){$('code').focus();$('pascode').textContent='Écris le code à 4 lettres affiché sur le grand écran.';return}}
  if(!moi.n){$('nom').focus();$('pascode').textContent='Écris ton prénom pour que les autres te reconnaissent.';return}ls('cn_nom',moi.n);$('accueil').hidden=true;$('jeu').hidden=false;scrollTo(0,0);eveil();connecte(pref,0)};
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
async function eveil(){try{await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&client){eveil();envoie(true)}else lache()});

function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/p/'+moi.id],(t,m)=>{if(c!==client)return;vu=performance.now();if(t.endsWith('/e'))recoitE(m);else recoitF(m);affiche()},e=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!E)&&essai<L.length*3)connecte(i+1,essai+1)},9000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();if(!force&&t-der<(tenu?550:1500))return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,ok:pasOk,tr:M.tr,sn:M.sn,pin:M.pin,pr:M.pr,vo:M.vo}),{qos:0})}
const mesPistes=()=>{const L=(F&&F.L)||(E&&(E.j.find(j=>j[0]===moi.id)||[])[2])||'';return[...'ETCA'].filter(k=>L.includes(k))};
function recoitE(m){const a=E;if(m.g&&m.g!==M.g){M=neuf(m.g);F=null;choix=-1;choisit=false;garde();for(const k in points)delete points[k]}
  if(m.ph==='jeu'&&(!a||a.ph!=='jeu'))ong=mesPistes()[0]||'X';
  const ap=m.ap&&typeof m.ap[0]==='number'?m.ap[0]:-1,apA=a&&a.ap&&typeof a.ap[0]==='number'?a.ap[0]:-1;
  if(m.ap&&!(a&&a.ap)){vib([220,120,220,120,220]);if(ap>=0&&mesPistes().includes('E')){ong='E';scrollTo(0,0)}}
  if(apA>=0&&ap<0)lache(true);
  if(m.pp&&!(a&&a.pp&&a.pp[0]===m.pp[0])){vib([70,60,70]);scrollTo(0,0)}
  if(a&&m.bd&&m.bd.length>(a.bd||[]).length&&mesPistes().includes('E')){points.E=1;dit('Écoute : isole le bruit de fond de l’appel.')}
  if(a&&m.an&&m.an.length>(a.an||[]).length)vib(40);
  E=m}
function recoitF(m){if(E&&E.g&&m.n<E.g)return; /* un dossier de l'enquête d'avant */
  const L0=F?F.L:null;
  if(L0!==null&&m.L!==L0){const N=[...'ETCA'].filter(k=>m.L.includes(k)).map(k=>PISTES[k].n);dit('L’équipe a changé. Tes pistes : '+N.join(', ')+'.');vib(60);if(!m.L.includes(ong)&&ong!=='X')ong=[...'ETCA'].find(k=>m.L.includes(k))||'X'}
  const nT=m.T?m.T.length:0,nA=m.A?(m.A.vol?1:0)+(m.A.eaux?1:0):0;
  if(nT>M.nT&&M.nT>0||nT>M.nT&&E&&E.ch>1){points.T=1;vib(50);dit(nT-M.nT>1?'De nouveaux témoins t’attendent.':'Un nouveau témoin t’attend.')}
  if(nA>M.nA){points.A=1;vib(50);dit('Un nouveau dossier est arrivé aux archives.')}
  M.nT=nT;M.nA=nA;F=m;garde()}
const pret=()=>{pasOk=E.n;vib(20);envoie(true);affiche()};
function lache(fin){if(tenu||fin){tenu=false;M.tr=[fin?-1:M.tr[0],0];envoie(true);const b=$('b_trace');if(b)b.classList.remove('tenu')}}

/* ---------- l'affichage : chaque bloc n'est refait que si sa clé change (un bouton tenu ne doit pas être remplacé) ---------- */
const blocs={};
function bloc(parent,id,cle,fab){let b=blocs[id];if(!b)b=blocs[id]={e:el('div'),cle:null};if(b.e.parentNode!==parent)parent.append(b.e);if(b.cle!==cle){b.cle=cle;const k=fab();b.e.replaceChildren(...[].concat(k||[]).filter(Boolean))}return b.e}
const ONGLETS={E:'Écoute',T:'Témoins',C:'Caméras',A:'Archives',X:'Assaut'};
function affiche(){if(!E)return;const m=E,J=m.j||[],P=mesPistes(),jeu=m.ph==='jeu';
  /* l'en-tête */
  const min=m.m||0;$('h_heure').textContent=heure(1260+Math.min(180,min));$('h_heure').classList.toggle('urgent',jeu&&180-min<=20);
  $('h_nom').firstChild.textContent=moi.n;$('h_nom').lastChild.textContent=P.length?P.map(k=>PISTES[k].n).join(' · '):'En attente';
  bloc($('h_raids'),'raids',''+(m.ra??RAIDS),()=>[...Array(RAIDS)].map((_,i)=>el('i',i<(m.ra??RAIDS)?'':'non')));
  /* les onglets */
  const T=jeu?[...P,'X']:[];if(jeu&&!T.includes(ong))ong=T[0];$('nav').hidden=!jeu;
  bloc($('nav'),'nav',T.join('')+'|'+ong+'|'+T.map(k=>points[k]?1:0).join(''),()=>T.map(k=>{const b=bouton(ONGLETS[k],()=>{ong=k;delete points[k];scrollTo(0,0);affiche()},points[k]&&k!==ong?'point':'');b.style.setProperty('--k',k==='X'?'#ff6a5a':PISTES[k].c);b.setAttribute('aria-current',k===ong);return b}));
  if(jeu)delete points[ong];
  for(const k of'ETCAX')$('o_'+k).hidden=!jeu||k!==ong;$('o_salle').hidden=jeu;
  alerte(m,P);
  if(!jeu)return salle(m,J,P);
  if(!F){bloc($('o_'+ong),'vide_'+ong,'v',()=>carte(el('h2','','Un instant…'),el('p','petit','On prépare ton dossier.')));return}
  if(ong==='E')ecoute(m);else if(ong==='T')temoins();else if(ong==='C')cameras();else if(ong==='A')archives();else assaut(m,J)}

/* le bandeau : un appel, un vote, un assaut */
function alerte(m,P){const a=$('alerte');let cle='',fab=null,cl='';
  if(m.ph==='jeu'&&m.pp){const[id,b,nom,oui,non,sec,par]=m.pp,moiP=par===moi.id,vote=M.vo[0]===id?M.vo[1]:-1;cl='vote';cle='pp'+id+'|'+vote;
    fab=()=>{const K=[el('h2','',moiP?'Tu proposes l’assaut sur le n° '+(b+1):nom+' propose l’assaut sur le n° '+(b+1)),el('p','','')];K[1].id='v_compte';
      if(!moiP&&vote<0){const d=el('div','duo');d.append(bouton('Pour',()=>voter(id,1)),bouton('Contre',()=>voter(id,0),'gros rouge'));K.push(d)}else K.push(el('p','petit',moiP?'Les autres votent sur leur téléphone.':'Tu as voté '+(vote?'pour':'contre')+'.'));return K}}
  else if(m.ph==='jeu'&&m.as){cle='as'+m.as[0];fab=()=>[el('h2','','Assaut sur le n° '+(m.as[0]+1)),el('p','','Regarde la carte : les voitures sont en route…')]}
  else if(m.ph==='jeu'&&m.ap){const k=m.ap[0],vrai=typeof k==='number',ecoute=vrai&&P.includes('E');if(!(ecoute&&ong==='E')){cl='appel';cle='ap'+k+'|'+ecoute;
      fab=()=>[el('h2','',vrai?'Le Corbeau appelle !':'Le Corbeau rappelle…'),ecoute?bouton('Vite, à l’écoute !',()=>{ong='E';scrollTo(0,0);affiche()}):el('p','','Écoute-le : ses mots s’affichent sur le grand écran.')]}}
  a.hidden=!fab;a.className='carte '+cl;bloc(a,'alerte',cle,fab||(()=>[]));
  if(m.pp&&$('v_compte'))$('v_compte').textContent=`${m.pp[3]} pour, ${m.pp[4]} contre · encore ${m.pp[5]} s`}
function voter(id,x){M.vo=[id,x];vib(25);garde();envoie(true);affiche()}

/* hors enquête : l'attente, la présentation, la fin */
function equipe(J){const d=el('div','equipe');for(const[id,n,L]of J){const r=el('div'),a=el('span','',n+(id===moi.id?' (toi)':'')),p=el('i','pastille');p.style.background=PISTES[(L||'T')[0]].c;a.prepend(p);r.append(a,el('span','',[...'ETCA'].filter(k=>(L||'').includes(k)).map(k=>PISTES[k].n).join(', ')));d.append(r)}return d}
function salle(m,J,P){const o=$('o_salle');
  if(m.ph==='attente')bloc(o,'salle','at'+m.n+'|'+(pasOk===m.n)+'|'+J.map(j=>j[0]+j[2]).join(),()=>[
    carte(el('h2','','Bienvenue, agent '+moi.n),el('p','',`Le Corbeau va téléphoner. Chacun suivra une piste sur son téléphone : il faudra se parler et tout croiser sur la grande carte.`),Object.assign(el('p','petit'),{id:'decompte'}),pile(pasOk===m.n?el('p','petit','C’est noté. On attend les autres.'):bouton('Prêt',pret))),
    carte(el('h2','',J.length>1?'L’équipe':'Ton équipe'),el('p','petit',J.length>1?'Les pistes peuvent encore changer si quelqu’un arrive.':'Seul, tu suivras les quatre pistes à la fois. À plusieurs, c’est plus drôle !'),equipe(J))]);
  else if(m.ph==='intro')bloc(o,'salle','in'+m.n+'|'+(pasOk===m.n)+'|'+P.join(''),()=>[
    carte(el('h2','','Brumont, 21 heures'),el('p','','Le Corbeau se cache dans un des seize bâtiments abandonnés de la carte. Tu as jusqu’à minuit.')),
    ...P.map(k=>{const c=carte(el('h2','','Ta piste : '+PISTES[k].n),el('p','',PISTES[k].m));c.querySelector('h2').style.color=PISTES[k].c;return c}),
    carte(el('p','','Dis tout haut ce que tu trouves : les autres en ont besoin. Quand l’équipe est sûre, on propose l’assaut dans l’onglet « Assaut ».'),pile(pasOk===m.n?el('p','petit','Compris. On démarre…'):bouton('Compris',pret)))]);
  else if(m.ph==='fin'&&m.fin){const f=m.fin,n=f.h+1,fiche=`N° ${n} · ${USAGES[f.us][0]} · volets ${VOLETS[f.vo]}, ${PORTES[f.po][1]}`;bloc(o,'salle','fin'+m.n+'|'+(pasOk===m.n),()=>[
    f.g?carte(el('h2','','Le Corbeau est arrêté !'),el('p','',`Il se cachait bien au n° ${n}. Menottes à ${heure(1260+f.min)}. Bravo, agent ${moi.n} !`),el('p','mach petit',fiche))
      :carte(el('h2','',f.r==='equipes'?'Plus d’équipe d’assaut…':'Minuit : il s’est envolé'),el('p','',`Le Corbeau se cachait au n° ${n}.`),el('p','mach petit',fiche)),
    f.g?null:carte(el('h2','','Le gage du Corbeau'),el('p','',f.ga)),
    carte(pasOk===m.n?el('p','petit','C’est noté. La prochaine enquête arrive.'):bouton('Nouvelle enquête',pret))])}
  else bloc(o,'salle','x'+m.ph,()=>[]);
  const d=$('decompte');if(d)d.textContent=m.t>0?`${J.length} enquêteur${J.length>1?'s':''} au commissariat. Début dans ${Math.ceil(m.t)} s, ou dès que tout le monde est prêt.`:''}

/* ---------- l'écoute ---------- */
const CERCLE=2*Math.PI*46,cible=i=>14+(M.g*31+i*57+23)%73;
function ecoute(m){const o=$('o_E'),ap=m.ap&&typeof m.ap[0]==='number'?m.ap:null;
  bloc(o,'E_appel',ap?'ap'+ap[0]:'-',()=>{if(!ap)return carte(el('h2','','Table d’écoute'),el('p','petit',m.ch>=4?'Le Corbeau ne rappellera plus. Tout est dans tes notes.':'Le Corbeau va rappeler. Quand ça sonne, reviens ici : il faudra garder le doigt appuyé pour le localiser.'));
    const b=el('button');b.id='b_trace';b.type='button';b.innerHTML='<svg viewBox="0 0 100 100"><circle class="fond" cx="50" cy="50" r="46"/><circle class="arc" cx="50" cy="50" r="46" stroke-dasharray="'+CERCLE.toFixed(1)+'" stroke-dashoffset="'+CERCLE.toFixed(1)+'"/></svg><span></span>';
    const pose=e=>{e.preventDefault();if(tenu)return;tenu=true;try{b.setPointerCapture(e.pointerId)}catch(x){}M.tr=[ap[0],1];vib(15);b.classList.add('tenu');envoie(true);trace()};
    b.onpointerdown=pose;b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>lache();b.oncontextmenu=e=>e.preventDefault();
    const c=carte(Object.assign(el('h2'),{id:'t_appel'}),b,Object.assign(el('p','petit'),{id:'p_appel'}));c.style.textAlign='center';return c});
  trace();
  const dus=(m.bd||[]).filter(i=>!M.sn.includes(i));
  bloc(o,'E_sons',dus.join(),()=>dus.map(i=>{const cv=el('canvas','onde'),r=el('input'),p=el('p','petit','Netteté : 0 %');cv.width=520;cv.height=150;cv.dataset.i=i;r.type='range';r.min=0;r.max=100;r.step=1;r.value=cible(i)>50?4:96;r.setAttribute('aria-label','Filtre');cv._r=r;cv._p=p;cv._t=0;
    return carte(el('h2','','Bruit de fond · appel '+(i+1)),el('p','','On entend quelque chose derrière sa voix. Tourne le filtre jusqu’à ce que le signal soit net, et tiens-le une seconde.'),cv,r,p)}));
  if(dus.length)boucle();
  bloc(o,'E_res',JSON.stringify([m.an,m.br,m.lb]),()=>{const K=[el('h2','','Sur la carte')];
    for(const[a,lo,hi,i]of m.an||[]){const r=el('div','res'),n=ANTENNES[a];r.style.setProperty('--k',n.c);r.append(el('i'),el('span','',`Appel ${i+1} : antenne ${n.n}. La cachette est dans l’anneau ${n.k}, entre ${metres(lo)} et ${metres(hi)} de l’antenne.`));K.push(r)}
    for(const i of m.lb||[])K.push(el('p','petit',`Appel ${i+1} : le labo termine la localisation…`));
    for(const[i,b]of m.br||[]){const r=el('div','res halo');r.append(el('i'),el('span','',`Appel ${i+1} : on entend ${BRUITS[b].n}. La cachette est à portée d’oreille ${BRUITS[b].p} : dans le halo doré.`));K.push(r)}
    if(K.length<2)K.push(el('p','petit','Rien pour l’instant. Les anneaux et les halos s’afficheront sur la grande carte.'));return carte(...K)});
  bloc(o,'E_dits',''+(F.E||[]).length,()=>{const D=F.E||[];if(!D.length)return null;const K=[el('h2','','Ce qu’il a dit')];for(const[k,L]of D.slice().reverse()){const d=el('div','appel-t mach');d.append(el('b','','Appel '+(k+1)+' · '+heure(1260+HEURES_APPELS[k])),...L.map(l=>el('p','','« '+l+' »')));K.push(d)}return carte(...K)})}
function trace(){const b=$('b_trace');if(!b||!E||!E.ap)return;const p=E.ap[2]||0,sonne=!E.ap[1];b.querySelector('.arc').style.strokeDashoffset=(CERCLE*(1-p/100)).toFixed(1);b.classList.toggle('fini',p>=100);
  b.querySelector('span').textContent=p>=100?'Localisé !':tenu?'Ne lâche pas… '+p+' %':'Pose ton doigt ici';$('t_appel').textContent=sonne?'Ça sonne…':'Le Corbeau est en ligne';
  $('p_appel').textContent=p>=100?'L’antenne est accrochée : l’anneau s’affiche sur la carte à la fin de l’appel.':'Garde le doigt appuyé tant qu’il parle. S’il raccroche avant, le labo mettra une demi-minute de plus.'}
/* le filtre : plus on est près de la bonne fréquence, plus le signal sort du bruit */
let enBoucle=false;
function boucle(){if(enBoucle)return;enBoucle=true;let av=performance.now();const pas=T=>{const L=[...document.querySelectorAll('canvas.onde')];if(!L.length||!E||E.ph!=='jeu'){enBoucle=false;return}const dt=Math.min(.1,(T-av)/1000);av=T;
    for(const cv of L){if(!cv.offsetParent)continue;const i=+cv.dataset.i,v=+cv._r.value,d=Math.abs(v-cible(i)),net=clamp(1-d/26,0,1),x=cv.getContext('2d'),W=cv.width,H=cv.height;x.clearRect(0,0,W,H);
      x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=1;for(let g=1;g<8;g++){x.beginPath();x.moveTo(g*W/8,0);x.lineTo(g*W/8,H);x.stroke()}
      x.lineWidth=2;x.strokeStyle='rgba(130,160,200,'+(.75*(1-net*.85))+')';x.beginPath();for(let a=0;a<=W;a+=5){const y=H/2+(Math.random()-.5)*H*.8*(1-net*.9);a?x.lineTo(a,y):x.moveTo(a,y)}x.stroke();
      x.lineWidth=4;x.strokeStyle='rgba(255,214,110,'+(net*net)+')';x.beginPath();for(let a=0;a<=W;a+=4){const y=H/2+Math.sin(a*.045+T*.006)*H*.26*Math.sin(a*.008+T*.0017+i);a?x.lineTo(a,y):x.moveTo(a,y)}x.stroke();
      cv._p.textContent='Netteté : '+Math.round(net*100)+' %'+(d<=3?' · tiens bon…':'');cv._t=d<=3?cv._t+dt:0;
      if(cv._t>=1&&!M.sn.includes(i)){M.sn.push(i);garde();vib([60,50,120]);envoie(true);dit('Bruit isolé ! Un halo doré s’allume sur la carte.');setTimeout(affiche,0)}}
    requestAnimationFrame(pas)};requestAnimationFrame(pas)}

/* ---------- les témoins ---------- */
const COUL_T=['#ffb252','#7fd6c8','#f29fb5','#b9d86a','#c7a6ff','#8cc4ff','#ffd66e','#f0a37a','#9be0a2','#e7b0e8'];
function temoins(){const o=$('o_T'),L=F.T||[],cle=JSON.stringify([L,M.q]);
  bloc(o,'T_carnet',cle,()=>{const N=L.filter(t=>M.q[t[0]]&1).map(t=>resume(t[2],t[3])),u=el('ul');u.append(...N.map(n=>el('li','',n)));
    return carte(el('h2','','Mon carnet'),N.length?u:el('p','petit','Interroge les témoins : l’essentiel se note ici tout seul.'),N.length?el('p','petit','Répète-le aux autres : ils en ont besoin !'):null)});
  bloc(o,'T_liste',cle,()=>L.slice().reverse().map(([i,p,s,x])=>{const pe=PERSONNAGES[p],q=M.q[i]||0,dep=deposition(s,x),rep=[dep[0],dep[1],pe.b],t=el('div','temoin'),a=el('div','tete',pe.n.replace(/^(Mme|Mlle|Le petit|Père|Mamie) /,'')[0]),n=el('div');a.style.setProperty('--k',COUL_T[p%10]);
    n.append(el('h3','',pe.n),el('small','',pe.r));if(!q)n.firstChild.append(el('span','neuf','NOUVEAU'));t.append(a,n);const c=carte(t);
    QUESTIONS.forEach((Q,k)=>{if(q>>k&1){c.append(el('p','bulle q',Q),el('p','bulle',rep[k]))}});
    const R=QUESTIONS.map((Q,k)=>!(q>>k&1)&&(k===0||q&1)?bouton(Q,()=>{M.q[i]=(M.q[i]||0)|1<<k;garde();vib(15);affiche()},'doux'):null).filter(Boolean);if(R.length)c.append(pile(...R));return c}));
  if(!L.length)bloc(o,'T_vide','v',()=>carte(el('p','petit','Aucun témoin pour l’instant. Ils arrivent après les appels.')));else bloc(o,'T_vide','-',()=>null)}

/* ---------- les caméras ---------- */
function cameras(){const o=$('o_C'),C=F.C||[];if(!C.length)return bloc(o,'C_tout','v',()=>carte(el('p','petit','Aucune caméra pour l’instant.')));
  M.cam=clamp(M.cam,0,C.length-1);const[ci,P]=C[M.cam];M.pas=clamp(M.pas,0,P.length-1);const epingle=(c,t)=>M.pin.some(p=>p[0]===c&&p[1]===t);
  bloc(o,'C_tout',JSON.stringify([C.map(c=>c[0]),M.cam,M.pas,M.pin]),()=>{const cam=CAMERAS[ci],[t,v,vers]=P[M.pas],mis=epingle(ci,t);
    const pc=el('div','puces');for(const[k,[c]]of C.entries()){const b=bouton('C'+(c+1),()=>{M.cam=k;M.pas=0;affiche()},M.pin.some(p=>p[0]===c)?'pin':'');b.setAttribute('aria-pressed',k===M.cam);pc.append(b)}
    const cv=el('canvas');cv.id='c_ecran';cv.width=640;cv.height=400;
    const n3=el('div','nav3');n3.append(bouton('◀',()=>{M.pas=(M.pas+P.length-1)%P.length;affiche()},'doux'),bouton(mis?'Épinglé sur la carte ✓':'Épingler sur la carte',()=>{if(mis)M.pin=M.pin.filter(p=>!(p[0]===ci&&p[1]===t));else{M.pin.push([ci,t]);if(M.pin.length>8)M.pin.shift()}garde();vib(20);envoie(true);affiche()},'doux epingle'+(mis?' mis':'')),bouton('▶',()=>{M.pas=(M.pas+1)%P.length;affiche()},'doux'));
    n3.firstChild.setAttribute('aria-label','Passage précédent');n3.lastChild.setAttribute('aria-label','Passage suivant');
    const pp=el('div','puces');for(const[k,[tt]]of P.entries()){const b=bouton(heure(1200+tt),()=>{M.pas=k;affiche()},epingle(ci,tt)?'pin':'');b.setAttribute('aria-pressed',k===M.pas);pp.append(b)}
    const lg=el('p','',`${heure(1200+t)} · ${VEHICULES[v]} · roule vers ${QUARTIERS[vers].n}`);lg.id='c_legende';
    return[carte(el('h2','','Vidéos de 20 h à 21 h'),el('p','petit','Retrouve la camionnette grise du Corbeau, de caméra en caméra. Épingle ses passages : ils s’affichent sur la grande carte.'),pc,
      el('p','',`C${ci+1} · ${cam.n}, entre ${QUARTIERS[cam.q[0]].n} et ${QUARTIERS[cam.q[1]].n}`),cv,lg,n3,pp),
      C.length<CAMERAS.length?el('p','petit',`Tu surveilles ${C.length} caméra${C.length>1?'s':''} sur ${CAMERAS.length}. Les autres sont chez un collègue.`):null]});
  const cv=$('c_ecran');if(cv&&cv._cle!==ci+'/'+M.pas+'/'+M.g){cv._cle=ci+'/'+M.pas+'/'+M.g;image(cv,ci,P[M.pas])}}
/* une image de vidéosurveillance, vue d'en haut : la route, le véhicule, ses phares */
function image(cv,ci,[t,v,vers]){const x=cv.getContext('2d'),W=cv.width,H=cv.height,q=CAMERAS[ci].q,pont=ci>=4,sens=vers===q[1]?1:-1;let s=ci*977+t*131+7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const rr=(a,b,w,h,r)=>{x.beginPath();x.roundRect(a,b,w,h,r)},ov=(a,b,w,h)=>{x.beginPath();x.ellipse(a,b,w,h,0,0,7)};
  x.fillStyle=pont?'#07181a':'#141f1a';x.fillRect(0,0,W,H);
  if(pont){x.strokeStyle='rgba(150,210,200,.13)';x.lineWidth=2;for(let i=0;i<34;i++){const y=rnd()<.5?4+rnd()*44:352+rnd()*44,a=rnd()*W;x.beginPath();x.moveTo(a,y);x.lineTo(a+18+rnd()*44,y);x.stroke()}}
  else{x.fillStyle='#090f0c';for(let i=0;i<5;i++){x.fillRect(i*140-30+rnd()*24,0,112,30+rnd()*10);x.fillRect(i*140-46+rnd()*24,372-rnd()*8,118,40)}
    for(let i=0;i<3;i++){const a=70+i*230+rnd()*40,b=i%2?348:52,g=x.createRadialGradient(a,b,0,a,b,74);g.addColorStop(0,'rgba(200,235,205,.3)');g.addColorStop(1,'rgba(200,235,205,0)');x.fillStyle=g;x.fillRect(a-80,b-80,160,160)}}
  x.fillStyle='#1d2b25';x.fillRect(0,58,W,284);x.strokeStyle='rgba(220,238,224,.5)';x.lineWidth=4;x.setLineDash([34,30]);x.beginPath();x.moveTo(0,200);x.lineTo(W,200);x.stroke();x.setLineDash([]);
  x.strokeStyle=pont?'#7c978a':'#3c4d44';x.lineWidth=pont?7:3;for(const y of[56,344]){x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke();if(pont)for(let a=14;a<W;a+=44){x.fillStyle='#a9c2b4';x.fillRect(a,y-6,8,12)}}
  /* les phares : un cône de lumière par phare allumé */
  const phares=(x0,ys,n,L=165,e=30)=>{ys.forEach((y,i)=>{if(i<n){const g=x.createLinearGradient(x0,0,x0+L,0);g.addColorStop(0,'rgba(235,250,235,.62)');g.addColorStop(1,'rgba(235,250,235,0)');x.fillStyle=g;x.beginPath();x.moveTo(x0-2,y-5);x.lineTo(x0+L,y-e);x.lineTo(x0+L,y+e);x.lineTo(x0-2,y+5);x.fill()}})},
    feux=(x0,ys,n)=>ys.forEach((y,i)=>{x.fillStyle=i<n?'#f6fff4':'#1a241f';ov(x0-3,y,5,7);x.fill();if(i>=n){x.strokeStyle='#0c120f';x.lineWidth=2;x.stroke()}});
  const ech=v===5?1.12:v===6?1.5:1.36;x.save();x.translate(W/2-sens*(v===5?96:64),sens>0?270:130);x.scale(sens*ech,ech);
  if(v<4){phares(95,[-27,27],v&2?1:2);x.fillStyle='#93a79a';rr(-95,-42,190,84,13);x.fill();x.fillStyle='#7c9083';rr(-88,-36,128,72,8);x.fill();x.fillStyle='#0f1814';x.beginPath();x.moveTo(42,-36);x.lineTo(63,-32);x.lineTo(63,32);x.lineTo(42,36);x.fill();
    x.fillStyle='#a9bdaf';rr(66,-38,25,76,7);x.fill();x.fillStyle='#93a79a';x.fillRect(47,-51,9,10);x.fillRect(47,41,9,10);x.strokeStyle='#5a6e62';x.lineWidth=2;x.beginPath();x.moveTo(-94,0);x.lineTo(-80,0);x.stroke();feux(95,[-27,27],v&2?1:2);
    if(v&1){x.strokeStyle='#f2fbf0';x.lineCap='round';x.lineWidth=5;for(const y of[-13,13]){x.beginPath();x.moveTo(-114,y);x.lineTo(34,y);x.stroke()}x.lineWidth=4;for(let a=-106;a<=30;a+=15){x.beginPath();x.moveTo(a,-13);x.lineTo(a,13);x.stroke()}x.lineCap='butt'}}
  else if(v===4){phares(75,[-22,22],2,150);x.fillStyle='#bccbb9';rr(-75,-35,150,70,17);x.fill();x.fillStyle='#0f1814';rr(-40,-29,74,58,10);x.fill();x.fillStyle='#a5b7a4';rr(-29,-25,46,50,7);x.fill();
    x.fillStyle='#0f1814';for(let a=-66;a<64;a+=12)for(const y of[-35,29]){x.fillRect(a+(y>0?6:0),y,6,6)}const g=x.createRadialGradient(-6,0,0,-6,0,30);g.addColorStop(0,'rgba(245,255,240,.75)');g.addColorStop(1,'rgba(245,255,240,0)');x.fillStyle=g;x.fillRect(-40,-32,70,64);x.fillStyle='#f6fff2';rr(-13,-14,14,28,3);x.fill();feux(75,[-22,22],2)}
  else if(v===5){phares(150,[-30,30],2,150);x.fillStyle='#a3b5a7';rr(-150,-45,300,90,12);x.fill();x.fillStyle='#899c8e';rr(-142,-38,270,76,8);x.fill();x.fillStyle='#0f1814';x.fillRect(130,-37,11,74);x.fillStyle='#bccebe';for(const a of[-100,-20,60]){rr(a-17,-17,34,34,6);x.fill()}
    x.strokeStyle='#677a6d';x.lineWidth=3;for(const a of[-60,20]){x.beginPath();x.moveTo(a,-38);x.lineTo(a,38);x.stroke()}feux(150,[-30,30],2)}
  else if(v===6){phares(38,[0],1,125,24);x.fillStyle='#26332d';rr(-42,-5,20,10,4);x.fill();rr(24,-5,17,10,4);x.fill();x.fillStyle='#93a79a';ov(-6,0,27,11);x.fill();x.strokeStyle='#c4d6c6';x.lineWidth=4;x.beginPath();x.moveTo(20,-17);x.lineTo(20,17);x.stroke();
    x.fillStyle='#4f6257';ov(-6,0,12,20);x.fill();x.fillStyle='#dbe9dc';ov(1,0,11,11);x.fill();feux(38,[0],1)}
  else{phares(128,[-30,30],2,150);x.fillStyle='#8da092';rr(-128,-46,192,92,5);x.fill();x.fillStyle='#202d27';rr(-120,-38,176,76,3);x.fill();for(let i=0;i<26;i++){x.fillStyle=['#5e7265','#7d9184','#44564b'][i%3];ov(-110+rnd()*156,-28+rnd()*56,7+rnd()*10,5+rnd()*7);x.fill()}
    x.fillStyle='#a9bdaf';rr(66,-41,62,82,9);x.fill();x.fillStyle='#0f1814';x.fillRect(105,-34,12,68);x.fillStyle='#8da092';rr(74,-33,26,66,5);x.fill();feux(128,[-30,30],2)}
  x.restore();
  /* le grain de la vidéo */
  for(let i=0;i<420;i++){x.fillStyle=`rgba(${rnd()<.5?'255,255,255':'0,0,0'},${.05+rnd()*.09})`;x.fillRect(rnd()*W,rnd()*H,2,2)}
  x.fillStyle='rgba(0,0,0,.2)';for(let y=0;y<H;y+=4)x.fillRect(0,y,W,1.4);
  {const g=x.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.9);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=g;x.fillRect(0,0,W,H)}
  x.fillStyle='rgba(120,255,160,.055)';x.fillRect(0,0,W,H);
  x.font='400 24px Elite,"Courier New",monospace';x.fillStyle='#e6f6e6';x.textBaseline='top';x.textAlign='left';x.fillText(`CAM ${ci+1} · ${CAMERAS[ci].n.toUpperCase()}`,16,14);
  x.textBaseline='bottom';x.fillText(`23/12  20:${String(t).padStart(2,'0')}:${String(Math.floor(rnd()*60)).padStart(2,'0')}`,16,H-10);x.textAlign='right';x.fillText((sens>0?'':'◀ ')+'VERS '+QUARTIERS[vers].n.toUpperCase()+(sens>0?' ▶':''),W-16,H-10);
  x.textBaseline='top';x.fillText('REC',W-16,14);x.fillStyle='#ff4b4b';x.beginPath();x.arc(W-84,26,8,0,7);x.fill()}

/* ---------- les archives ---------- */
function archives(){const o=$('o_A'),A=F.A||{f:[]};
  bloc(o,'A_docs',JSON.stringify([A.vol,A.eaux,E.ch]),()=>{const K=[];
    if(A.eaux){const d=el('div','doc'),n=A.eaux.map(b=>b+1);d.append(el('span','tampon','URGENT'),el('h3','','Service des eaux de Brumont'),el('p','',`Un bâtiment abandonné ne consomme pas d’eau… sauf si quelqu’un s’y cache. Ce mois-ci, le compteur a tourné dans cinq d’entre eux : les n° ${n.slice(0,-1).join(', ')} et ${n.at(-1)}.`));K.push(d)}
    if(A.vol){const d=el('div','doc');d.append(el('span','tampon','VOLÉE'),el('h3','','Fichier des véhicules volés'),el('p','','Camionnette grise, volée le 20 décembre sur le parking de la gare. '+(A.vol[0]?'Signe particulier : un phare cassé. Elle roule avec un seul phare allumé.':'Aucun dégât signalé : ses deux phares fonctionnent.')));K.push(d)}
    return carte(el('h2','','Dossiers'),K.length?null:el('p','petit','Rien pour l’instant.'),...K,E.ch<3?el('p','petit',K.length?'Un autre dossier arrivera plus tard.':'Les dossiers arrivent après les appels du Corbeau : véhicules volés, service des eaux…'):null)});
  bloc(o,'A_fiches',JSON.stringify([A.f.map(f=>f[0]),M.raye]),()=>{const K=[el('h2','','Cadastre · '+A.f.length+' fiche'+(A.f.length>1?'s':'')),el('p','petit',(A.f.length<NB?`Tu as ${A.f.length} fiches sur ${NB} : les autres sont chez un collègue. `:'')+'Touche une fiche pour la rayer quand elle ne colle pas.')];
    for(const[b,us,vo,po,an]of A.f){const f=bouton('',()=>{M.raye[b]=M.raye[b]?0:1;garde();affiche()},'fiche'+(M.raye[b]?' raye':''));f.append(el('b','','N° '+(b+1)),USAGES[us][0],el('br'),`Fermeture : ${an} · volets ${VOLETS[vo]} · ${PORTES[po][1]}`);K.push(f)}return carte(...K)})}

/* ---------- l'assaut ---------- */
function assaut(m,J){const o=$('o_X'),rt=m.rt||[],libre=!m.gel&&!m.ap&&!m.as&&!m.pp&&m.ra>0;
  bloc(o,'X_equipe',J.map(j=>j.join()).join('|'),()=>carte(el('h2','','L’équipe'),el('p','petit',J.length>1?'Chacun a sa piste. Demande-leur ce qu’ils ont trouvé !':'Tu enquêtes seul : les quatre pistes sont dans tes onglets.'),equipe(J)));
  bloc(o,'X_notes',JSON.stringify([M.notes,rt]),()=>{const g=el('div','seize');for(let b=0;b<NB;b++){const k=bouton(b+1,()=>{M.notes[b]=(M.notes[b]+1)%3;garde();affiche()},rt.includes(b)?'rate':'');k.dataset.a=rt.includes(b)?0:M.notes[b];k.setAttribute('aria-label','Bâtiment '+(b+1)+[', sans avis',', écarté',', suspect'][M.notes[b]]);g.append(k)}
    return carte(el('h2','','Mes soupçons'),el('p','petit','Touche un numéro : une fois pour l’écarter, deux fois pour le soupçonner. Toi seul vois ces notes.'),g)});
  if(rt.includes(choix))choix=-1;
  bloc(o,'X_assaut',JSON.stringify([choisit,choix,libre,m.ra,rt]),()=>{const K=[el('h2','','Lancer l’assaut'),el('p','',m.ra>0?`Il reste ${m.ra} équipe${m.ra>1?'s':''} d’assaut. Une mauvaise porte coûte ${PENALITE} minutes.`:'Plus aucune équipe d’assaut…')];K[0].style.color='#ff8a7a';
    if(!choisit)K.push(pile(bouton('Choisir le bâtiment…',()=>{choisit=true;affiche()},'gros rouge')));
    else{const g=el('div','seize');for(let b=0;b<NB;b++){const k=bouton(b+1,()=>{choix=b;affiche()},(rt.includes(b)?'rate':'')+(b===choix?' choisi':''));k.disabled=rt.includes(b);g.append(k)}K.push(g);const d=el('div','pile'),go=bouton(choix<0?'Touche le bâtiment visé':'Proposer l’assaut sur le n° '+(choix+1),()=>{M.pr=[(Date.now()%900000|0)+1,choix];choisit=false;garde();vib(40);envoie(true);dit('Proposition envoyée : toute l’équipe vote.');affiche()},'gros rouge');go.disabled=choix<0||!libre;
      d.append(go,bouton('Annuler',()=>{choisit=false;choix=-1;affiche()},'doux'));K.push(d);if(!libre&&m.ra>0)K.push(el('p','petit',m.ap?'Pas pendant un appel.':m.pp?'Un vote est déjà en cours.':'Un instant…'))}
    return carte(...K)})}

setInterval(()=>{envoie(false);if(client&&E&&performance.now()-vu>7000)$('etat').textContent='Connexion perdue, on réessaie…';else if(ok&&E)$('etat').textContent='Connecté · partie '+code},300);
window.__tel={get E(){return E},get F(){return F},get M(){return M},get ong(){return ong},va(k){ong=k;affiche()},affiche,cible,image};
}
