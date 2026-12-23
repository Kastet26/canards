/* L'imposteur : la page du téléphone. Elle garde le mot secret sous une carte retournée, prévient quand c'est à toi, et sert à voter.
   Rien à l'écran ni dans les vibrations ne distingue l'imposteur des autres tant que la carte n'est pas retournée. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const el=(t,txt)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=txt;return e},masque=c=>'masques/'+c+'.webp',image=c=>{const i=el('img');i.src=masque(c);i.alt='';return i};
let S=null,vu=0,tRef=0,sec=null,entre=false,plein=false,monVote=null,monChoix=null,cle='';

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n],i)=>{const b=el('button');b.type='button';b.setAttribute('aria-label','Masque '+n.toLowerCase());b.append(image(i));b.onclick=()=>{moi.c=i;coche()};$('masques').append(b)});
const coche=()=>[...$('masques').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur la grande image.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}else cache()});

/* ---------- relais ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;if(m.u&&sec&&!sec.u.startsWith(m.u))sec=null;if(m.u&&m.ids.includes(moi.id)&&!sec)coucou();suit()}else{if(m.plein)plein=true;if(m.sec)sec=m.sec;if(m.k)attente.delete(m.k);suit()}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,s:sec?.u||'',...m}),{qos:0})};
let dCou=0;const coucou=()=>{if(entre&&now()-dCou>.4){dCou=now();publie('/j/',{})}};
/* une action est répétée jusqu'à l'accusé de réception ; l'écran ne la compte qu'une fois */
function agit(m){const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},t:now(),e:now()+10});publie('/a/',{...m,k})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e)attente.delete(k);else if(now()-a.t>1.4){a.t=now();publie('/a/',a.m)}}if(entre)suit()},300);
setInterval(coucou,3500);

/* ---------- la carte secrète ---------- */
const carte=$('carte');let vues=0;const montre=e=>{e.preventDefault();if(!sec)return;carte.classList.add('vue');vues++},cache=()=>{carte.classList.remove('vue')};
carte.addEventListener('pointerdown',montre);for(const e of['pointerup','pointercancel','pointerleave','blur'])carte.addEventListener(e,cache);carte.addEventListener('contextmenu',e=>e.preventDefault());carte.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')montre(e)});carte.addEventListener('keyup',cache);
function remplitCarte(){if(!sec)return;const im=sec.mot===null;$('cHaut').textContent=im?'Thème : '+sec.th.toLowerCase():'Ton mot secret';$('cEmo').textContent=sec.e;$('cMot').textContent=im?'Tu es l’imposteur':sec.mot;$('cBas').textContent=im?'Bluffe, et devine le mot !':S?.vo?'Et si l’imposteur, c’était toi ?':'Thème : '+sec.th.toLowerCase()}

