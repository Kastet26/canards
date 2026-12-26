/* Le téléphone du « bazar de minuit » : le carnet de prix d'un client (pavé de touches, plus cher / moins cher, étiquettes à ranger, bouton d'achat).
   Tous les montants échangés avec l'écran sont en centimes : 424 = « 4,24 € ».
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie des gestes numérotés et les répète jusqu'à ce que l'écran confirme.
   Pour les soldes, il cale son horloge sur celle de l'écran et envoie l'heure exacte de l'appui : un relais lent ne change pas le prix payé. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Chineur','Brocante','Flâneur','Curieux','Marchand','Trouvaille','Chaland','Bibelot','Troc','Grenier'],MASQUE=0x5a5a5;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},nb=n=>Math.round(+n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g,' '),eu=c=>{c=Math.max(0,Math.round(+c));const r=c%100;return nb((c-r)/100)+(r?','+String(r).padStart(2,'0'):'')},eur=c=>eu(c)+' €',eurC=c=>{c=Math.max(0,Math.round(+c));return nb(Math.floor(c/100))+','+String(c%100).padStart(2,'0')+' €'},signe=n=>(n>0?'+':n<0?'−':'')+nb(Math.abs(n));
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},tx=(i,x)=>{const e=typeof i==='string'?$(i):i;if(e.textContent!==x)e.textContent=x};
const vignette=(im,id)=>{const s='img/v/'+id+'.webp';if(im.dataset.s!==s){im.dataset.s=s;im.src=s}};
$('nom').value=moi.n;const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]==='#3a3a40'?'#7d8496':COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
let page='accueil';function montre(id){$('tete').classList.toggle('on',id!=='accueil');if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());
let msgT=0;function message(t,mal){const e=$('msg_');e.textContent=t;e.className='on'+(mal?' mal':'');clearTimeout(msgT);msgT=setTimeout(()=>e.className='',2200)}
async function eveil(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],S=null,off=null,off2=0,mes=[];
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);tx('t_n',moi.n);eveil();montre('att');connecte(pref,0)};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&(S.ph==='baisse'||S.ph==='course');if(!force&&t-der<(file.length?.35:vif?.5:1))return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,t:+t.toFixed(3),x:file}),{qos:0})}
function geste(a,b){file.push([++na,S?S.k:0,a,b]);if(file.length>20)file.shift();envoie(true)}
const etat=t=>tx('etat',t);
/* l'horloge de l'écran : on garde la mesure faite avec l'aller-retour le plus court */
function cale(m,t){off2=m.e-t;if(!m.ec||m.ec>t)return;const r=Math.max(0,t-m.ec-m.eh);mes.push([r,m.e+r/2-t]);if(mes.length>14)mes.shift();off=mes.reduce((a,b)=>b[0]<a[0]?b:a)[1]}
const ecr=()=>reel()+(off??off2);

