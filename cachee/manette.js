/* Le téléphone de « L'image cachée » : le buzzer d'un joueur, ses six réponses quand il a la main, et ses paris sur les autres.
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie des gestes numérotés et les répète jusqu'à ce que l'écran confirme.
   Pour le buzzer, il cale son horloge sur celle de l'écran et envoie l'heure exacte de l'appui : un relais lent ne fait pas perdre la main.
   La cagnotte qui fond est calculée ici entre deux nouvelles de l'écran, avec la même horloge. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Lynx','Faucon','Zoom','Pixel','Flash','Objectif','Déclic','Focale','Loupe','Cadreur'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},nb=n=>(n<0?'−':'')+Math.abs(+n).toLocaleString('fr-FR'),signe=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('fr-FR');
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},tx=(i,x)=>{const e=typeof i==='string'?$(i):i;if(e.textContent!==x)e.textContent=x};
const SVG={oui:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 21l9 9L33 10"/></svg>',non:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 9l22 22M31 9 9 31"/></svg>',rien:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 20h22"/></svg>'};
$('nom').value=moi.n;const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]==='#3a3a40'?'#7d8496':COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
let page='accueil';function montre(id){$('tete').classList.toggle('on',id!=='accueil');if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());
let msgT=0;function message(t,mal){const e=$('msg');e.textContent=t;e.className='on'+(mal?' mal':'');clearTimeout(msgT);msgT=setTimeout(()=>e.className='',2400)}
async function eveil(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],S=null,off=null,mes=[];
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);tx('t_n',moi.n);eveil();montre('att');connecte(pref,0)};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&S.ph==='jeu';if(!force&&t-der<(file.length?.35:vif?.5:1))return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,t:+t.toFixed(3),x:file}),{qos:0})}
function geste(a,b){file.push([++na,S?S.k:0,a,b]);if(file.length>20)file.shift();envoie(true)}
const etat=t=>tx('etat',t);
/* l'horloge de l'écran : on garde la mesure faite avec l'aller-retour le plus court */
function cale(m,t){if(!m.ec||m.ec>t)return;const r=Math.max(0,t-m.ec-m.eh);mes.push([r,m.e+r/2-t]);if(mes.length>14)mes.shift();off=mes.reduce((a,b)=>b[0]<a[0]?b:a)[1]}

/* ---------- ce que dit l'écran ---------- */
let fbVu=-1,finT=0,duree=1,cle='',recu=0;
let attend={};   // ce qu'on vient de toucher, affiché sans attendre la réponse de l'écran
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=recu=t;etat('');
  cale(m,t);if(m.ack)file=file.filter(f=>f[0]>m.ack);if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  if(m.ac)document.documentElement.style.setProperty('--a',m.ac);tx('t_n',moi.n);if(m.sc!==undefined){tx('t_s',m.ph==='att'?'':nb(m.sc));tx('t_r',m.ph==='att'||m.nj<2?'':m.rg===1?'1er':m.rg+'e')}
  const av=S;S=m;if(fbVu<0)fbVu=m.fb|0;else if(m.fb>fbVu){fbVu=m.fb;if(m.ft==='faux'){message('Raté\u00a0! −'+m.fx+' points',true);vib([200,80,200])}else if(m.ft==='main')vib([40,30,140]);else if(m.ft==='pari'){message('Pari gagné\u00a0! +50 points');vib([30,40,60])}}
  if(m.re!==undefined){finT=t+m.re;duree=m.D||duree}
  const neuf=!av||av.k!==m.k||av.ph!==m.ph;if(neuf){cle='';attend={}}
  for(const b of document.querySelectorAll('[data-suite]')){b.hidden=!m.su;if(m.su){const f=m.sv||attend.S;b.disabled=!!f;b.classList.toggle('fait',!!f);tx(b,f?(m.nl>1?m.ns+' sur '+m.nl:'C’est parti'):'Suite')}}
  (P[m.ph]||P.clap)(m,neuf,t)}
