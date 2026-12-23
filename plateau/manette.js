/* Le téléphone du « grand plateau » : le pupitre d'un candidat (réponses, buzzer, vrai ou faux, nombre, mise, camp de la finale).
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie des gestes numérotés et les répète jusqu'à ce que l'écran confirme.
   Pour le buzzer, il cale son horloge sur celle de l'écran et envoie l'heure exacte de l'appui : un relais lent ne fait pas perdre la main.
   La photo part en direct vers l'écran (WebRTC), jamais par les relais publics. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Vedette','Jackpot','Bonus','Champion','Télécran','Buzzer','Paillette','Micro','Zappeur','Cador'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},nb=n=>(+n).toLocaleString('fr-FR',{maximumFractionDigits:2}),signe=n=>(n>0?'+':n<0?'−':'')+nb(Math.abs(n));
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},tx=(i,x)=>{const e=typeof i==='string'?$(i):i;if(e.textContent!==x)e.textContent=x};
$('nom').value=moi.n;const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]==='#3a3a40'?'#7d8496':COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
let page='accueil';function montre(id){$('tete').classList.toggle('on',id!=='accueil');if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());
let msgT=0;function message(t,mal){const e=$('msg');e.textContent=t;e.className='on'+(mal?' mal':'');clearTimeout(msgT);msgT=setTimeout(()=>e.className='',2200)}
async function eveil(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});

/* ---------- la photo ---------- */
let photo=null,rtc=null,essaisP=0,derP=-99;
$('fichier').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const u=URL.createObjectURL(f),im=new Image();await new Promise((o,n)=>{im.onload=o;im.onerror=n;im.src=u});const s=Math.min(im.naturalWidth,im.naturalHeight),k=document.createElement('canvas');k.width=k.height=320;k.getContext('2d').drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)*.4,s,s,0,0,320,320);URL.revokeObjectURL(u);
  photo=await new Promise(r=>k.toBlob(r,'image/jpeg',.8));const v='url('+k.toDataURL('image/jpeg',.7)+')';$('photo').style.backgroundImage=v;$('photo').classList.add('ok');$('t_c').style.backgroundImage=v;essaisP=0;tx('p_txt','Belle tête d’affiche. Touche la photo pour la refaire.')}catch(x){tx('p_txt','Cette image ne passe pas. Essaie une autre photo, ou joue sans.')}};
async function envoiePhoto(){const t=reel();if(!photo||!directPossible||rtc||essaisP>=3||t-derP<9)return;derP=t;essaisP++;try{const o=await directAppelle(),dc=o.pc.createDataChannel('photo');rtc={pc:o.pc,sdp:o.sdp,fait:false,t};dc.binaryType='arraybuffer';
    dc.onopen=async()=>{const b=new Uint8Array(await photo.arrayBuffer());dc.send(String(b.length));for(let i=0;i<b.length;i+=12000){while(dc.bufferedAmount>200000)await new Promise(r=>setTimeout(r,30));dc.send(b.slice(i,i+12000))}};envoie(true)}catch(e){rtc=null}}
function finPhoto(rate){if(!rtc)return;const r=rtc;rtc=null;setTimeout(()=>{try{r.pc.close()}catch(e){}},rate?0:800);if(rate&&essaisP>=3)message('Photo non transmise : ta couleur te représentera.')}

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],S=null,off=null,mes=[];
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);tx('t_n',moi.n);eveil();montre('att');connecte(pref,0)};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&(S.ph==='buzz'||S.ph==='vf');if(!force&&t-der<(file.length?.35:vif?.5:1))return;der=t;const m={id:moi.id,n:moi.n,c:moi.c,t:+t.toFixed(3),x:file};if(rtc&&!rtc.rep)m.sdp=rtc.sdp;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify(m),{qos:0})}
function geste(a,b){file.push([++na,S?S.k:0,a,b]);if(file.length>20)file.shift();envoie(true)}
const etat=t=>tx('etat',t);
/* l'horloge de l'écran : on garde la mesure faite avec l'aller-retour le plus court */
function cale(m,t){if(!m.ec||m.ec>t)return;const r=Math.max(0,t-m.ec-m.eh);mes.push([r,m.e+r/2-t]);if(mes.length>14)mes.shift();off=mes.reduce((a,b)=>b[0]<a[0]?b:a)[1]}