/* ---------- le pavé de touches ---------- */
/* v est ce qu'on a tapé (« 4,2 ») ; o.v le rend en centimes (420). Sans virgule (plus cher, moins cher), on tape des euros ronds. */
function pave(zone,aff,bouton,max,change,virgule){const z=$(zone);let v='';const cts=x=>{const[e,d='']=x.split(',');return(+e||0)*100+(+(d+'00').slice(0,2)||0)},joli=x=>{const[e,d]=x.split(',');return nb(+e||0)+(d===undefined?'':','+d)};
  const o={bloque:false,get v(){return v?cts(v):0},met(x){x=Math.round(+x||0);v=x>0?(x%100?Math.floor(x/100)+','+String(x%100).padStart(2,'0'):String(x/100)):'';o.peint()},peint(){const a=$(aff);a.classList.toggle('vide',!v);tx(a,v?joli(v)+' €':'ton prix');$(bouton).disabled=!o.v||o.bloque;z.classList.toggle('fini',o.bloque)}};
  for(const k of['1','2','3','4','5','6','7','8','9',',','0','eff']){const b=el('button',k===','?'vg':'',k==='eff'?'':k);b.type='button';
    if(k===','){b.setAttribute('aria-label','Virgule');if(!virgule){b.disabled=true;b.textContent='';b.style.visibility='hidden'}}
    if(k==='eff'){b.setAttribute('aria-label','Effacer');b.innerHTML='<svg viewBox="0 0 34 24" width="34" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 2h20v20H11L2 12z"/><path d="m16 8 8 8m0-8-8 8"/></svg>'}
    b.onclick=()=>{if(o.bloque)return;const[e,d]=v.split(',');
      if(k==='eff')v=v.slice(0,-1);
      else if(k===','){if(!virgule||d!==undefined)return;v=(v||'0')+','}
      else if(d!==undefined){if(d.length>=2)return;v+=k}
      else if(v==='0'){if(k==='0'||!virgule)return;v=k}
      else if(!v&&k==='0'){if(!virgule)return;v='0'}
      else if(e.length<max)v+=k;else return;
      vib(10);o.peint();change&&change(o.v)};z.append(b)}
  return o}

/* ---------- ce que dit l'écran ---------- */
let finT=0,duree=1,cle='',repVu='';
/* les vignettes de la partie sont chargées d'avance, pendant le générique et les annonces */
const PRE={};function avance(L){for(const id of L)if(!PRE[id]&&/^[a-z0-9_-]+$/.test(id)){PRE[id]=new Image();PRE[id].src='img/v/'+id+'.webp'}}
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');cale(m,t);if(Array.isArray(m.pre))avance(m.pre);if(m.ack)file=file.filter(f=>f[0]>m.ack);if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  if(m.ac)document.documentElement.style.setProperty('--a',m.ac);tx('t_n',moi.n);if(m.sc!==undefined){tx('t_s',m.ph==='att'?'':nb(m.sc));tx('t_r',m.ph==='att'||m.nj<2?'':m.rg===1?'1er':m.rg+'e')}
  const av=S;S=m;if(m.re!==undefined){finT=t+m.re;duree=m.D||duree}
  const neuf=!av||av.k!==m.k||av.ph!==m.ph;if(neuf){cle='';attend={}}
  for(const b of document.querySelectorAll('[data-suite]')){b.hidden=!m.su;if(m.su){const f=m.sv||attend.S;b.disabled=!!f;b.classList.toggle('fait',!!f);tx(b,f?(m.nl>1?m.ns+' sur '+m.nl:'C’est parti'):'Suite')}}
  (P[m.ph]||P.msg)(m,neuf,t)}