/* ---------- ce que montre le téléphone ---------- */
const joueur=id=>S.jo.find(j=>j[0]===id),nom=id=>joueur(id)?.[1]||'?';
let action=null;$('action').onclick=()=>{if(action){vib(25);action();suit()}};
function suit(){if(!entre)return;const perdu=!S||now()-vu>7,je=S&&joueur(moi.id),dans=S&&S.u&&S.ids.includes(moi.id);
  let o={ti:'',tx:'',g:false,carte:false,te:false,ch:null,ra:null,ph:'',ac:null,toi:false};
  if(plein)o={...o,ti:'Le bal est complet',tx:'Douze masques sont déjà au bal. Tu entreras dès qu’une place se libère.'};
  else if(perdu)o={...o,g:true,ti:S?'L’écran ne répond plus…':'Connexion…',tx:S?'Vérifie que le jeu est toujours affiché.':'On cherche la piste de bal.'};
  else if(S.ph==='attente'){const n=S.jo.filter(j=>j[5]).length,p=je&&je[6];o={...o,g:true,ti:'Bienvenue, '+(je?je[1]:moi.n),tx:n<3?'Voici ton masque, repère-le sur la grande image. Il faut encore '+(3-n)+' joueur'+(3-n>1?'s':'')+'.':p?'Tu es prêt. On attend les autres.':'Tout le monde est là ? La partie commence toute seule dans un instant.',te:n>=3,ac:n>=3&&!p?['On commence !',()=>{je[6]=1;agit({t:'pret'})}]:null}}
  else if(S.ph==='podium'||S.ph==='gage'){const r=S.jo.slice().sort((a,b)=>b[3]-a[3]),g=S.ga;o={...o,ti:g?(g[0]===moi.id?'Un gage pour toi !':'Un gage pour '+g[1]):r[0][0]===moi.id?'Tu gagnes la partie !':r[0][1]+' gagne la partie !',tx:g?g[1]+' '+g[3]:'',ra:g?null:r,te:!!g}}
  else if(!dans)o={...o,g:true,ti:'La manche est en cours',tx:'Regarde et profite : tu entres à la prochaine manche.'};
  else{const E=EPREUVES[S.ep],pr=S.pr.includes(moi.id);o.carte=!['chance','bilan','verdict','depouille'].includes(S.ph);
    if(S.ph==='secret')o={...o,ti:E.n,tx:pr?'Garde bien ton secret. On attend les autres.':'Découvre ta carte à l’abri des regards.',te:true,ac:pr?null:['J’ai vu ma carte',()=>{if(!vues){$('texte').textContent='Garde d’abord le doigt appuyé sur la carte.';return}S.pr.push(moi.id);agit({t:'pret'})}]};
    else if(S.ph==='tour'){const m=S.cur===moi.id;o={...o,te:true,toi:m,ti:m?'C’est à toi !':'Au tour de '+nom(S.cur),tx:m?E.toi:S.sui===moi.id?'Prépare-toi, tu passes juste après.':'Observe bien : bluff ou pas ?',ph:m&&S.q||'',ac:m?['J’ai fini',()=>agit({t:'fini'})]:null}}
    else if(S.ph==='ensemble')o={...o,toi:!!S.fige,ti:S.fige?'Ne bouge plus !':'Prépare ta pose',tx:S.fige?'Regarde les autres sans bouger la tête…':E.toi};
    else if(S.ph==='debat')o={...o,te:true,ti:'Qui est l’imposteur ?',tx:pr?'Tu es prêt à voter. On attend les autres.':'Débattez ! Accuse, défends-toi, pose des questions.',ac:pr?null:['Je suis prêt à voter',()=>{S.pr.push(moi.id);agit({t:'pret'})}]};
    else if(S.ph==='vote')o={...o,te:true,carte:false,ti:'Qui est l’imposteur ?',tx:monVote?'Vote envoyé. Tu peux encore changer d’avis.':'Touche le masque de celui que tu soupçonnes.',ch:'vote'};
    else if(S.ph==='depouille')o={...o,g:true,ti:'Les votes tombent…',tx:monVote?'Tu as voté contre '+nom(monVote)+'.':'Tu n’as pas voté.'};
    else if(S.ph==='verdict'){const v=S.ver;o={...o,g:true,ti:v?(v[0]===moi.id?(v[1]?'C’était toi !':'Innocent, et vexé'):v[1]?'C’était '+nom(v[0])+' !':nom(v[0])+' disait vrai'):'Roulement de tambour…',tx:v?'':(AU_MUR?'Regarde l’écran':'Regarde au sol')+', les masques tombent.'}}
    else if(S.ph==='chance'){const m=sec&&sec.ch;o={...o,te:true,ti:m?'Dernière chance !':'Dernière chance pour l’imposteur',tx:m?'Quel était le mot des autres ?':'Ne souffle rien !',ch:m?'mots':null,g:!m}}
    else if(S.ph==='bilan'){const b=S.bi;o={...o,ti:je[4]?'+'+je[4]+' points':'Rien cette fois',tx:(b.imp===moi.id?'Tu étais l’imposteur. ':'L’imposteur était '+nom(b.imp)+'. ')+'Le mot : « '+b.mot+' »'+(b.mi?', le sien : « '+b.mi+' ».':'.'),ra:S.jo.slice().sort((a,b)=>b[3]-a[3])}}}
  /* nouvelle étape : on vibre, on remet la carte face cachée */
  const k=S?S.ph+(S.u||'')+(S.cur||'')+(S.ver?1:'')+S.fige:'';if(k!==cle){const av=cle;cle=k;cache();scrollTo(0,0);if(S&&S.ph==='secret'&&!av.startsWith('secret')){monVote=monChoix=null;vues=0}if(o.toi)vib(S.fige?120:[180,90,180,90,320]);else if(S&&['secret','vote'].includes(S.ph)&&dans)vib(70)}
  const c=je?je[2]:moi.c,src=masque(c);if($('bMasque').getAttribute('src')!==src){$('bMasque').src=$('grandMasque').src=src}
  $('bandeau').hidden=o.g;$('bTexte').textContent=je?je[1]+(S.u||S.ph==='podium'?' · '+je[3]+' point'+(je[3]>1?'s':''):''):moi.n;$('grandMasque').hidden=!o.g;$('titre').textContent=o.ti;$('texte').textContent=o.tx;$('texte').hidden=!o.tx;$('phrase').hidden=!o.ph;$('phrase').textContent=o.ph;
  $('temps').hidden=!o.te;$('temps').textContent=Math.max(0,Math.ceil(tRef-now()))+' s';carte.hidden=!o.carte;if(o.carte)remplitCarte();document.body.classList.toggle('toi',o.toi);
  action=o.ac&&o.ac[1];$('action').hidden=!o.ac;if(o.ac)$('action').textContent=o.ac[0];
  peintChoix(o.ch);$('rang').hidden=!o.ra;if(o.ra){const s=JSON.stringify(o.ra);if($('rang').dataset.s!==s){$('rang').dataset.s=s;$('rang').replaceChildren(...o.ra.map(j=>{const l=el('li');if(j[0]===moi.id)l.className='je';l.append(image(j[2]),el('span',j[1]));if(S.ph==='bilan'&&j[4])l.append(el('em','+'+j[4]));l.append(el('b',String(j[3])));return l}))}}}
function peintChoix(q){const d=$('choix');d.hidden=!q;if(!q)return;const L=q==='vote'?S.ids.filter(i=>i!==moi.id&&joueur(i)).map(i=>[i,joueur(i)[1],joueur(i)[2]]):sec.ch,s=q+JSON.stringify(L);
  if(d.dataset.s!==s){d.dataset.s=s;d.replaceChildren(...L.map((x,i)=>{const b=el('button');b.type='button';if(q==='vote'){b.append(image(x[2]),el('span',x[1]));b.onclick=()=>{monVote=x[0];vib(30);agit({t:'vote',v:x[0]});suit()}}else{b.append(el('i',x[1]),el('span',x[0]));b.onclick=()=>{if(monChoix!==null)return;monChoix=i;vib(30);agit({t:'devine',i});suit()}}return b}))}
  [...d.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(q==='vote'?L[i][0]===monVote:i===monChoix)))}
window.__manette={moi,get S(){return S},get sec(){return sec}};
}