/* ---------- ce que dit l'écran ---------- */
let fbVu=-1,finT=0,duree=1,cle='',tClap=0;
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');if(m.ph==='rtc'){if(rtc&&!rtc.rep&&typeof m.sdp==='string'){rtc.rep=true;rtc.pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>finPhoto(true))}return}
  cale(m,t);if(m.ack)file=file.filter(f=>f[0]>m.ack);if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  if(m.ac)document.documentElement.style.setProperty('--a',m.ac);tx('t_n',moi.n);if(m.sc!==undefined){tx('t_s',m.ph==='att'?'':nb(m.sc));tx('t_r',m.ph==='att'||m.nj<2?'':m.rg===1?'1er':m.rg+'e')}
  if(m.im)finPhoto();else if(photo){if(!rtc)envoiePhoto();else if(t-rtc.t>11)finPhoto(true)}
  const av=S;S=m;if(fbVu<0)fbVu=m.fb|0;else if(m.fb>fbVu){fbVu=m.fb;if(m.ft==='gel'){message(m.fx+' a givré ton écran : frotte !',true);vib([60,40,60,40,200])}else if(m.ft==='faux'){message('Raté ! −50 points',true);vib([200,80,200])}else if(m.ft==='main'){vib([40,30,140])}else if(m.ft==='joker')vib(40)}
  if(m.re!==undefined){finT=t+m.re;duree=m.D||duree}
  const neuf=!av||av.k!==m.k||av.ph!==m.ph;if(neuf){cle='';attend={}}
  for(const b of document.querySelectorAll('[data-suite]')){b.hidden=!m.su;if(m.su){const f=m.sv||attend.S;b.disabled=!!f;b.classList.toggle('fait',!!f);tx(b,f?(m.nl>1?m.ns+' sur '+m.nl:'C’est parti'):'Suite')}}
  (P[m.ph]||P.clap)(m,neuf,t)}
