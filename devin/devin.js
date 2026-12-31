/* Le devin dans sa boule. Le décor est calculé d'avance (outils/decor.py), l'intérieur de la boule et le ciel sont dessinés par boule.js,
   et c'est moteur.js qui réfléchit, avec base.js (3 043 personnages et leurs questions, fabriqué par outils/base.mjs).

   DÉROULÉ    veille → question (cinq réponses), parfois « la question qui tue » → nom → gagné, ou « raté » et il continue → « Je donne ma langue au chat » : on lui apprend le nom
   INVITÉS    « Me présenter au devin » : dix petites questions, gardées dans la tablette ; ensuite on peut penser à cette personne
   MÉMOIRE    localStorage : devin_invites, devin_appris (noms qu'il ne connaissait pas), devin_ajuste (ce que les parties lui ont appris), devin_soir, devin_regl. Rien ne sort de l'appareil.
   ADRESSE    ?essai : tout va plus vite ; ?marche=1 : ouvert par la rotation de la tablette ; appui long sur la boule au repos : les coulisses
   CONTRAT DE LA ROTATION   window.SURPRISE = {occupe(), dernier} */
'use strict';
(()=>{const $=i=>document.getElementById(i),P=new URLSearchParams(location.search),ESSAI=P.has('essai'),VITE=ESSAI?.12:1,un=l=>l[Math.random()*l.length|0],dors=ms=>new Promise(r=>setTimeout(r,ms*VITE)),borne=(v,a,b)=>Math.max(a,Math.min(b,v));
const lis=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v===null?d:Array.isArray(d)?v:{...d,...v}}catch(e){return d}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const G=lis('devin_regl',{son:true,invites:true});let INV=lis('devin_invites',[]),APP=lis('devin_appris',[]),AJU=lis('devin_ajuste',{}),JOU=lis('devin_joues',{});
/* le score de la soirée, d'un midi à l'autre */
const jour=()=>{const d=new Date(Date.now()-12*3600e3);return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};let S=lis('devin_soir',{j:0,ok:0,ko:0,rec:null});const soir=()=>{if(S.j!==jour())S={j:jour(),ok:0,ko:0,rec:null};return S};
const sacs={},pioche=(nom,l)=>{let s=sacs[nom];if(!s||!s.length){s=l.map((_,i)=>i);for(let i=s.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]]}sacs[nom]=s}return l[s.pop()]};
/* ---------- le son */
let AC=null,B=null;function audio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();const k=AC.createDynamicsCompressor(),g=AC.createGain();g.gain.value=.95;g.connect(k);k.connect(AC.destination);B=BRUITS(AC,g)}catch(e){}if(AC&&AC.state!=='running')AC.resume().catch(()=>{})}
const bruit=(n,...a)=>{if(B&&G.son&&AC.state==='running')try{B[n](...a)}catch(e){}},signe=s=>{try{window.LUM&&LUM.vivant&&LUM.signe(s)}catch(e){}};
/* ---------- la place des choses : l'unité est le rayon de la boule, comme dans outils/decor.py */
const CADRE={L:{l:6.8,h:3.9,a:1.86,fl:[[-2.23,.42,-.19],[-1.85,-.62,-.49],[2.37,.15,-.06],[1.99,-.75,-.69],[-2.69,-.35,-.55],[2.75,-.38,.29]]},P:{l:2.92,h:5.1,a:1.86,fl:[[-1.15,-1.02,-.79],[1.19,-1.0,-.61]]}};
let boule=null,ciel=null,F='',R=200,cx=0,cy=0,Q=.62;const scene=$('scene'),racine=document.documentElement.style;
function place(){const w=innerWidth,h=innerHeight,p=w<h;R=p?Math.min(h/3.85,w*.43):Math.min(h/3.85,w*.24);cx=w/2;cy=p?h*Math.min(.46,.40+.06*(R*4/h)):h*.47;const f=w/R<=2.92?'P':'L',c=CADRE[f];
  racine.setProperty('--R',R+'px');racine.setProperty('--cx',cx+'px');racine.setProperty('--cy',cy+'px');racine.setProperty('--u',Math.min(w,h)/100+'px');
  const b={left:cx-c.l*R/2+'px',top:cy-c.a*R+'px',width:c.l*R+'px',height:c.h*R+'px'};Object.assign($('table').style,b);Object.assign($('lueur').style,b);
  if(f!==F){F=f;$('table').src=`img/table_${f}.webp`;$('lueur').style.webkitMaskImage=$('lueur').style.maskImage=`url(img/lueur_${f}.webp)`}
  /* une lueur qui vacille sur chaque bougie, à l'endroit où la caméra de Blender la voit */
  const el=9.5*Math.PI/180,d=16;$('flammes').replaceChildren(...c.fl.map(([x,y,z],i)=>{const e=document.createElement('i'),q=d/(d+y*Math.cos(el)-z*Math.sin(el));e.className='flamme';e.style.left=cx+x*q*R+'px';e.style.top=cy-(y*Math.sin(el)+z*Math.cos(el))*q*R+'px';e.style.animationDelay=-i*.73+'s';e.style.animationDuration=2.3+i*.31+'s';return e}));
  qualite();if(ciel)ciel.taille(w,h,Math.min(devicePixelRatio||1,1.5),cx,cy);ajuste()}
