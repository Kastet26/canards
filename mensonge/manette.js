/* Le détecteur de mensonges : la page du téléphone. Elle sert de dossier secret, de capteur de pouce, de bouton pour réagir en direct
   et de bulletin de vote. Le capteur est vrai : tant que le pouce appuie, les petits mouvements de la main (accéléromètre) partent
   vers l'écran et dessinent la courbe rouge. Rien sur l'écran du téléphone ne dit aux voisins si l'on ment. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},pl=(n,m)=>n+' '+m+(n>1?'s':'');
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const lie=t=>typo(t).replace(/(\S)-(?=\S)/g,'$1\u2060-\u2060'),el=(t,txt)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=lie(txt);return e},doigt=(c,l=90,col)=>{const s=EMPREINTE.fait(c,l,col),k=el('canvas');k.width=s.width;k.height=s.height;k.getContext('2d').drawImage(s,0,0);return k};
let S=null,vu=0,tRef=0,sec=null,entre=false,plein=false,cle='';
/* ce que j'ai fait à l'étape en cours, affiché tout de suite sans attendre l'écran */
let choisi=null,monVote=null,sur=false,maRep=null,monNb=null,suite=false,demande=false,lance=false;

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n],i)=>{const b=el('button');b.type='button';b.setAttribute('aria-label','Empreinte '+n.toLowerCase());b.append(doigt(i));b.onclick=()=>{moi.c=i;coche()};$('doigts').append(b)});
const coche=()=>[...$('doigts').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur la grande image.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;autorise();$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}else{ferme();leve()}});

/* ---------- relais, puis liaison directe pour le capteur ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;suit()}else{if(m.plein)plein=true;if(m.sec)sec=m.sec;if(m.k)attente.delete(m.k);if(m.sdp&&pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});suit()}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,s:sec?.u||'',...m}),{qos:0})},vif=m=>{const s=JSON.stringify({id:moi.id,...m});if(dc&&dc.readyState==='open')try{dc.send(s);return}catch(e){}if(client&&ok)client.publish(SUJET+code+'/d/'+moi.id,s,{qos:0})};
let dCou=0;const coucou=()=>{if(entre&&now()-dCou>.4){dCou=now();publie('/j/',{})}};
/* une action est répétée jusqu'à l'accusé de réception ; l'écran ne la compte qu'une fois */
function agit(m){const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},t:now(),e:now()+10});publie('/a/',{...m,k})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e)attente.delete(k);else if(now()-a.t>1.2){a.t=now();publie('/a/',a.m)}}if(entre)suit()},250);setInterval(coucou,3000);
let pc=null,dc=null,kSig='',tDirect=-99;
async function direct(){if(typeof directPossible==='undefined'||!directPossible||pc||now()-tDirect<12)return;tDirect=now();try{const r=await directAppelle();kSig=Math.random().toString(36).slice(2,9);pc=r.pc;dc=r.dc;client&&ok&&client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:kSig}),{qos:0});const moiPc=pc;setTimeout(()=>{if(pc===moiPc&&(!dc||dc.readyState!=='open'))coupe()},9000)}catch(e){coupe()}}
function coupe(){try{pc&&pc.close()}catch(e){}pc=dc=null}