let attend={};   // ce qu'on vient de toucher, affiché sans attendre la réponse de l'écran
const P={
att(m,neuf){montre('att');tx('a_ti','Bienvenue, '+moi.n+' !');const f=attend.P??m.pr;if(attend.P===m.pr)delete attend.P;$('pret').hidden=false;$('pret').classList.toggle('fait',!!f);tx('pret',f?'Prêt !':'Je suis prêt');
  tx('a_tx',m.d?'L’émission commence dans '+Math.ceil(m.d)+' s.':m.np<2?'Touche « Je suis prêt » pour jouer seul, ou attends les autres.':m.npr+' sur '+m.np+' sont prêts. On démarre quand tout le monde l’est.');
  $('regl').hidden=false;[...$('regl').children].forEach((b,i)=>{const x=['Départ','Émission','Questions'][i];if(b.dataset.v!==m.R[i]){b.dataset.v=m.R[i];b.replaceChildren(el('small','',x),document.createTextNode(m.R[i]))}});for(const b of $('att').querySelectorAll('[data-clap]'))b.hidden=false},
clap(m,neuf){montre('clap');tx('c_ti',m.ti||'');tx('c_tx',m.tx||'');tx('c_gr',m.gros||(m.n?(m.n===6?'Finale':'Manche '+m.n):''));$('c_gr').hidden=!$('c_gr').textContent;if(neuf&&m.vib)vib([400,60,200])},
qcm(m,neuf){montre('qcm');const c=JSON.stringify([m.k,m.r,m.duel]);if(c!==cle){cle=c;tx('q_q',m.q);const z=$('q_z');z.querySelectorAll('.rep').forEach(e=>e.remove());z.classList.toggle('court',m.r.every(x=>x.length<=17)&&innerHeight>innerWidth);
    m.r.forEach((r,i)=>{const b=el('button','rep');b.type='button';b.append(el('b','','ABCD'[i]),el('span','',r),el('em'));b.onclick=()=>{if(S.ph!=='qcm'||S.mi>=0||attend.Q!==undefined||S.el.includes(i)||givre.on||reel()>finT+.4)return;attend.Q=i;geste('Q',i);vib(25);P.qcm(S)};z.append(b)});vib(30)}
  const mien=m.mi>=0?m.mi:attend.Q??-1;$('q_z').classList.toggle('fini',mien>=0);[...$('q_z').querySelectorAll('.rep')].forEach((b,i)=>{b.classList.toggle('mien',i===mien);b.classList.toggle('non',m.el.includes(i));tx(b.lastChild,m.vu&&m.vu[i]?'×'+m.vu[i]:'')});
  tx('q_i',m.duel?(m.fin?'C’est ta cuve qui est en jeu !':'Tu pousses pour '+(m.cn[m.camp]||'…')):m.mise!==undefined?'Ta mise : '+nb(m.mise)+' points':m.dbl?'Question double !':mien>=0?'C’est noté. Suspense…':m.th);
  $('q_p').hidden=!m.duel;if(m.duel)[...$('q_p').children].forEach((d,i)=>{d.style.setProperty('--p',m.pr[i]/100);d.classList.toggle('moi',m.camp===i);tx(d.children[0],m.cn[i]);tx(d.children[1],Math.min(100,m.pr[i])+' %')});
  $('q_j').hidden=!!m.duel||mien>=0;if(m.jk)for(const b of $('q_j').children){const j=b.dataset.j;b.hidden=m.jk[j]===undefined;b.disabled=!m.jk[j]||!!m.jo||!!attend.J;b.classList.toggle('actif',m.jo===j)}
  const g=!!m.gel&&!attend.D;if(g!==givre.on)givre.met(g)},
rep(m,neuf){montre('rep');const e=$('rep'),o=m.ok;e.className='ecran centre avec on '+(o===-1?'sus':o===1?'oui':o===0?'non':'');tx('r_ic',o===-1?'?':o===1?'✓':o===0?'✗':'–');tx('r_ti',o===-1?'Et la réponse est…':o===1?'Bien joué !':o===0?'Perdu !':m.gain===undefined?'':'Pas cette fois');tx('r_g',o===-1||m.duel&&!m.gain||m.gain===null||m.gain===undefined?'':m.gain?signe(m.gain)+' points':'');
  tx('r_tx',o===-1?(m.mien?'Tu as dit '+m.mien+'.':'Regarde l’écran.'):m.tx||(m.br?'C’était : '+m.br+'.'+(m.mien?' Tu as dit '+m.mien+'.':''):''));const c=m.k+'/'+o;if(c!==cle){cle=c;if(o===1)vib([40,40,90]);else if(o===0)vib(220)}},
buzz(m,neuf){montre('buzz');const st=m.st,moiQ=st==='m',c=[m.k,m.ind.length,moiQ,m.pr&&m.pr.length].join();if(c!==cle){cle=c;const z=$('b_i');z.replaceChildren();if(moiQ){tx('b_t','');const b0=el('div','barre');b0.append(el('i'));z.append(b0);const q=el('p','titre','Alors, c’est qui, c’est quoi ?');q.style.cssText='font-size:23px;text-align:center;margin:0 auto';z.append(q);
        m.pr.forEach((r,i)=>{const b=el('button','rep');b.type='button';b.append(el('b','','ABCDEF'[i]),el('span','',r));b.onclick=()=>{if(attend.O!==undefined)return;attend.O=i;b.classList.add('mien');geste('O',i);vib(30)};z.append(b)})}
      else{delete attend.O;m.ind.forEach(x=>z.append(el('div','',x)));if(st==='e'&&m.ind.length)vib(20)}}
  if(st!=='e')delete attend.B;$('buzzer').hidden=moiQ;$('buzzer').classList.toggle('mort',st==='x'||st==='a');$('buzzer').classList.toggle('bas',!!attend.B);if(!moiQ)tx('b_t',st==='x'?'Hors jeu sur cette énigme.':st==='a'?m.qui+' a la main !':attend.B?'Buzz ! On regarde qui était premier…':m.ind.length?'Pour '+m.v+' points':'Prépare ton doigt…')},
vf(m,neuf,t){montre('vf');if(neuf){vf.i=m.vi;vf.L={};vf.pt=0;vf.se=0;vf.v=-1}for(const[i,v,x]of m.L)vf.L[i]=[v,x];if(m.vi>vf.i)vf.i=m.vi;vf.montre()},
nb(m,neuf){montre('nb');const s=$('n_s'),an=m.u==='an';if(neuf||cle!==String(m.k)){cle=String(m.k);tx('n_q',m.q);N.n=Math.round((m.b-m.a)/m.pas);s.min=0;s.max=N.n;s.step=1;const i=m.mi!==null&&m.mi!==undefined?Math.round((m.mi-m.a)/m.pas):Math.round(N.n*(.25+Math.random()*.5));s.value=i;N.touche=false;tx('n_u',an?'':m.u);N.aff();vib(30)}
  const f=m.ok||attend.M;$('n_ok').disabled=!!f;$('n_ok').classList.toggle('fait',!!f);s.disabled=!!f;tx('n_ok',f?'Validé':'Valider')},
mise(m,neuf){montre('mise');tx('m_th',m.th);const c=JSON.stringify([m.k,m.ch]);if(c!==cle){cle=c;$('m_j').replaceChildren(...m.ch.map((v,i)=>{const b=el('button');b.type='button';b.append(document.createTextNode(i===3?'Tout !':i?nb(v):'Rien'),el('small','',i===3?nb(v)+' points':i?'points':'je regarde'));b.onclick=()=>{attend.G=i;geste('G',i);vib(i===3?[40,40,120]:25);P.mise(S)};return b}));vib(30)}
  const x=attend.G??m.mi;[...$('m_j').children].forEach((b,i)=>b.classList.toggle('mien',i===x))},
camp(m,neuf){montre('camp');const x=m.fin?m.camp:attend.C??m.camp;if(neuf&&m.fin)vib([60,50,60,50,250]);tx('k_ti',m.fin?'Tu es en finale !':'Qui va gagner ?');tx('k_tx',m.fin?'Une bonne réponse fait monter la cuve d’en face. À 100 %, elle explose.':'Choisis ton camp. Tes bonnes réponses pousseront la cuve d’en face.');
  for(const i of[0,1]){const b=$('k_'+i);if(b.dataset.n!==m.cn[i]){b.dataset.n=m.cn[i];b.replaceChildren(document.createTextNode(m.cn[i]),el('small','',i?'cuve de droite':'cuve de gauche'))}b.classList.toggle('mien',x===i);b.classList.toggle('moins',x>=0&&x!==i);b.disabled=!!m.fin}for(const b of $('camp').querySelectorAll('[data-suite]'))b.hidden=!m.fin},
fin(m){montre('fin');tx('f_gr',m.gros||'');tx('f_ti',m.ti);tx('f_tx',m.tx||'');const g=$('gage');g.hidden=!m.gage;if(m.gage&&g.dataset.g!==m.gage[0]){g.dataset.g=m.gage[0];g.replaceChildren(el('b','','Ton gage : '+m.gage[0]),document.createTextNode(m.gage[1]));vib([300,80,300])}}};
/* ---------- boutons ---------- */
$('pret').onclick=()=>{attend.P=(attend.P??S?.pr)?0:1;geste('P',attend.P);vib(25);if(S&&S.ph==='att')P.att(S)};
for(const b of $('regl').children)b.onclick=()=>geste('R',b.dataset.r);
for(const b of document.querySelectorAll('[data-suite]'))b.onclick=()=>{attend.S=1;geste('S',1);b.disabled=true;b.classList.add('fait');vib(20)};
for(const b of document.querySelectorAll('[data-clap]'))b.onpointerdown=()=>{const t=reel();if(t-tClap<.09)return;tClap=t;vib(12);geste('A',1)};
$('encore').onclick=()=>{geste('N',1);vib(30)};
for(const b of $('q_j').children)b.onclick=()=>{if(!S||S.ph!=='qcm'||S.jo||attend.J)return;attend.J=1;geste('J',b.dataset.j)};
$('buzzer').onpointerdown=e=>{e.preventDefault();if(!S||S.ph!=='buzz'||S.st!=='e'||attend.B)return;const t=reel()+(off??0);attend.B=1;$('buzzer').classList.add('bas');vib(90);geste('B',off===null?0:+t.toFixed(3));tx('b_t','Buzz !')};
$('buzzer').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')$('buzzer').onpointerdown(e)});
$('k_0').onclick=()=>campe(0);$('k_1').onclick=()=>campe(1);function campe(i){if(!S||S.ph!=='camp'||S.fin)return;attend.C=i;geste('C',i);vib(30);P.camp(S)}
/* vrai ou faux : la correction est immédiate, sans attendre l'écran */
const vf={i:0,L:{},pt:0,se:0,v:-1,montre(){const q=this.L[this.i],f=reel()>finT;tx($('v_c').lastChild,f?'Terminé !':q?q[1]:'…');tx($('v_c').firstChild,this.pt+' points'+(this.se>=5?' · série de '+this.se:''))},
  rep(v){const q=this.L[this.i];if(!q||reel()>finT||S.ph!=='vf')return;const b=q[0]===v;geste('V',[this.i,v]);this.i++;if(b){this.se++;this.pt+=this.se>=5?30:20}else{this.se=0;this.pt=Math.max(0,this.pt-10)}const c=$('v_c');c.className=b?'oui':'non';clearTimeout(this.t);this.t=setTimeout(()=>c.className='',170);vib(b?15:[70,30,70]);this.montre()}};