let attend={};   // ce qu'on vient de toucher, affiché sans attendre la réponse de l'écran
const objet=(z,m,sous)=>{const e=$(z);vignette(e.firstChild,m.o);tx(e.querySelector('b'),m.n);tx(e.querySelector('small'),sous)};
const P={
att(m){montre('att');tx('a_ti','Bienvenue, '+moi.n+' !');const f=attend.P??m.pr;if(attend.P===m.pr)delete attend.P;$('pret').hidden=false;$('pret').classList.toggle('fait',!!f);tx('pret',f?'Prêt !':'Je suis prêt');
  tx('a_tx',m.d?'La boutique ouvre dans '+Math.ceil(m.d)+' s.':m.np<2?'Touche « Je suis prêt » pour jouer seul, ou attends les autres.':m.npr+' sur '+m.np+' sont prêts. On ouvre quand tout le monde l’est.');
  $('regl').hidden=false;[...$('regl').children].forEach((b,i)=>{const x=['Départ','Partie'][i];if(b.dataset.v!==m.R[i]){b.dataset.v=m.R[i];b.replaceChildren(el('small','',x),document.createTextNode(m.R[i]))}})},
msg(m){montre('msg');tx('m_gr',m.gros||'');$('m_gr').hidden=!m.gros;tx('m_ti',m.ti||'');tx('m_tx',m.tx||'')},
/* un prix à donner : un produit (« au jugé ») ou les cinq du grand lot */
prix(m,neuf){montre('prix');const lot=!!m.lot;
  if(neuf){$('p_o').hidden=lot;$('l_o').hidden=$('l_ti').hidden=!lot;
    if(lot)$('l_o').replaceChildren(...m.lot.map(x=>{const d=el('div'),im=el('img');im.alt=x[1];vignette(im,x[0]);d.append(im,x[2]?el('b','','déjà vu'):document.createTextNode(eu(x[3])+' à '+eur(x[4])));return d}));
    else objet('p_o',m,'Entre '+eu(m.lo)+' et '+eur(m.hi));
    N.bloque=false;N.met(m.mi||'');vib(30)}
  const fait=!!(m.ok||attend.M);if(fait!==N.bloque){N.bloque=fait;if(fait&&m.mi&&m.mi!==N.v)N.met(m.mi);else N.peint()}
  $('p_aff').classList.toggle('ok',fait);$('p_ok').classList.toggle('fait',fait);tx('p_ok',fait?'C’est noté !':'Je propose ce prix');
  tx('p_tx',fait?'Regarde l’écran : les autres réfléchissent encore.':lot?'Un seul prix pour les cinq produits. Sans dépasser !':'Sans dépasser le vrai prix : trop cher, zéro point.')},
/* plus cher, moins cher : le téléphone répond tout de suite */
course(m,neuf){montre('course');if(neuf){C.cible=m.x^MASQUE;C.lo=m.lo;C.hi=m.hi;C.ne=m.ne|0;C.ok=!!m.tr;objet('k_o',m,'Entre '+eu(m.lo)+' et '+eur(m.hi));K.bloque=C.ok;K.met('');sens(C.ok?'Trouvé !':'Trouve le prix à l’euro près',C.ok?'oui':'');tx('k_borne',C.ok?'Regarde l’écran.':'En euros, sans les centimes. Ton téléphone répond « plus cher » ou « moins cher ».');vib(30)}},
/* quatre étiquettes à rendre à quatre produits */
etiq(m,neuf){montre('etiq');if(neuf){E.a=Array.isArray(m.mi)&&m.mi.length===4?m.mi.slice():[-1,-1,-1,-1];E.sel=-1;
    $('e_p').replaceChildren(...m.P.map((p,i)=>{const b=el('button','etq',eurC(p));b.type='button';b.onclick=()=>E.prix(i);return b}));
    $('e_o').replaceChildren(...m.O.map((o,j)=>{const b=el('button'),im=el('img');b.type='button';im.alt='';vignette(im,o[0]);b.append(im,el('span','',o[1]),el('em','','?'));b.onclick=()=>E.objet(j);return b}));vib(30)}
  E.peint()},
/* les soldes : le prix se calcule ici, à l'heure de l'écran */
baisse(m,neuf){montre('baisse');if(neuf){objet('b_o',m,'Prix de départ : '+eur(m.h));vib(30)}soldes()},
rep(m){montre('rep');const r=$('rep'),att=m.ok<0;r.classList.toggle('bon',m.ok===1);r.classList.toggle('trop',m.ok===0);tx('r_ic',att?'?':m.ok===1?'✓':m.ok===0?'✗':'…');
  tx('r_ti',att?'Suspense…':m.ok===1?'Bien vu !':m.ok===0?'Trop cher !':m.gain?'C’est déjà ça':'Pas cette fois');tx('r_g',!att&&m.gain?signe(m.gain)+' points':'');tx('r_tx',att?'Regarde l’écran : le vrai prix arrive.':m.tx||'');
  $('r_vr').hidden=att||!m.vr;if(m.vr){tx($('r_vr').lastChild,m.vr);tx('r_vl',m.q==='lotrev'?'le vrai total':'le vrai prix')}const c=m.k+':'+m.ok;if(c!==repVu){repVu=c;if(m.ok===1)vib([60,40,140]);else if(m.ok===0)vib([220,80,220])}},
fin(m,neuf){montre('fin');tx('f_gr',m.gros||'');tx('f_ti',m.ti||'');tx('f_tx',m.tx||'');const g=$('gage');g.hidden=!m.gage;if(m.gage&&g.dataset.t!==m.gage[0]){g.dataset.t=m.gage[0];g.replaceChildren(el('b','','Ton gage : '+m.gage[0]),document.createTextNode(m.gage[1]))}
  const f=!!attend.N;$('encore').disabled=f;if(neuf&&m.gage)vib([300,100,300])}};