/* ---------- le capteur ---------- */
let pouce=false,grav=null,trem=0,file=[],tMvt=-9,dernier=0,acc=0,nAcc=0;const courbe=[];
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x===null)return;tMvt=now();if(!grav)grav=[a.x,a.y,a.z];const d=[a.x,a.y,a.z].map((v,i)=>{grav[i]+=(v-grav[i])*.12;return v-grav[i]}),n=Math.hypot(...d);trem+=(n-trem)*.08;echantillon(d[0]*.6+d[1]*.8)}
function echantillon(v){acc+=v;if(++nAcc<2)return;const q=acc/nAcc;acc=nAcc=0;file.push(q);if(file.length>14)file.shift();courbe.push(q);if(courbe.length>110)courbe.shift()}
/* force du tremblement de 0 à 1 : une main posée reste sous 0,1 ; une main qui s'agite dépasse 0,6 */
const force=()=>clamp(Math.pow(Math.max(0,trem-.05)/1.5,.62),0,1);
const pad=$('pad');let pxy=null;
function pose(e){e.preventDefault();if(!pouce)vib(35);pouce=true;pxy=[e.clientX,e.clientY];try{pad.setPointerCapture(e.pointerId)}catch(_){}pad.classList.add('on');envoieMesure(true)}
function leve(){if(!pouce)return;pouce=false;pad.classList.remove('on');vib([60,40,60]);envoieMesure(true)}
pad.addEventListener('pointerdown',pose);for(const e of['pointerup','pointercancel'])pad.addEventListener(e,leve);pad.addEventListener('contextmenu',e=>e.preventDefault());
pad.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!pouce){e.preventDefault();pouce=true;pad.classList.add('on')}});pad.addEventListener('keyup',leve);
/* sans accéléromètre (ordinateur, autorisation refusée) : les glissements du pouce font la courbe */
pad.addEventListener('pointermove',e=>{if(!pouce||now()-tMvt<1.5||!pxy)return;const d=(e.clientX-pxy[0])*.12;pxy=[e.clientX,e.clientY];trem+=(Math.min(2,Math.abs(d)*2)-trem)*.2;echantillon(clamp(d,-3,3))});
const suisSuspect=()=>S&&S.cur===moi.id&&['appel','recit','choixq','reponse'].includes(S.ph);
function envoieMesure(force_){if(!suisSuspect())return;const t=now(),d=dc&&dc.readyState==='open';if(!force_&&t-dernier<(d?.06:.14))return;dernier=t;if(t-tMvt>1.5&&!pxy)trem*=.9;vif({p:pouce?1:0,h:+(pouce?force():0).toFixed(2),s:file.splice(0,12).map(v=>Math.round(clamp(v*42,-99,99)))})}
setInterval(()=>{if(now()-tMvt>1.5)trem*=.96;envoieMesure()},50);
const tr=$('trace'),tx=tr.getContext('2d');
function dessineTrace(){requestAnimationFrame(dessineTrace);if($('suspect').hidden)return;const w=tr.clientWidth*2,h=tr.clientHeight*2;if(tr.width!==w){tr.width=w;tr.height=h}tx.clearRect(0,0,w,h);tx.strokeStyle='rgba(150,84,60,.25)';tx.lineWidth=1;tx.beginPath();for(let x=0;x<w;x+=20){tx.moveTo(x,0);tx.lineTo(x,h)}tx.stroke();tx.strokeStyle='#8d1b14';tx.lineWidth=4;tx.lineJoin='round';tx.beginPath();for(let i=0;i<110;i++){const v=pouce?courbe[courbe.length-110+i]||0:0,y=h/2+clamp(v*.42,-1,1)*h*.45;i?tx.lineTo(i/109*w,y):tx.moveTo(0,y)}tx.stroke()}dessineTrace();

/* ---------- l'enveloppe ---------- */
const env=$('enveloppe'),ouvreEnv=e=>{e.preventDefault();env.classList.add('vue')},ferme=()=>env.classList.remove('vue');
env.addEventListener('pointerdown',ouvreEnv);for(const e of['pointerup','pointercancel','pointerleave','blur'])env.addEventListener(e,ferme);env.addEventListener('contextmenu',e=>e.preventDefault());env.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')ouvreEnv(e)});env.addEventListener('keyup',ferme);
const RUSES=['Pour semer le doute : hésite sur les dates, puis donne un détail très précis.','Pour semer le doute : ris un peu trop tôt.','Pour semer le doute : garde le meilleur détail pour les questions.','Pour semer le doute : raconte-la comme si tu l’inventais.'];
function remplitEnv(){const d=sec?.d;if(!d)return;const s=SUJETS[d.i],m=d.v===0;const b=$('envIn').children;b[0].textContent=d.v===null?'La machine choisit…':m?'Tu mens':'Tu dis la vérité';b[0].style.color=m?'#8e1c12':'#1f6a37';b[1].textContent=lie(s.t);b[2].textContent=lie(d.v===null?'':m?'Ton idée, ou celle-ci : '+s.m:'Raconte ce qui t’est vraiment arrivé. '+RUSES[d.i%RUSES.length])}