$('v_v').onpointerdown=e=>{e.preventDefault();vf.rep(1)};$('v_f').onpointerdown=e=>{e.preventDefault();vf.rep(0)};
/* nombre : la molette, les petits pas, la validation */
const N={n:1,touche:false,t:0,val(){const v=S.a+$('n_s').value*S.pas;return S.pas<1?+v.toFixed(2):v},aff(){tx('n_v',S.u==='an'?String(this.val()):nb(this.val()))},bouge(){this.touche=true;this.aff();clearTimeout(this.t);this.t=setTimeout(()=>{if(S.ph==='nb'&&!attend.M)geste('M',[this.val(),0])},220)}};
$('n_s').oninput=()=>N.bouge();for(const b of document.querySelectorAll('.pm button')){let t=0;const f=()=>{if($('n_s').disabled)return;$('n_s').value=clamp(+$('n_s').value+ +b.dataset.p,0,N.n);N.bouge()},stop=()=>clearInterval(t);b.onpointerdown=()=>{f();vib(10);stop();t=setTimeout(()=>{t=setInterval(f,70)},380)};for(const e of['pointerup','pointerleave','pointercancel'])b.addEventListener(e,()=>{clearTimeout(t);clearInterval(t)})}
$('n_ok').onclick=()=>{clearTimeout(N.t);attend.M=1;geste('M',[N.val(),1]);vib([30,30,60]);P.nb(S)};
/* le givre : à frotter du doigt */
const givre={on:false,cv:null,met(o){this.on=o;if(!o){if(this.cv){this.cv.remove();this.cv=null}return}const z=$('q_z'),k=el('canvas');k.id='givre';z.append(k);this.cv=k;const r=k.getBoundingClientRect(),w=k.width=Math.max(2,r.width|0),H=k.height=Math.max(2,r.height|0),x=k.getContext('2d'),d=x.createLinearGradient(0,0,w,H);d.addColorStop(0,'#dff5ff');d.addColorStop(.5,'#a9dcf5');d.addColorStop(1,'#e9f9ff');x.fillStyle=d;x.fillRect(0,0,w,H);x.strokeStyle='rgba(255,255,255,.85)';x.lineCap='round';
    const br=(a,b,an,l,n)=>{if(n<0||l<4)return;const c=a+Math.cos(an)*l,e=b+Math.sin(an)*l;x.lineWidth=n*.9+.6;x.beginPath();x.moveTo(a,b);x.lineTo(c,e);x.stroke();for(let i=1;i<4;i++){const q=i/4;br(a+(c-a)*q,b+(e-b)*q,an+1.05,l*.38*(1.2-q),n-1);br(a+(c-a)*q,b+(e-b)*q,an-1.05,l*.38*(1.2-q),n-1)}br(c,e,an+(Math.random()-.5)*.5,l*.7,n-1)};for(let i=0;i<9;i++)br(Math.random()*w,Math.random()*H,Math.random()*6.3,w*.2,3);
    x.fillStyle='#0b4a68';x.font='italic 800 '+Math.min(34,w*.1)+'px Kanit';x.textAlign='center';x.fillText('Givré ! Frotte l’écran',w/2,H/2);x.globalCompositeOperation='destination-out';
    const G=new Set();let px,py;const f=e=>{e.preventDefault();const q=k.getBoundingClientRect(),X=e.clientX-q.left,Y=e.clientY-q.top;if(e.type==='pointerdown'){px=X;py=Y;try{k.setPointerCapture(e.pointerId)}catch(x){}}if(px===undefined)return;x.lineWidth=Math.max(54,w*.19);x.beginPath();x.moveTo(px,py);x.lineTo(X,Y);x.stroke();const n=Math.max(1,Math.hypot(X-px,Y-py)/20|0);for(let i=0;i<=n;i++)G.add((((px+(X-px)*i/n)/w*7)|0)+','+(((py+(Y-py)*i/n)/H*7)|0));px=X;py=Y;if(G.size>=24){attend.D=1;geste('D',1);this.met(false);message('Dégivré !')}};k.onpointerdown=k.onpointermove=f;k.onpointerup=()=>{px=undefined}}};
/* ---------- à chaque image ---------- */
function boucle(){const t=reel();if(S&&S.re!==undefined){const r=finT-t,k=clamp(r/duree,0,1);for(const b of document.querySelectorAll('.ecran.on .barre')){b.firstChild.style.transform='scaleX('+k+')';b.classList.toggle('fin',r<4)}if(S.ph==='vf'&&r<0&&vf.v!==0){vf.v=0;vf.montre()}}
  envoie();if(vu&&t-vu>7&&ok)etat('L’écran ne répond plus. On l’attend…');requestAnimationFrame(boucle)}
boucle();setInterval(()=>{if(document.hidden)envoie()},900);
window.__manette={moi,recoit,get S(){return S},get off(){return off},geste,file,dbg:()=>({page,attend,off,mes,photo:!!photo,rtc:!!rtc,vf:{i:vf.i,q:vf.L[vf.i]}}),givre,photoTest(b){photo=b;essaisP=0;envoiePhoto()}};
}