const qualite=()=>{if(boule)boule.taille(borne(2*R*(devicePixelRatio||1)*Q,220,720))};
/* le texte du haut remplit sa place sans déborder */
function ajuste(){const t=$('texte'),h=$('haut');t.style.fontSize='';const u=Math.min(innerWidth,innerHeight)/100;let s=parseFloat(getComputedStyle(t).fontSize);const H=h.clientHeight-parseFloat(getComputedStyle(h).paddingTop);const trop=()=>{let y=0;for(const e of h.children)if(e.offsetHeight)y+=e.offsetHeight+parseFloat(getComputedStyle(e).marginTop);return y>H||t.scrollWidth>t.clientWidth+1||t.offsetWidth>h.clientWidth+1};for(let i=0;i<26&&s>u*3.4&&trop();i++){s*=.95;t.style.fontSize=s+'px'}}
/* ---------- l'image : 30 images par seconde, et moins de points si la tablette peine */
let cache=false,dern=0,lent=0,mes=0;function boucle(t){requestAnimationFrame(boucle);if(document.hidden||cache||!boule)return;const pas=phase==='veille'?46:30;if(t-dern<pas)return;const dt=(t-dern)/1000;dern=t;const t0=performance.now();boule.image(dt);if(ciel)ciel.image(dt);
  if(dt<.5){lent+=(dt>pas/1000*1.7?1:0);if(++mes>=40){if(lent>16&&Q>.34){Q*=.8;qualite()}mes=lent=0}}void t0}