/* ---------- les gestes ---------- */
$('pret').onclick=()=>{if(!S||S.ph!=='att')return;const f=!(attend.P??S.pr);attend.P=f?1:0;geste('P',f?1:0);vib(25);P.att(S)};
for(const b of $('regl').children)b.onclick=()=>{geste('R',b.dataset.r);vib(15)};
for(const b of document.querySelectorAll('[data-suite]'))b.onclick=()=>{if(attend.S)return;attend.S=1;b.disabled=true;b.classList.add('fait');tx(b,'C’est parti');geste('S',1);vib(25)};
$('encore').onclick=()=>{if(attend.N)return;attend.N=1;$('encore').disabled=true;geste('N',1);vib(25)};
/* le prix tapé part aussi avant d'être validé : si le temps s'arrête, c'est lui qui compte */
let brouillon=0;const N=pave('p_pave','p_aff','p_ok',6,v=>{clearTimeout(brouillon);if(v>=1)brouillon=setTimeout(()=>{if(S&&S.ph==='prix'&&!S.ok&&!attend.M)geste('M',[v,0])},500)},true);
$('p_ok').onclick=()=>{if(!S||S.ph!=='prix'||S.ok||attend.M||!N.v)return;clearTimeout(brouillon);attend.M=1;geste('M',[N.v,1]);vib([30,30,60]);P.prix(S)};
const C={cible:0,lo:0,hi:0,ne:0,ok:false},K=pave('k_pave','k_aff','k_ok',4);
function sens(t,c){const e=$('k_sens');tx(e,t);e.className=c;void e.offsetWidth;e.classList.add('neuf')}
$('k_ok').onclick=()=>{const v=K.v;if(!S||S.ph!=='course'||C.ok||!v)return;C.ne++;geste('T',v);
  if(v===C.cible){C.ok=true;K.bloque=true;sens('Trouvé ! '+eur(v),'oui');tx('k_borne','En '+C.ne+(C.ne>1?' essais':' essai')+'. Regarde l’écran.');vib([60,40,60,40,220])}
  else{if(v<C.cible){C.lo=Math.max(C.lo,v);sens(eur(v)+' ? Plus cher ▲','haut');vib(45)}else{C.hi=Math.min(C.hi,v);sens(eur(v)+' ? Moins cher ▼','bas');vib([25,40,25])}tx('k_borne','Plus de '+eur(C.lo)+', moins de '+eur(C.hi))}
  K.met('')};