/* ---------- boutons fixes ---------- */
/* sur iPhone, « click » ne part pas quand un autre doigt touche déjà l'écran : tout passe par pointerup */
const touche=(b,f)=>{let bas=null;b.addEventListener('pointerdown',e=>{bas=[e.clientX,e.clientY]});b.addEventListener('pointerup',e=>{if(!bas||b.disabled)return;const d=Math.hypot(e.clientX-bas[0],e.clientY-bas[1]);bas=null;if(d<24)f(e)});b.addEventListener('pointercancel',()=>{bas=null});b.addEventListener('click',e=>{if(e.detail===0&&!b.disabled)f(e)})};
let action=null,autre=null;touche($('action'),()=>{if(action){vib(25);action();suit()}});touche($('autre'),()=>{if(autre){autre();suit()}});
for(const b of document.querySelectorAll('#verite [data-v]'))touche(b,()=>{if(!choisi&&choisi!==0)return;const v=+b.dataset.v;vib([30,40,60]);agit({t:'scelle',i:choisi,v});sec={...sec,d:{i:choisi,v:v===2?null:v}};choisi=null;scrollTo(0,0);suit()});
touche($('retour'),()=>{choisi=null;suit()});
for(const b of document.querySelectorAll('#reac button'))b.addEventListener('pointerdown',e=>{e.preventDefault();vib(20);vif({r:+b.dataset.r});b.animate?.([{transform:'scale(.94)'},{transform:'scale(1)'}],160)});
const envoieVote=()=>agit({t:'vote',v:monVote,sur:sur?1:0});
for(const b of document.querySelectorAll('#vote [data-v]'))touche(b,()=>{monVote=+b.dataset.v;vib(35);envoieVote();suit()});
touche($('double'),()=>{sur=!sur;vib(20);if(monVote!==null)envoieVote();suit()});
for(const b of document.querySelectorAll('#ouinon button'))touche(b,()=>{maRep=+b.dataset.v;vib(30);agit({t:'oui',v:maRep});suit()});