/* ---------- l'état */
let nomDit='',phase='charge',jeton=0,vu=Date.now(),D=null,E=null,nq=0,pd=null;
const va=p=>{phase=p;document.body.dataset.phase=p},TEINTES={dort:'#6f93ff',ecoute:'#7fa6ff',cherche:'#8d8bff',doute:'#a883ff',sent:'#63d9ea',tue:'#ff4a4a',vu:'#ffcf5e',gagne:'#ffc65a',perdu:'#8d9bc4'};
function humeur(h){if(boule)boule.humeur(h);racine.setProperty('--teinte',TEINTES[h]);$('lueur').style.opacity={dort:.35,perdu:.3,tue:.9,vu:1,gagne:.9}[h]||.6}
/* la ponctuation française ne se retrouve jamais seule en début de ligne */
const typo=s=>String(s).replace(/ ([?!:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/'/g,'’').replace(/([\wà-ÿ])-([\wà-ÿ])/g,'$1-\u2060$2');
function montre(txt,{sur='',sous=''}={}){$('sur').textContent=typo(sur);$('texte').textContent=typo(txt);$('sous').textContent=typo(sous);ajuste();$('haut').classList.remove('part')}
async function change(txt,o){const j=jeton;$('haut').classList.add('part');await dors(260);if(j!==jeton)return false;montre(txt,o);return true}
/* les boutons du bas : [texte, classe, action] */
function boutons(l,cl=''){const n=$('rep');n.className=cl;n.replaceChildren(...l.map(([t,c,f],i)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.className=c;b.onclick=()=>{if(n.classList.contains('attend'))return;audio();vu=Date.now();b.classList.add('pris');f(i,b)};return b}))}
const cotes=(on)=>{$('gauche').hidden=$('droite').hidden=!on};
const range=()=>{$('saisie').hidden=$('trucs').hidden=$('details').hidden=true;cotes(false);if($('champ')===document.activeElement)$('champ').blur()};
/* ---------- le moteur, avec les invités et ce qu'on lui a appris */
const NIV=BASE.niv;
function invite(v){const r={};BASE.q.forEach((q,k)=>{r[q[0]]=NIV[BASE.inv.charCodeAt(k)-65]});r.ici=.97;for(const q of INVITES.questions){const a=v.r[q.id];r[q.id]=a===1?q.o:a===0?q.n:.5}if(v.r.moins40===0)r.plus65=.15;if(v.r.barbe===1){r.moustache=.5}if(v.r.femme===1&&v.r.longs===undefined)r.longs=.5;return{nom:v.n,sig:(INVITES.trucs[v.t]||[])[1]||'',genre:'n',r,inv:1}}
function reveille(){const g=G.invites?INV.map(invite):[],tot=[...BASE.pop].reduce((a,c)=>a+[1,6,15][+c],0),w=g.length?tot*Math.min(.25,.04*g.length)/g.length:0;for(const x of g)x.poids=w;const a=APP.map(x=>({nom:x.n,sig:x.q||'',genre:'n',r:x.r,poids:14}));
  D=Devin(BASE,{extra:g.concat(a),ajuste:AJU,joues:JOU,questions:g.length?[{id:'ici',t:[INVITES.ici],w:1.15},...INVITES.questions.filter(q=>q.j).map(q=>({id:q.id,t:[q.j],w:.95}))]:[]});pd=new Float32Array(D.N);etoiles()}
function etoiles(){if(!D)return 0;D.poids(pd);const w=new Float32Array(NE);w.set(pd.subarray(0,Math.min(NE,D.N)));const n=ciel?ciel.poids(w):pd.reduce((a,x)=>a+(x>.024?1:0),0);$('nE').textContent=n.toLocaleString('fr-FR');$('nEt').textContent=n>1?'étoiles allumées':'étoile allumée';return n}
const NE=BASE.noms.length+120;
/* ---------- la veille */
let tVeille=0,iv=0;
function veille(){jeton++;va('veille');range();E=null;humeur('dort');if(ciel){ciel.gagnante(-1)}reveille();iv=0;dessous();boutons([[DIT.presente,'doux',()=>presente()],[DIT.pret,'or fort',()=>commence()]]);vu=Date.now()}
function dessous(){const q=soir(),l=[...DIT.sous];if(q.ok)l.push(`Ce soir : ${q.ok} deviné${q.ok>1?'s':''}${q.ko?`, ${q.ko} raté${q.ko>1?'s':''}`:', aucun raté'}.`+(q.rec?` Le plus rapide : ${q.rec.n}, en ${q.rec.q} questions.`:''));montre(DIT.titre,{sous:l[iv++%l.length]})}
setInterval(()=>{if(cache||document.hidden)return;if(phase==='veille'){if(performance.now()-tVeille>7500){tVeille=performance.now();dessous();if(boule&&Math.random()<.4){boule.humeur('doute');setTimeout(()=>{if(phase==='veille')boule.humeur('dort')},2600)}}return}
  if(!$('coulisses').hidden)return;const s=(Date.now()-vu)/1000,max=phase==='gagne'||phase==='appris'?40:phase==='saisie'?100:80;if(s>max)return veille();if((phase==='question'||phase==='tue')&&s>42&&s<43.2){boule&&boule.humeur('doute');$('sur').textContent=DIT.la;ajuste()}},1000);
/* ---------- la partie */
function commence(){jeton++;audio();bruit('touche',1);if(!D||D.reponses().length)reveille();nq=0;rates=0;suivante(true)}
async function suivante(debut,mot){const j=++jeton;va(phase==='veille'?'question':phase==='nom'?'question':phase);range();if(!debut){$('rep').classList.add('attend')}else $('rep').replaceChildren();humeur('cherche');bruit('cherche');
  if(mot)await change(mot);else $('haut').classList.add('part');if(j!==jeton)return;await dors(mot?1150:520);if(j!==jeton)return;
  E=D.suite();etoiles();if(E.type==='nom')return nomme();const t=D.tete(1)[0].p,tue=E.type==='tue';if(tue){bruit('tue');signe('suspense')}else if(t>.3)bruit('proche');else bruit('question',nq);
  $('haut').classList.add('part');await dors(200);if(j!==jeton)return;va(tue?'tue':'question');humeur(tue?'tue':t>.3?'sent':D.reponses().length&&D.reponses().at(-1).r===2?'doute':'ecoute');montre(E.texte,{sur:tue?DIT.tue:''});
  $('nQ').textContent=nq+1;$('bRetour').hidden=!nq;cotes(true);vu=Date.now();boutons(Devin.MOTS.map((m,i)=>[m,['oui fort','','doux','','non fort'][i],repond]),'cinq')}
function repond(r){if(!E)return;$('rep').classList.add('attend');bruit('touche',r);if(boule)boule.regarde((r-2)*.5,.7);D.repond(E,r);E=null;nq++;const n=etoiles(),t=D.tete(1)[0].p;let mot='';
  if(Math.random()<.27&&nq>1)mot=t>.3?pioche('proche',DIT.proche):nq>17?pioche('loin',DIT.loin):pioche('a'+[0,1,2,1,4][r],DIT.apres[['oui','moyen','sais','moyen','non'][r]]);void n;suivante(false,mot)}
$('bRetour').onclick=()=>{if((phase!=='question'&&phase!=='tue')||!nq||$('rep').classList.contains('attend'))return;vu=Date.now();bruit('retour');D.annule();nq--;suivante(false)};
/* ---------- le nom */
async function nomme(){const j=++jeton,e=E;va('voit');cotes(false);$('rep').replaceChildren();humeur('sent');bruit('tombe');if(ciel)ciel.gagnante(e.i<NE?e.i:0);if(!await change(pioche('voit',DIT.voit)))return;await dors(1500);if(j!==jeton)return;
  va('nom');nomDit=e.nom;humeur('vu');boule&&boule.regarde(0,.05);bruit('nom');signe('bravo');montre(e.nom,{sur:DIT.nom});vu=Date.now();await dors(700);if(j!==jeton)return;boutons([[DIT.juste,'oui fort',()=>gagne(e)],[DIT.faux,'non',()=>rate(e)]])}
const cite=t=>`« ${t} »`,REP=['oui','plutôt oui','','plutôt non','non'];
function memorise(i,poids){const n=D.noms[i];JOU[n]=(JOU[n]||0)+1;ecrit('devin_joues',JOU);const C=new Set(D.contre(i).map(c=>c.n));D.reponses().forEach((x,k)=>{if(x.type!=='question'||x.r===2)return;const id=D.q[x.k].id,o=(AJU[id]??={}),v=(o[n]??=[0,0]);v[x.r<2?0:1]+=(x.r===0||x.r===4?1:.5)*(C.has(k+1)?.3:1)*poids});ecrit('devin_ajuste',AJU)}
const para=(h,c)=>{const p=document.createElement('p');if(c)p.className=c;for(const[t,e]of h){const u=typo(t);if(e){const m=document.createElement('em');m.textContent=u;p.append(m)}else p.append(u)}return p};
function aveux(i,connaissait){const l=D.contre(i).filter(c=>c.type==='question'),o=[];if(l.length){const c=l[0];o.push(para([[connaissait?'Mais à la question ':'Au fait, tu m’as mal répondu à la question ',0],[c.n,1],[' : ',0],[cite(c.texte),1]],'aveu'),para([[`Tu as dit ${REP[c.r]}. Pour moi, c’est ${c.attendu?'non':'oui'}.`+(l.length>1?` Et la ${l[1].n} aussi m’a fait douter.`:''),0]]))}return o}
function gagne(e){const j=++jeton,q=soir(),i=e.i;va('gagne');humeur('gagne');boule&&boule.regarde(0,.05);bruit('gagne');signe('gagne');q.ok++;const rec=!q.rec||nq<q.rec.q;if(rec)q.rec={n:e.nom,q:nq};ecrit('devin_soir',q);memorise(i,1);montre(e.nom,{sur:pioche('gagne',DIT.gagne),sous:`Trouvé en ${nq} question${nq>1?'s':''}.`+(rec&&q.ok>1?' Record de la soirée !':'')});
  const d=[],a=aveux(i);if(a.length)d.push(...a);else{const t=D.tete(5).filter(x=>x.i!==i&&x.p>4e-5).slice(0,2);if(t.length)d.push(para([['J’ai hésité avec ',0],[t[0].nom,1],...(t[1]?[[' et ',0],[t[1].nom,1]]:[]),['.',0]]))}
  $('details').replaceChildren(...d);$('details').hidden=!d.length;boutons([['Fini','doux',()=>veille()],['Encore un','or fort',()=>encore()]]);vu=Date.now();void j}
function encore(){if(ciel)ciel.gagnante(-1);D.zero();reveille();commence()}
function rate(e){bruit('rate');D.refuse(e.i);if(ciel)ciel.gagnante(-1);const n=++rates;if(n>=3||nq>=34)return langue();va('question');suivante(false,pioche('rate',DIT.rate))}
let rates=0;
/* ---------- il ne trouve pas : on lui apprend */
let surValide=null,ideesDe=null;
function demande(titre,{sur='',ex='',idees=null,valide,passe}){jeton++;va('saisie');range();montre(titre,{sur});const c=$('champ');c.value='';c.placeholder=ex;$('idees').replaceChildren();$('saisie').hidden=false;surValide=valide;ideesDe=idees;boutons(passe?[passe]:[]);vu=Date.now();setTimeout(()=>{try{c.focus()}catch(e){}},80)}
$('saisie').onsubmit=e=>{e.preventDefault();const v=$('champ').value.replace(/\s+/g,' ').trim();if(v.length<2||!surValide)return;vu=Date.now();const f=surValide;surValide=null;$('champ').blur();f(v)};
$('champ').oninput=()=>{vu=Date.now();const v=Devin.cle($('champ').value);if(!ideesDe||v.length<2)return $('idees').replaceChildren();const l=ideesDe(v);$('idees').replaceChildren(...l.map(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>{$('champ').value=n;$('saisie').requestSubmit()};return b}))};
function cherche(v){const a=[],b=[];for(let i=0;i<D.noms.length;i++){const n=D.noms[i],k=Devin.cle(n);if(k.startsWith(v))a.push([n,i]);else if(v.length>2&&n.split(/[\s'’-]+/).some(m=>Devin.cle(m).startsWith(v)))b.push([n,i])}const w=i=>i<BASE.pop.length?+BASE.pop[i]:3;return[...a.sort((x,y)=>w(y[1])-w(x[1])),...b.sort((x,y)=>w(y[1])-w(x[1]))].slice(0,5).map(x=>x[0])}
function langue(){const q=soir();q.ko++;ecrit('devin_soir',q);humeur('perdu');bruit('perdu');signe('perdu');demande(DIT.quiEtait,{sur:DIT.langue,ex:'Son nom',idees:cherche,valide:appris,passe:['Je garde le secret','doux',()=>veille()]})}
function appris(v){let i=D.noms.indexOf(v);if(i<0)i=D.trouve(v);humeur('doute');if(i>=0){memorise(i,2);va('appris');range();bruit('appris');montre(D.noms[i],{sur:'Je connaissais, pourtant'});const a=aveux(i,true);if(!a.length)a.push(para([['J’étais tout près. La prochaine fois, je t’aurai.',0]]));$('details').replaceChildren(...a);$('details').hidden=false;return boutons([['Fini','doux',()=>veille()],['Encore un','or fort',()=>encore()]])}
  /* un inconnu : ce qu'on a répondu, complété par ce que répondraient ceux qui lui ressemblent */
  const T=D.tete(12),s=T.reduce((a,x)=>a+x.p,0)||1,r={};D.q.forEach((q,k)=>{let m=0;for(const x of T)m+=x.p/s*D.M[k*D.N+x.i];r[q.id]=+(.5+(m-.5)*.55).toFixed(2)});for(const x of D.reponses())if(x.type==='question')r[D.q[x.k].id]=[.94,.78,.5,.22,.05][x.r];
  const o={n:v.slice(0,60),r,q:'',d:Date.now()};
  demande(DIT.donne(o.n),{ex:DIT.donneEx,valide:q=>{q=q.replace(/\s*\?*$/,'')+' ?';o.q=q[0].toUpperCase()+q.slice(1);retient(o)},passe:['Passer','doux',()=>retient(o)]})}
function retient(o){APP=APP.filter(x=>Devin.cle(x.n)!==Devin.cle(o.n)).concat(o).slice(-110);ecrit('devin_appris',APP);jeton++;va('appris');range();humeur('gagne');bruit('appris');montre(DIT.retenu(o.n));D.zero();reveille();boutons([['Fini','doux',()=>veille()],['Encore un','or fort',()=>encore()]]);vu=Date.now()}
/* ---------- un invité se présente */
function presente(){audio();bruit('touche',2);humeur('ecoute');demande(DIT.bonjour,{ex:'Ton prénom',valide:n=>quest({n:n.slice(0,30),r:{},t:-1},0),passe:['Annuler','doux',()=>veille()]})}
async function quest(v,k){const l=INVITES.questions;if(k>=l.length)return truc(v);const j=++jeton;va('presente');range();humeur(k%3===2?'doute':'ecoute');if(!await change(l[k].e,{sur:v.n,}))return;$('nQ').textContent=k+1;$('gauche').hidden=false;$('bRetour').hidden=true;vu=Date.now();
  const f=r=>{bruit('touche',r===1?0:r===0?4:2);if(r!==null)v.r[l[k].id]=r;$('rep').classList.add('attend');setTimeout(()=>{if(j===jeton)quest(v,k+1)},220*VITE)};boutons([['Oui','oui fort',()=>f(1)],['Ça dépend','doux',()=>f(null)],['Non','non fort',()=>f(0)]])}
function truc(v){jeton++;va('trucs');range();$('rep').replaceChildren();montre(DIT.truc,{sur:v.n});const pris=new Set(INV.filter(x=>Devin.cle(x.n)!==Devin.cle(v.n)).map(x=>x.t)),max=innerWidth<innerHeight?12:12,l=INVITES.trucs.map((t,i)=>[t[0],i]).filter(x=>!pris.has(x[1])).sort(()=>Math.random()-.5).slice(0,max);
  $('trucs').replaceChildren(...l.map(([t,i])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{v.t=i;fiche(v)};return b}));$('trucs').hidden=false;vu=Date.now();if(!l.length)fiche(v)}
function fiche(v){v.d=Date.now();INV=INV.filter(x=>Devin.cle(x.n)!==Devin.cle(v.n)).concat(v);ecrit('devin_invites',INV);jeton++;va('appris');range();humeur('gagne');bruit('appris');montre(DIT.connu(v.n),{sous:INV.length<6?`${DIT.connuSous} Déjà ${INV.length} invité${INV.length>1?'s':''} dans la boule.`:DIT.connuSous});reveille();boutons([['Quelqu’un d’autre','doux',()=>presente()],['Fini','or fort',()=>veille()]]);vu=Date.now()}
/* ---------- la boule : on l'effleure, il te regarde ; appui long au repos : les coulisses */
let presse=0;$('boule').addEventListener('pointerdown',e=>{audio();const r=$('boule').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;if(boule){boule.regarde(x,y);if(Math.hypot(x,y+.1)<.45)boule.cligne()}if(phase==='veille'){vu=Date.now();bruit('touche',Math.random()*5|0);boule&&boule.humeur('ecoute');setTimeout(()=>{if(phase==='veille')boule.humeur('dort')},3200)}clearTimeout(presse);if(phase==='veille')presse=setTimeout(()=>{$('coulisses').hidden=false;regles()},900)});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>clearTimeout(presse));document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat||!$('coulisses').hidden||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;const b=[...$('rep').children],k=+e.key;if(k>=1&&k<=b.length){e.preventDefault();b[k-1].click()}else if((e.key==='Enter'||e.key===' ')&&e.target.tagName!=='BUTTON'&&phase==='veille'){e.preventDefault();commence()}});
/* ---------- les coulisses, la rotation */
function regles(){for(const e of document.querySelectorAll('[data-regl]'))e.checked=!!G[e.dataset.regl];const liste=(p,l,vide,ote)=>p.replaceChildren(...(l.length?l.map(x=>{const b=document.createElement('button');b.type='button';b.textContent=x.n;b.setAttribute('aria-label','Oublier '+x.n);b.onclick=()=>{ote(x);regles()};return b}):[vide]));
  liste($('cInv'),INV,'Personne pour l’instant : « Me présenter au devin », sur l’écran d’accueil.',x=>{INV=INV.filter(y=>y!==x);ecrit('devin_invites',INV);reveille()});liste($('cApp'),APP,'Rien encore. Quand il perd, il demande le nom et le retient.',x=>{APP=APP.filter(y=>y!==x);ecrit('devin_appris',APP);reveille()});
  const q=soir();$('cNote').textContent=`${BASE.noms.length.toLocaleString('fr-FR')} personnages dans la boule. Ce soir : ${q.ok} trouvé${q.ok>1?'s':''}, ${q.ko} raté${q.ko>1?'s':''}. Pour revenir ici : appui long sur la boule. Tout reste dans cet appareil.`}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.regl;if(!k)return;G[k]=e.target.checked;ecrit('devin_regl',G);if(k==='invites')reveille()});$('cFerme').onclick=()=>{$('coulisses').hidden=true;vu=Date.now()};$('cZero').onclick=()=>{S={j:jour(),ok:0,ko:0,rec:null};ecrit('devin_soir',S);regles()};
$('cPlein').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};if(parent!==window)document.querySelector('.lien').hidden=true;
addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&typeof e.data==='object'){if(e.data.geogame==='cache')cache=true;else if(e.data.geogame==='montre')cache=false}});
window.SURPRISE={occupe:()=>phase!=='veille'||!$('coulisses').hidden,get dernier(){return vu},nom:'devin'};
if(P.has('marche')||P.has('appli'))document.documentElement.classList.add('pose');
const im=new Image();im.onload=()=>{try{boule=BOULE($('boule'),im);ciel=CIEL($('ciel'),NE)}catch(e){console.warn('dessin simplifié',e.message);boule=ciel=null}if(!boule)document.body.classList.add('simple');place();veille();requestAnimationFrame(boucle);(document.fonts?document.fonts.ready:Promise.resolve()).then(ajuste)};im.onerror=()=>{place();veille()};im.src='img/visage.webp';addEventListener('resize',place);
window.__dv={get phase(){return phase},get D(){return D},get E(){return E},get nq(){return nq},get nom(){return nomDit},get INV(){return INV},get APP(){return APP},get Q(){return Q},get boule(){return boule},get ciel(){return ciel},veille,G};
})();