const E={a:[-1,-1,-1,-1],sel:-1,
  fait:()=>!!(S&&(S.ok||attend.E)),
  prix(i){if(E.fait())return;const j=E.a.indexOf(i);if(j>=0){E.a[j]=-1;E.sel=i;E.part()}else E.sel=E.sel===i?-1:i;vib(12);E.peint()},
  objet(j){if(E.fait())return;if(E.sel>=0){const d=E.a.indexOf(E.sel);if(d>=0)E.a[d]=-1;E.a[j]=E.sel;E.sel=-1;vib(20)}else if(E.a[j]>=0){E.sel=E.a[j];E.a[j]=-1;vib(12)}else{message('Touche d’abord un prix');return}
    /* plus qu'une étiquette : elle est déjà en main */
    const L=[0,1,2,3].filter(i=>!E.a.includes(i));if(L.length===1&&E.sel<0)E.sel=L[0];E.part();E.peint()},
  part(){geste('E',[E.a.slice(),0])},
  peint(){if(!S||S.ph!=='etiq')return;const f=E.fait(),plein=E.a.every(x=>x>=0);$('etiq').classList.toggle('fini',f);[...$('e_p').children].forEach((b,i)=>{b.classList.toggle('pris',E.a.includes(i));b.classList.toggle('choisi',E.sel===i)});
    [...$('e_o').children].forEach((b,j)=>{const x=E.a[j];b.classList.toggle('mis',x>=0);tx(b.lastChild,x>=0?eurC(S.P[x]):'?')});
    $('e_ok').disabled=!plein||f;$('e_ok').classList.toggle('fait',f);tx('e_ok',f?'C’est rangé !':'Je valide');tx('e_ti',f?'Regarde l’écran.':E.sel>=0?'À quel produit va ce prix ?':plein?'Tout est rangé : valide !':'Touche un prix, puis son produit')}};
$('e_ok').onclick=()=>{if(!S||S.ph!=='etiq'||E.fait()||!E.a.every(x=>x>=0))return;attend.E=1;geste('E',[E.a.slice(),1]);vib([30,30,60]);E.peint()};
/* le prix qui dégringole : même calcul que sur l'écran */
const arrondi3=v=>{if(v<1000)return Math.max(1,Math.round(v));const m=10**(Math.floor(Math.log10(v))-2);return Math.round(v/m)*m};
const prixB=(m,t)=>arrondi3(m.h*Math.exp(-Math.log(m.h/m.l)*clamp(t/m.D,0,1)));
function soldes(){const m=S;if(!m||m.ph!=='baisse')return;const t=ecr()-m.tb,a=m.ach||attend.B||0,b=$('achat'),set=(d,f,x,p,fige)=>{if(b.disabled!==d)b.disabled=d;b.classList.toggle('fait',f);tx(b,f?'Acheté !':'J’achète !');tx('b_tx',x);tx('b_prix',eur(p));$('b_prix').classList.toggle('fige',fige)};
  if(a)set(true,true,'Affaire conclue. Regarde l’écran : bonne affaire ou arnaque ?',a,true);
  else if(t<0)set(true,false,t>-5?'Le prix baisse dans '+Math.ceil(-t)+'…':'Le prix va dégringoler…',m.h,false);
  else if(t<=m.D&&!m.fini)set(false,false,'Achète dès qu’il passe sous le vrai prix !',prixB(m,t),false);
  else set(true,false,'Trop tard : la boutique a baissé le rideau.',prixB(m,m.D),true)}
$('achat').onpointerdown=e=>{e.preventDefault();const m=S;if(!m||m.ph!=='baisse'||m.ach||attend.B||m.fini)return;const T=ecr(),t=T-m.tb;if(t<-.15||t>m.D+.4)return;attend.B=prixB(m,t);geste('B',+T.toFixed(3));vib([40,30,140]);soldes()};

/* ---------- à chaque image ---------- */
function boucle(){const t=reel();if(S&&S.re!==undefined){const r=finT-t,k=clamp(r/duree,0,1);for(const b of document.querySelectorAll('.ecran.on .barre')){b.firstChild.style.transform='scaleX('+k+')';b.classList.toggle('fin',r<5)}}
  if(S&&S.ph==='baisse')soldes();envoie();if(vu&&t-vu>7&&ok)etat('L’écran ne répond plus. On l’attend…');requestAnimationFrame(boucle)}
boucle();setInterval(()=>{if(document.hidden)envoie()},900);
window.__manette={moi,recoit,get S(){return S},get off(){return off},get page(){return page},geste,file,N,K,C,E,ecr,prixB,dbg:()=>({page,attend,off,mes})};
}