/* ---------- ce que montre le téléphone ---------- */
const joueur=id=>S.jo.find(j=>j[0]===id),nom=id=>joueur(id)?.[1]||'?';
function garnit(id,cleC,fabrique){const d=$(id);if(d.dataset.c===cleC)return;d.dataset.c=cleC;d.replaceChildren(...fabrique())}
function suit(){if(!entre)return;const perdu=!S||now()-vu>7,je=S&&joueur(moi.id),o={ti:'',tx:'',te:false,montre:[],ac:null,au:null,fond:'',ra:null},P=S?.ph;
  /* nouvelle étape : on oublie les gestes de la précédente, on prévient par une vibration */
  const k=S?P+(S.u||'')+(S.qi||0)+(S.si??'')+(S.tr||0)+(S.ver??'')+(S.so??''):'';if(k!==cle){const avant=cle;cle=k;ferme();monVote=null;sur=false;maRep=monNb=null;suite=demande=false;if(P!=='attente'&&P!=='podium')lance=false;if(P==='appel'){choisi=null;if(S.cur===moi.id)vib([200,90,200,90,380])}else if(S&&['vote','sond1','sond2'].includes(P)&&S.cur!==moi.id)vib(80);else if(P==='choixq'&&S.int===moi.id)vib([90,60,90]);else if(P==='verdict'&&S.ver!==null&&S.ver!==undefined)vib(S.cur===moi.id?[400,100,400]:180);if(avant&&!suisSuspect()&&!(P==='bilan'||P==='verdict'))scrollTo(0,0)}
  const suspect=S&&S.cur===moi.id,aPreparer=sec&&sec.o&&sec.o.length&&!sec.d;
  const dossier=()=>{if(choisi!==null){o.ti='Vérité ou mensonge ?';o.tx='Décide en secret. Personne ne doit voir ton écran.';o.montre=['verite'];const s=SUJETS[choisi];garnit('leSujet','s'+choisi,()=>[el('small',s.c),lie(s.t)])}
    else{o.ti='Choisis ton sujet';o.tx='Tu raconteras une histoire dessus, vraie ou inventée.';o.montre=['choix'];garnit('choix',sec.u,()=>sec.o.map(i=>{const b=el('button'),s=SUJETS[i];b.type='button';b.className='sujet';b.append(el('small',s.c),lie(s.t));touche(b,()=>{choisi=i;vib(20);scrollTo(0,0);suit()});return b}));if(sec.r>0)o.au=['D’autres sujets ('+sec.r+')',()=>{agit({t:'sujets'});sec={...sec,r:sec.r-1}}]}};
  if(plein){o.ti='La salle est pleine';o.tx='Douze suspects sont déjà là. Tu entreras dès qu’une place se libère.'}
  else if(perdu){o.ti=S?'L’écran ne répond plus…':'Connexion…';o.tx=S?'Vérifie que le jeu est toujours affiché.':'On branche ton capteur.'}
  else if(!je){o.ti='Un instant…';o.tx='La machine enregistre ton empreinte.'}
  else if(P==='attente'){const n=S.jo.filter(j=>j[5]).length;o.ti=S.t>0?'C’est parti !':'Bienvenue, '+je[1];o.tx=S.t>0?'Regarde l’écran, puis choisis ton histoire ici.':n<2?'Il faut encore une personne pour démarrer.':'Vous êtes '+n+'. Quand tout le monde est là, lancez la machine.';o.montre=['maFiche'];if(n>=2&&!(S.t>0))o.ac=['On commence !',()=>{lance=true;agit({t:'go'})},lance]}
  else if(P==='dossier'){o.te=true;if(aPreparer)dossier();else if(sec?.d){const r=S.jo.filter(j=>j[5]&&!j[6]).length;o.ti='Dossier scellé';o.tx=r?'Relis-le, prépare tes détails. On attend encore '+pl(r,'personne')+'.':'Tout le monde est prêt.';o.montre=['enveloppe'];o.au=['Changer d’avis',()=>{agit({t:'rouvre'});sec={...sec,d:null}}]}else{o.ti='Un instant…'}}
  else if(suspect&&suisSuspect()){o.fond='toi';o.montre=['suspect'];$('sujetSuspect').textContent=lie(SUJETS[S.i].t);$('sujetSuspect').hidden=P==='reponse'&&S.q!==-1;direct();
    if(P==='appel'){o.ti='C’est à toi !';o.tx=pouce?'Contact ! Respire…':'Pose ton pouce ici et ne le lâche plus.'}
    else if(P==='recit'){o.te=true;o.ti=pouce?'Raconte !':'Remets ton pouce !';o.tx='Garde le pouce sur le capteur : ta main te trahit.';o.ac=['J’ai fini',()=>{suite=true;agit({t:'fini'})},suite||S.e<4&&now()-vu+S.e<4]}
    else if(P==='choixq'){o.ti='Question piège…';o.tx=nom(S.int)+' choisit sa question. Garde le pouce posé.'}
    else{o.te=true;o.ti=S.q===-1?'Écoute '+nom(S.int):QUESTIONS[S.q];o.tx='Réponds tout de suite !';o.ac=['J’ai répondu',()=>{suite=true;agit({t:'fini'})},suite]}}
  else if(P==='choixq'&&S.int===moi.id&&!demande){o.te=true;o.ti='Pose ta question à '+nom(S.cur);o.tx='Choisis-en une, ou invente la tienne.';o.montre=['questions'];garnit('questions',S.u+S.qi,()=>[...S.pr,-1].map(i=>{const b=el('button',i<0?'':QUESTIONS[i]);b.type='button';if(i<0)b.textContent='Je pose ma propre question, à voix haute';else b.className='sujet';touche(b,()=>{demande=true;vib(30);agit({t:'demande',i});suit()});return b}))}
  else if(P==='vote'&&!suspect){o.te=true;o.ti='Vérité ou mensonge ?';o.tx=monVote===null?nom(S.cur)+' : « '+SUJETS[S.i].t+' »':'Vote envoyé. Tu peux encore changer d’avis.';o.montre=['vote'];const D=$('vote').firstElementChild;D.classList.toggle('choisi',monVote!==null);for(const b of D.children)b.setAttribute('aria-pressed',String(+b.dataset.v===monVote));$('double').hidden=!sec?.j;$('double').setAttribute('aria-pressed',String(sur));$('double').textContent=sur?'Sûr et certain : ce vote compte double':'Joker « sûr et certain » : jouer double, une seule fois'}
  else if(P==='sond1'){o.te=true;o.ti=SONDAGES[S.si];o.tx=maRep===null?'Réponds sans mentir : personne ne saura qui a dit quoi.':'Réponse gardée secrète.';o.montre=['ouinon'];const D=$('ouinon');D.classList.toggle('choisi',maRep!==null);for(const b of D.children)b.setAttribute('aria-pressed',String(+b.dataset.v===maRep))}
  else if(P==='sond2'&&S.rp.includes(moi.id)){o.te=true;o.ti='Combien ont répondu oui ?';o.tx='Toi compris. '+SONDAGES[S.si];o.montre=['nombre'];garnit('nombre','n'+S.sn,()=>[...Array(S.sn+1).keys()].map(i=>{const b=el('button',String(i));b.type='button';touche(b,()=>{monNb=i;vib(25);agit({t:'combien',nb:i});suit()});return b}));[...$('nombre').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===monNb)))}
  else if(aPreparer&&!suspect){dossier()}
  else if(['appel','recit','choixq','reponse'].includes(P)){o.ti=P==='appel'?nom(S.cur)+' passe sur le gril':P==='reponse'?(S.int===moi.id&&S.q===-1?'Pose ta question à voix haute !':S.q===-1?'Question de '+nom(S.int):QUESTIONS[S.q]):P==='choixq'?'Question piège…':'Tu y crois ?';o.tx=P==='appel'?'Son sujet : « '+SUJETS[S.i].t+' »':P==='choixq'?nom(S.int)+' choisit sa question.':'Touche autant que tu veux : l’aiguille de l’écran t’écoute.';if(P!=='appel')o.montre=['reac'];if(sec?.d)o.montre.push('enveloppe')}
  else if(P==='vote'){o.fond='toi';o.ti='On te juge';o.tx='Garde ton plus beau visage neutre. Les votes arrivent.'}
  else if(P==='verdict'||P==='bilan'){const v=S.ver;if(v===null||v===undefined){o.ti='La machine réfléchit…';o.tx=(AU_MUR?'Regarde l’écran':'Regarde la grande image')+', l’aiguille s’affole.'}
    else{const g=je[4];o.ti=v?'C’était vrai !':'C’était un mensonge !';if(P==='bilan'){o.fond=g?'bon':suspect||S.vt.includes(moi.id)?'mauvais':'';o.tx=suspect?(g?pl(S.g[1],'personne')+' dans le panneau : +'+pl(g,'point')+'.':'Personne ne s’est fait avoir.'):!S.vt.includes(moi.id)?'Tu n’as pas voté.':g?'Bien vu : +'+pl(g,'point')+'.':v?'Raté ! C’était pourtant la vérité.':'Raté ! '+nom(S.cur)+' t’a fait marcher.';if(S.sv===moi.id){o.tx+=' Prépare-toi, c’est bientôt à toi.';if(sec?.d)o.montre=['enveloppe']}else o.ra=S.jo;o.ac=[suite?'On attend les autres…':'Suivant',()=>{suite=true;agit({t:'suite'})},suite]}else o.tx=(AU_MUR?'Regarde l’écran':'Regarde la grande image')+'.'}}
  else if(P==='sond2'){o.ti='Les autres devinent…';o.tx='Tu joueras le prochain sondage.'}
  else if(P==='sond3'){if(S.so===null){o.ti='La machine compte…';o.tx='Regarde bien tes voisins.'}else{const g=je[4];o.fond=g?'bon':'';o.ti=S.so+' sur '+S.sn+(S.so>1?' ont répondu oui':' a répondu oui');if(!S.so)o.ti='Personne n’a répondu oui';o.tx=g===2?'Exact : +2 points !':g===1?'À un près : +1 point.':'Ce n’était pas le bon nombre.';o.ra=S.jo;o.ac=[suite?'On attend les autres…':'Suivant',()=>{suite=true;agit({t:'suite'})},suite]}}
  else if(P==='podium'){const R=S.jo.slice().sort((a,b)=>b[3]-a[3]),t=R[0]?.[3],eg=R.filter(j=>j[3]===t).length>1;o.ti=je[3]===t?(eg?'Égalité, en tête !':'Tu gagnes la partie !'):(R[0]?.[1]||'')+' gagne la partie !';o.ra=S.jo;o.fond=je[3]===t?'bon':'';if(S.ga){$('gage').children[0].textContent='Le gage : '+S.ga[1];$('gage').children[1].textContent=lie(S.ga[0]+' '+S.ga[2]);o.montre=['gage']}o.ac=['On rejoue !',()=>{lance=true;agit({t:'rejoue'})},lance]}
  /* affichage */
  const co=je?je[2]:moi.c,bd=$('bandeau');if(bd.dataset.c!==String(co)){bd.dataset.c=co;bd.querySelector('canvas')?.remove();bd.prepend(doigt(co));$('pad').querySelector('canvas')?.remove();$('pad').prepend(doigt(co,220,'#7dffb0'));$('maFiche').replaceChildren(doigt(co,300))}
  $('bTexte').textContent=(je?je[1]:moi.n)+(je&&P!=='attente'?' · '+pl(je[3],'point'):'');const r=Math.max(0,Math.ceil(tRef-now()));$('temps').textContent=o.te?r:'';$('temps').classList.toggle('vite',o.te&&r<=5);
  $('titre').textContent=lie(o.ti);$('texte').textContent=lie(o.tx);$('texte').hidden=!o.tx;for(const i of['choix','verite','suspect','reac','questions','vote','ouinon','nombre','enveloppe','gage','maFiche'])$(i).hidden=!o.montre.includes(i);if(o.montre.includes('enveloppe'))remplitEnv();if($('suspect').hidden&&pouce)leve();
  document.body.className=o.fond;action=o.ac&&o.ac[1];$('action').hidden=!o.ac;if(o.ac){$('action').textContent=o.ac[0];$('action').disabled=!!o.ac[2]}autre=o.au&&o.au[1];$('autre').hidden=!o.au;if(o.au)$('autre').textContent=o.au[0];
  $('rang').hidden=!o.ra;if(o.ra){const R=o.ra.slice().sort((a,b)=>b[3]-a[3]);garnit('rang',JSON.stringify(R.map(j=>[j[0],j[1],j[3]])),()=>R.map(j=>{const l=el('li');if(j[0]===moi.id)l.className='je';l.append(doigt(j[2]),el('span',j[1]),el('b',String(j[3])));return l}))}}
window.__manette={moi,get S(){return S},get sec(){return sec},get pouce(){return pouce},get direct(){return!!dc&&dc.readyState==='open'},tremble:v=>{tMvt=now();trem=v;echantillon((Math.random()-.5)*v*3);echantillon((Math.random()-.5)*v*3)}};
}