/* la cagnotte à l'instant : l'écran donne sa valeur et sa vitesse, le téléphone prolonge */
function cagnotte(){const m=S;if(!m||m.ph!=='jeu')return;const enJeu=m.st==='m'||m.st==='a'||m.st==='f'&&m.pm;let v=enJeu?m.pm:m.po;
  if(!enJeu&&m.pv){const dt=off===null?reel()-recu:reel()+off-m.e;v=clamp(Math.round((m.po-m.pv*Math.max(0,dt))/10)*10,100,1000)}
  tx('j_v',nb(m.x2?v*2:v));tx('j_e',m.st==='f'?'':'Erreur\u00a0: −'+nb(m.x2?v:Math.round(v/20)*10));tx('j_l',enJeu?(m.st==='a'?m.qui+' joue':'Tu joues'):m.x2?'Cagnotte doublée':'Cagnotte');$('j_pot').classList.toggle('jeu',!!enJeu)}
const P={
att(m){montre('att');tx('a_ti','Bienvenue, '+moi.n+' !');const f=attend.P??m.pr;if(attend.P===m.pr)delete attend.P;$('pret').hidden=false;$('pret').classList.toggle('fait',!!f);tx('pret',f?'Prêt\u00a0!':'Je suis prêt');
  tx('a_tx',m.d?'La partie commence dans '+Math.ceil(m.d)+' s.':m.np<2?'Touche «\u00a0Je suis prêt\u00a0» pour jouer seul, ou attends les autres.':m.npr+' sur '+m.np+' sont prêts. On démarre quand tout le monde l’est.');
  $('a_r').hidden=false;$('regl').hidden=false;[...$('regl').children].forEach((b,i)=>{const x=['Départ','Partie','Photos'][i];if(b.dataset.v!==m.R[i]){b.dataset.v=m.R[i];b.replaceChildren(el('small','',x),document.createTextNode(m.R[i]))}})},
clap(m,neuf){montre('clap');tx('c_ti',m.ti||'');tx('c_tx',m.tx||'');tx('c_gr',m.gros||'');$('c_gr').hidden=!m.gros;if(neuf&&m.vib)vib([400,60,200])},
jeu(m,neuf){montre('jeu');const st=m.st,main=st==='m',pari=st==='a';tx('j_i','Photo '+m.i+' sur '+m.tot);$('j_x2').hidden=!m.x2;
  if(st!=='e')delete attend.B;else if(attend.B&&reel()-attend.B>2.5)delete attend.B;
  $('buzzer').hidden=main||pari;$('j_o').hidden=!main;$('j_p').hidden=!pari;
  $('buzzer').classList.toggle('mort',st==='x'||st==='w'||st==='f');$('buzzer').classList.toggle('bas',!!attend.B);
  if(!main){delete attend.O;delete attend.J}
  if(main){const c=JSON.stringify([m.k,m.o]);if(c!==cle){cle=c;$('j_z').replaceChildren(...m.o.map(([i,r],n)=>{const b=el('button','rep');b.type='button';b.dataset.i=i;b.append(el('b','','ABCDEF'[n]),el('span','',r));
        b.onclick=()=>{if(!S||S.ph!=='jeu'||S.st!=='m'||S.rp>=0||attend.O!==undefined||reel()>finT+.4)return;attend.O=i;geste('O',i);vib(30);P.jeu(S)};return b}))}
    const mien=m.rp>=0?m.rp:attend.O??-1;$('j_z').classList.toggle('fini',mien>=0);for(const b of $('j_z').children)b.classList.toggle('mien',+b.dataset.i===mien);
    $('joker').hidden=!m.jk||mien>=0||!!attend.J;tx('j_q',mien>=0?'C’est noté. Suspense…':'Qu’est-ce que c’est\u00a0?');tx('j_t','')}
  else if(pari){const x=attend.Y??m.pa;if(attend.Y===m.pa)delete attend.Y;tx('p_ti',m.qui+' a la main. Tu y crois\u00a0?');$('p_o').classList.toggle('mien',x===1);$('p_o').classList.toggle('moins',x===0);$('p_n').classList.toggle('mien',x===0);$('p_n').classList.toggle('moins',x===1);tx('j_t',m.hj?'Tu es hors jeu sur cette photo, mais tu peux parier.':'')}
  else tx('j_t',st==='x'?'Hors jeu sur cette photo.'+(m.fa.length?' Ce n’est pas\u00a0: '+m.fa.join(', ')+'.':''):st==='f'?(m.dit?'Tu as dit «\u00a0'+m.dit+'\u00a0». Réponse à la fin de la photo.':m.pm?'Trop tard pour répondre. Résultat à la fin de la photo.':'Trop tard pour cette photo.'):st==='w'?'Prépare ton doigt…':attend.B?'Buzz\u00a0! On regarde qui était le premier…':m.fa.length?'Ce n’est pas\u00a0: '+m.fa.join(', ')+'.':m.x2?'Une seule réponse pour cette photo\u00a0: choisis bien ton moment.':'Buzze dès que tu sais\u00a0!');
  cagnotte()},
rep(m,neuf){montre('rep');const e=$('rep'),o=m.ok;e.className='ecran centre avec on '+(o===1?'oui':o===0?'non':'');const ic=o===1?SVG.oui:o===0?SVG.non:SVG.rien;if($('r_ic').dataset.o!==String(o)){$('r_ic').dataset.o=o;$('r_ic').innerHTML=ic}
  tx('r_ti',o===1?'Bien vu\u00a0!':o===0?'Raté\u00a0!':'C’était…');tx('r_br',m.br);tx('r_g',m.gain?signe(m.gain)+' points':'');tx('r_tx',m.pg?'Pari gagné\u00a0: +'+m.pg+' points.':'');const c=m.k+'/'+o;if(c!==cle){cle=c;if(o===1)vib([40,40,90]);else if(o===0)vib(220)}},
fin(m){montre('fin');tx('f_gr',m.gros||'');tx('f_ti',m.ti);tx('f_tx',m.tx||'');const g=$('gage');g.hidden=!m.gage;if(m.gage&&g.dataset.g!==m.gage[0]){g.dataset.g=m.gage[0];g.replaceChildren(el('b','','Ton gage\u00a0: '+m.gage[0]),document.createTextNode(m.gage[1]));vib([300,80,300])}}};
/* ---------- boutons ---------- */
$('pret').onclick=()=>{attend.P=(attend.P??S?.pr)?0:1;geste('P',attend.P);vib(25);if(S&&S.ph==='att')P.att(S)};
for(const b of $('regl').children)b.onclick=()=>geste('R',b.dataset.r);
for(const b of document.querySelectorAll('[data-suite]'))b.onclick=()=>{attend.S=1;geste('S',1);b.disabled=true;b.classList.add('fait');vib(20)};
$('encore').onclick=()=>{geste('N',1);vib(30)};
$('buzzer').onpointerdown=e=>{e.preventDefault();if(!S||S.ph!=='jeu'||S.st!=='e'||attend.B)return;const t=reel()+(off??0);attend.B=reel();$('buzzer').classList.add('bas');vib(90);geste('B',off===null?0:+t.toFixed(3));tx('j_t','Buzz\u00a0!')};
$('buzzer').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')$('buzzer').onpointerdown(e)});
$('joker').onclick=()=>{if(!S||S.ph!=='jeu'||S.st!=='m'||!S.jk||attend.J)return;attend.J=1;$('joker').hidden=true;geste('J',1);vib(40)};
$('p_o').onclick=()=>parie(1);$('p_n').onclick=()=>parie(0);function parie(v){if(!S||S.ph!=='jeu'||S.st!=='a')return;attend.Y=v;geste('Y',v);vib(25);P.jeu(S)}
/* ---------- à chaque image ---------- */
function boucle(){const t=reel();if(S&&S.ph==='jeu'){if(S.st==='m'){const r=finT-t,k=clamp(r/duree,0,1);for(const b of document.querySelectorAll('.ecran.on .barre')){b.firstChild.style.transform='scaleX('+k+')';b.classList.toggle('fin',r<3)}}cagnotte()}
  envoie();if(vu&&t-vu>7&&ok)etat('L’écran ne répond plus. On l’attend…');requestAnimationFrame(boucle)}
boucle();setInterval(()=>{if(document.hidden)envoie()},900);
window.__manette={moi,recoit,get S(){return S},get off(){return off},geste,file,dbg:()=>({page,attend,off,mes})};
}
