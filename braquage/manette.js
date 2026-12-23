/* Le téléphone du « Grand braquage » : il affiche la fiche du talent tiré au sort, puis son outil à chaque porte
   (goupilles, clavier, bille, vérin, perceuse, molette, ou l'écran de surveillance du guetteur) et le grand bouton à tenir tous ensemble.
   L'outil se joue ici, sans attendre l'écran ; le téléphone lui dit seulement « prêt », « raté », « je tiens », « je lâche ».
   Les gestes sont numérotés et répétés jusqu'à ce que l'écran confirme. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,PI=Math.PI;
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['La Fouine','Dédé','Bébert','Lulu','Nitro','Momo','Riton','Fifi','Jojo','Mimi','Titi','Coco'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,hx],i)=>{const b=document.createElement('button');b.style.background=hx;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){const r=document.documentElement.style,c=COULEURS[moi.c][1];r.setProperty('--c',c);r.setProperty('--e',encre(c));[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer dans l’équipe.';$('go').disabled=true;$('go').style.opacity=.4}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0;if(id==='porte')toile()}
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- mouvements du téléphone (la bille de l'acrobate, le vérin du costaud) ---------- */
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let capteur=false,gx=0,gy=0,gz=0,lx=0,ly=0,g0=false,sm=0,derM=0;
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derM?t-derM:.016,.001,.1),s=IOS?-1:1,X=a.x*s,Y=a.y*s,Z=a.z*s;derM=t;if(!g0){gx=X;gy=Y;gz=Z;lx=X;ly=Y;g0=true}
  const k=1-Math.exp(-dt/.4),q=1-Math.exp(-dt/.09);gx+=(X-gx)*k;gy+=(Y-gy)*k;gz+=(Z-gz)*k;lx+=(X-lx)*q;ly+=(Y-ly)*q;
  const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(X-gx,Y-gy,Z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.12))}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}else if(tenu)lache()});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- liaison avec l'écran : relais, puis liaison directe dès qu'elle est possible ---------- */
let client=null,ok=false,der=0,derRel=0,dh=null,ech=[],vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[];
let pc=null,dc=null,direct=false,essais=0,kSig=0;
const etat=t=>{$('etat').textContent=t||(direct?'Liaison directe':'')};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true);setTimeout(lanceDirect,600)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(typeof directPossible==='undefined'||!directPossible||!ok||essais>=5||direct)return;essais++;fermeDirect();const k=kSig;
  try{const o=await directAppelle();if(k!==kSig){o.pc.close();return}pc=o.pc;dc=o.dc;
    dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;etat('');envoie(true)};
    dc.onclose=()=>{if(k!==kSig)return;direct=false;etat('');setTimeout(lanceDirect,2000)};
    dc.onmessage=e=>{let m;try{m=JSON.parse(String(e.data))}catch(_){return}recoit(m)};
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({id:moi.id,sdp:o.sdp,k:moi.id+k}),{qos:0});
    setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||m.k!==moi.id+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
function envoie(force){const t=reel(),vite=page==='porte'||page==='pillage';if(!force&&t-der<(vite?.15:1))return;der=t;
  const m={id:moi.id,n:moi.n,c:moi.c,h:+t.toFixed(3),k:cle,x:file};
  if(page==='porte'&&O){m.w=travaille(t)?1:0;m.pr=+clamp(O.pr(),0,1).toFixed(2);if(ta==='guet')m.b=+bat.toFixed(2);const x=O.tx&&O.tx();if(x)m.tx=x}
  if(page==='pillage')m.g=pris;
  const s=JSON.stringify(m);let d=false;if(direct&&dc&&dc.readyState==='open')try{dc.send(s);d=true}catch(e){}
  if(client&&ok&&(!d||t-derRel>1)){derRel=t;client.publish(SUJET+code+'/j/'+moi.id,s,{qos:0})}}
/* un geste : numéro, porte, contenu, heure de l'écran */
function geste(...a){file.push([++na,cle,a,dh===null?0:+(reel()+dh).toFixed(3)]);if(file.length>12)file.shift();envoie(true)}

/* ---------- ce que dit l'écran ---------- */
let S=null,cle='',ta='',O=null,pret=false,tPret=0,tenu=false,tDeb=0,repos=0,bat=1,rs=0,err=-1,tMsg=0,derAct=0,pris=0;
function recoit(m){if(!m)return;if(m.sdp){reponse(m);return}if(!m.ph)return;const t=reel();
  /* le même message peut arriver par deux chemins : le plus vieux des deux est ignoré */
  if(S&&S.e&&m.e&&m.e<S.e){if(m.e>S.e-5)return;ech=[]}vu=t;etat('');
  if(m.h){const d=t-m.h;if(d>=0&&d<3){ech.push([d,m.e+d/2-t]);if(ech.length>12)ech.shift();dh=ech.reduce((a,b)=>b[0]<a[0]?b:a)[1]}}
  if(m.ack)file=file.filter(f=>f[0]>m.ack);
  if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  if(err>=0&&m.er>err){message(m.em||'Raté !');vib([200,80,200]);const b=document.body;b.classList.remove('alerte');void b.offsetWidth;b.classList.add('alerte')}err=m.er|0;
  S=m;if(m.ph==='porte')porte(m);else if(m.ph==='pillage')pillage(m);else{if(tenu)tenu=false;if(m.ph==='role')role(m);else{montre('attente');$('a_titre').textContent=m.ti||'';$('a_texte').textContent=m.tx||'';$('a_petit').style.display=m.at?'':'none'}}}
function message(t,bien){const e=$('msg');e.textContent=t;e.className='on'+(bien?' bien':'');clearTimeout(tMsg);tMsg=setTimeout(()=>e.className='',1900)}
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
function role(m){const T=TALENTS[m.ta];if(!T){montre('attente');$('a_titre').textContent='Un instant…';$('a_texte').textContent='Ton talent arrive.';return}montre('role');if($('fiche').dataset.ta===m.ta&&$('r_haut').textContent===(m.ti||''))return;$('fiche').dataset.ta=m.ta;$('r_haut').textContent=m.ti||'';
  $('f_ico').innerHTML=svgTalent(m.ta);$('f_nom').textContent=T.nom;$('f_metier').textContent=T.metier.toUpperCase();$('f_quoi').textContent=T.quoi;const u=$('f_comment');u.innerHTML='';for(const l of T.comment)u.appendChild(el('li','',l));
  $('f_fin').textContent=m.ta==='guet'?'Quand tout le monde est prêt : lance « 3, 2, 1 », et garde le doigt sur « Brouiller » pendant que les autres tiennent.':'Quand ton verrou est prêt : au signal, tout le monde garde le doigt sur « Je tiens » en même temps.';$('f_tic').textContent='Ta manie : '+T.tic.toLowerCase();vib([60,50,60])}
function porte(m){if(!OUTILS[m.ta]||!m.o)return;montre('porte');const neuf=m.cle!==cle||m.ta!==ta;
  if(neuf){cle=m.cle;ta=m.ta;file=file.filter(f=>f[1]===cle);$('dom').innerHTML='';$('dom').style.display='none';$('cv').style.display='block';O=OUTILS[ta](m.o,m);pret=ta==='guet';tenu=false;repos=0;bat=1;rs=m.rs|0;
    $('t_ico').innerHTML=svgTalent(ta);$('t_nom').textContent=moi.n;$('t_ta').textContent=TALENTS[ta].nom+' · porte '+((m.d|0)+1)+' sur 4';$('notes').dataset.s='?';vib([40,40,40]);if(m.chg)message(ta==='guet'?'Tu deviens le guetteur !':'Nouveau talent : '+TALENTS[ta].nom,true)}
  if((m.rs|0)>rs){rs=m.rs|0;perdu()}if(O.maj)O.maj(m.o,m);
  /* les papiers à lire aux autres */
  const N=m.notes||[],sig=N.map(n=>n.pour+n.tx+n.v).join('|'),nd=$('notes');if(nd.dataset.s!==sig){nd.dataset.s=sig;nd.innerHTML='';for(const n of N){const d=el('div','note'),a=el('div');a.appendChild(el('small','','À DIRE À '+n.pour.toUpperCase()));a.appendChild(document.createTextNode('Son '+n.tx));d.append(a,el('b',n.v.length>3?'long':'',n.v));nd.appendChild(d)}if(N.length&&!neuf)vib(30);toile()}
  const st=m.st||{n:1,np:0,nt:0,qui:[]},eq=$('equipe'),tp=st.np>=st.n;eq.className=tp?'go':'';eq.textContent=st.nt?st.nt+' sur '+st.n+' tiennent'+(st.nt<st.n?'… tous ensemble !':' !'):tp?(st.n>1?'Tous prêts : « 3, 2, 1 », et on tient ensemble !':'À toi de tenir !'):'Prêts : '+st.np+' sur '+st.n+(st.qui.length?' · on attend '+st.qui.join(', '):'')}
function pillage(m){montre('pillage');if(m.cle!==cle){cle=m.cle;pris=0;tenu=false;file=file.filter(f=>f[1]===cle);$('p_ico').innerHTML=svgTalent(TALENTS[ta]?ta:'bras');$('p_nom').textContent=moi.n;vib([60,40,60,40,120])}
  $('sac').textContent=euros(m.sac||0);$('p_quoi').textContent=tenu?'ON FILE !':'ATTRAPE !';$('p_val').textContent=(m.quoi||'')[0]+(m.quoi||'').slice(1).toLowerCase()+' : +'+euros(m.val||0);$('police').classList.toggle('on',!!m.pol);$('p_guet').textContent=m.pol?'Toi seul vois la police : préviens les autres à temps !':m.gu?'La police arrive… Demande à '+m.gu+' où elle est !':'';
  const st=m.st||{n:1,nt:0,qui:[]},eq=$('p_equipe');eq.className=st.nt?'go':'';eq.textContent=st.nt?st.nt+' sur '+st.n+' veulent filer'+(st.qui.length?' · on attend '+st.qui.join(', '):''):'Pour partir : tout le monde tient « On file ! » en même temps'}

/* ---------- prêt, raté, tenir, lâcher ---------- */
const travaille=t=>ta!=='guet'&&(tenu||!pret&&(t-derAct<.4||!!(O&&O.w&&O.w())));
function fini(){if(pret)return;pret=true;tPret=reel();geste('ok');vib([50,40,120])}
/* repéré, trop tard ou secoué : le verrou se resserre, il faut en refaire la fin (pas tout) */
function perdu(){pret=false;if(tenu)lache(true);if(O){if(O.relache)O.relache();else if(O.reset)O.reset()}}
function rate(k){pret=false;if(tenu)lache(true);geste('err',k)}
function tient(){const t=reel();if(tenu||!O||page!=='porte')return;if(ta==='guet'){if(bat<.2){message('Le brouilleur recharge…');return}}else if(!pret){message('Prépare d’abord ton verrou');return}else if(t<repos)return;tenu=true;tDeb=t;geste('d');vib(30)}
function lache(muet){if(!tenu)return;tenu=false;repos=reel()+1;if(muet!==true)geste('u')}
function tenable(b,bas,haut){b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}bas()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>haut()}
tenable($('tenir'),tient,()=>lache());
tenable($('file'),()=>{if(page!=='pillage'||tenu)return;tenu=true;geste('d');vib(30);$('p_quoi').textContent='ON FILE !'},()=>{if(!tenu)return;tenu=false;geste('u');$('p_quoi').textContent='ATTRAPE !'});
$('attrape').onpointerdown=e=>{e.preventDefault();if(page!=='pillage'||tenu)return;pris++;derAct=reel();vib(12);envoie(false)};

/* ---------- les outils ---------- */
const cv=$('cv'),x=cv.getContext('2d');let Sz=300,dpr=1;
function toile(){dpr=Math.min(2,devicePixelRatio||1);const p=$('porte');let libre=innerHeight*.45;if(p.classList.contains('on')){const cs=getComputedStyle(p),g=parseFloat(cs.rowGap)||10;let a=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);for(const e of p.children)if(e.id!=='zone'&&e.offsetHeight)a+=e.offsetHeight+g;libre=innerHeight-a}
  const z=Math.floor(clamp(Math.min(innerWidth-24,libre,440),190,440));if(z===Sz&&cv.width===Math.round(Sz*dpr))return;Sz=z;cv.style.width=cv.style.height=Sz+'px';cv.width=cv.height=Math.round(Sz*dpr)}addEventListener('resize',toile);
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}derAct=reel();if(O&&O.down)O.down(...pt(e),reel())};
cv.onpointermove=e=>{if(!e.buttons&&e.pointerType==='mouse')return;if(O&&O.move){derAct=reel();O.move(...pt(e),reel())}};
cv.onpointerup=cv.onpointercancel=e=>{if(O&&O.up)O.up()};
const TITRE='Titre,Impact,sans-serif',TEXTE='Texte,system-ui,sans-serif',MONO='Mono,ui-monospace,monospace',OR='#f3c552',VERT='#39e27a',ROUGE='#ff4a36';
const txt=(s,X,Y,z,col,f=TITRE,al='center')=>{x.font=(f===TEXTE?'600 ':'400 ')+z+'px '+f;x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;x.fillText(s,X,Y)};
const rr=(X,Y,w,h2,r)=>{x.beginPath();if(x.roundRect)x.roundRect(X,Y,Math.max(0,w),h2,Math.min(r,Math.max(0,w)/2));else x.rect(X,Y,w,h2)};
const OUTILS={
  /* Doigts de fée : chaque goupille monte et descend ; on touche quand elle passe dans le trait */
  croc(o){const n=o.n,P=[...Array(n)].map((_,i)=>({per:(1.9-.1*i)/o.vit*(.9+Math.random()*.25),ph:Math.random()*TAU,ok:false}));let i=0,nr=0,gel=0,sec=-9;const yz=.36,zh=o.tol*.85,y=(p,t)=>.5+.42*Math.sin(t*TAU/p.per+p.ph);
    return{aide:'Touche l’écran quand la goupille blanche passe dans le trait doré.',pr:()=>i/n,reset(){for(const q of P)q.ok=false;i=0;nr=0},relache(){const k=Math.max(0,n-2);for(let q=k;q<n;q++)P[q].ok=false;i=Math.min(i,k);nr=0},dbg:()=>({bon:i<n&&Math.abs(y(P[i],reel())-yz)<zh*.6}),
      down(X,Y,t){if(pret||t<gel)return;const p=P[i];if(Math.abs(y(p,t)-yz)<zh){p.ok=true;i++;nr=0;vib(25);if(i>=n)fini()}else{nr++;sec=t;vib([30,30,30]);if(nr>=3){nr=0;for(const q of P)q.ok=false;i=0;gel=t+1.3;rate('crochet')}else if(n>3&&i>0){i--;P[i].ok=false}}},
      draw(S,t){const X0=S*.12,W=S*.76,Y0=S*.16,H=S*.66,pw=W/n,dx=t-sec<.3?Math.sin(t*90)*S*.012:0;x.save();x.translate(dx,0);
        let g=x.createLinearGradient(0,Y0,0,Y0+H);g.addColorStop(0,'#d9b45c');g.addColorStop(1,'#8a6a22');x.fillStyle=g;rr(X0-S*.05,Y0-S*.06,W+S*.1,H+S*.12,S*.05);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;x.stroke();
        P.forEach((p,k)=>{const cx=X0+pw*(k+.5),yy=p.ok?yz:y(p,t),py=Y0+yy*H,cur=k===i&&!pret,hw=Math.min(pw*.3,S*.07);x.fillStyle='#090b0d';rr(cx-hw*1.2,Y0,hw*2.4,H,hw*.5);x.fill();
          /* ressort au-dessus, goupille */
          x.strokeStyle='#59636b';x.lineWidth=2;x.beginPath();for(let q=0;q<=10;q++){const yq=Y0+(py-S*.05-Y0)*q/10;x.lineTo(cx+(q%2?hw*.6:-hw*.6),yq)}x.stroke();
          x.fillStyle=p.ok?VERT:cur?'#ffffff':'#69747d';if(cur){x.shadowColor='#fff';x.shadowBlur=S*.04}rr(cx-hw,py-S*.05,hw*2,S*.1,S*.02);x.fill();x.shadowBlur=0;
          if(cur){x.fillStyle=OR;x.beginPath();x.moveTo(cx,Y0+H+S*.075);x.lineTo(cx-S*.03,Y0+H+S*.12);x.lineTo(cx+S*.03,Y0+H+S*.12);x.fill()}});
        x.fillStyle='rgba(243,197,82,.22)';x.fillRect(X0-S*.05,Y0+(yz-zh)*H,W+S*.1,2*zh*H);x.fillStyle=OR;x.fillRect(X0-S*.05,Y0+(yz-zh)*H-1.5,W+S*.1,3);x.fillRect(X0-S*.05,Y0+(yz+zh)*H-1.5,W+S*.1,3);x.restore();
        for(let k=0;k<3;k++){x.strokeStyle=k<3-nr?'#f4f1e8':'#3a4148';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(S*.05+k*S*.06,S*.035);x.lineTo(S*.08+k*S*.06,S*.085);x.stroke()}
        if(t<gel)txt('CROCHET CASSÉ…',S/2,S*.5,S*.1,ROUGE);else if(pret)txt('SERRURE CROCHETÉE',S/2,S*.955,S*.065,VERT);else txt(i+' / '+n,S*.9,S*.06,S*.07,'#a7b0b8')}}},
  /* Le Pirate : un code dont les chiffres sont chez les autres */
  hack(o,m){let cd=o.code,s=Array(o.n).fill(''),bon=Array(o.n).fill(false);const d=$('dom');$('cv').style.display='none';d.style.display='flex';const ec=el('div');ec.id='code';const pv=el('div','pave');d.append(el('p','petit','Verrou électronique'),ec,pv);
    const maj=()=>{ec.innerHTML='';const ici=s.findIndex(c=>!c);s.forEach((c,k)=>{const b=el('b',bon[k]||pret?'bon':k===ici?'ici':'',c||'');ec.appendChild(b)})};
    const touche=k=>{if(pret)return;derAct=reel();if(k==='Effacer'){for(let q=o.n-1;q>=0;q--)if(s[q]&&!bon[q]){s[q]='';break}}else if(k==='Valider'){if(s.some(c=>!c)){message('Il manque des chiffres');return}
          if(s.join('')===cd){maj();fini();maj();return}let nb=0;s.forEach((c,q)=>{if(c===cd[q]){bon[q]=true;nb++}else s[q]=''});maj();rate('code');return}
        else{const q=s.findIndex(c=>!c);if(q<0)return;s[q]=k;vib(12)}maj()};
    for(const k of['1','2','3','4','5','6','7','8','9','Effacer','0','Valider']){const b=el('button',k==='Valider'?'val':k==='Effacer'?'eff':'',k);b.type='button';b.onpointerdown=e=>{e.preventDefault();touche(k)};b.onclick=e=>{if(!e.detail)touche(k)};pv.appendChild(b)}maj();
    return{aide:m&&m.seul?'Ton code est écrit sur la grande image, sur ton boîtier.':'Demande tes chiffres à voix haute : ils sont sur les téléphones des autres.',pr:()=>s.filter(Boolean).length/o.n,tx:()=>s.map(c=>c?'*':'·').join(' '),reset(){s.fill('');bon.fill(false);maj()},relache(){let c=0;for(let q=o.n-1;q>=0&&c<2;q--)if(s[q]){s[q]='';bon[q]=false;c++}maj()},maj(o2){if(o2&&o2.code!==cd){cd=o2.code;s.fill('');bon.fill(false);maj()}},touche}},
  /* L'Anguille : le téléphone à plat, la bille dans le cercle */
  acro(o){let bx=.7,by=-.5,k=0,hors=0,fx=null,fy=0,dans=false,cx=0,cy=0,app=false;const g=o.g%7;
    return{aide:'Téléphone à plat, un pouce sur l’image : penche pour garder la bille dans le cercle.',pr:()=>pret?1:k,w:()=>app,reset(){k=0;hors=0},relache(){k=Math.min(k,.5);hors=0},dbg:()=>({cx,cy,k}),
      down(X,Y){app=true;fx=X;fy=Y},move(X,Y){fx=X;fy=Y},up(){app=false},
      tick(dt,t){if(o.vit&&!pret){cx=.5*Math.sin(t*o.vit*2.2+g);cy=.5*Math.sin(t*o.vit*3.1+g*2)}else{cx*=1-Math.min(1,dt*3);cy*=1-Math.min(1,dt*3)}let tx,ty;
        /* la bille roule vers le côté le plus bas */
        if(capteur){tx=-lx/9.81*2.6;ty=ly/9.81*2.6}else if(fx!==null){const R=Sz*.4;tx=(fx-Sz/2)/R+.13*Math.sin(t*1.7+g);ty=(fy-Sz*.465)/R+.13*Math.sin(t*2.3)}else{tx=bx;ty=by}
        const l=Math.hypot(tx,ty);if(l>1){tx/=l;ty/=l}bx+=(tx-bx)*Math.min(1,dt*12);by+=(ty-by)*Math.min(1,dt*12);const d=Math.hypot(bx-cx,by-cy);dans=d<o.r;
        if(!pret){if(app)k=clamp(k+(dans?dt/o.dur:-dt/o.dur*.6),0,1);if(k>=1)fini()}else{hors=d<o.r*1.8?0:hors+dt;if(hors>1.2){perdu();geste('ko');message('Tu as bougé : redescends !')}}},
      draw(S){const R=S*.4,C=S/2;x.save();x.translate(0,-S*.035);x.fillStyle='#07090b';x.beginPath();x.arc(C,C,R,0,TAU);x.fill();x.save();x.beginPath();x.arc(C,C,R,0,TAU);x.clip();
        x.strokeStyle='rgba(255,60,40,.55)';x.lineWidth=2;x.shadowColor='#ff3b2c';x.shadowBlur=8;for(const[a,b]of[[.3,.9],[1.9,-.6],[2.7,.4],[.9,-.2],[3.6,.75]]){x.beginPath();x.moveTo(C+Math.cos(a)*R*1.2+b*R*.3,C+Math.sin(a)*R*1.2);x.lineTo(C-Math.cos(a)*R*1.2+b*R*.3,C-Math.sin(a)*R*1.2);x.stroke()}x.shadowBlur=0;x.restore();
        x.strokeStyle='#2f3840';x.lineWidth=S*.025;x.beginPath();x.arc(C,C,R+S*.03,0,TAU);x.stroke();x.strokeStyle=VERT;x.beginPath();x.arc(C,C,R+S*.03,-PI/2,-PI/2+TAU*(pret?1:k));x.stroke();
        x.fillStyle=dans?'rgba(57,226,122,.3)':'rgba(57,226,122,.1)';x.strokeStyle=VERT;x.lineWidth=3;x.beginPath();x.arc(C+cx*R,C+cy*R,o.r*R,0,TAU);x.fill();x.stroke();
        const g2=x.createRadialGradient(C+bx*R-S*.012,C+by*R-S*.012,1,C+bx*R,C+by*R,S*.045);g2.addColorStop(0,'#fff');g2.addColorStop(1,dans?'#9dffc4':'#c9d2d9');x.fillStyle=g2;x.beginPath();x.arc(C+bx*R,C+by*R,S*.045,0,TAU);x.fill();x.restore();
        if(pret)txt('EN PLACE : NE TREMBLE PLUS',C,S*.965,S*.06,VERT);else if(!capteur)txt('Pas de capteur : glisse ton doigt vers le cercle',C,S*.965,S*.045,'#a7b0b8',TEXTE);else if(!app)txt('POSE TON POUCE ICI',C,S*.965,S*.06,'#fff')}}},
  /* Gros Bras : secouer pour pomper, l'aiguille dans le vert */
  bras(o){let p=0,vert=0,hors=0,tap=0;
    return{aide:'Secoue ton téléphone (ou tapote l’image) : garde l’aiguille dans le vert.',pr:()=>pret?1:vert/o.dur,w:()=>sm>3.5,reset(){vert=0;hors=0;p=Math.min(p,30)},relache(){vert=Math.min(vert,o.dur*.4);hors=0},dbg:()=>({p}),
      down(){tap+=6.5},
      tick(dt){p=clamp(p+clamp((sm-2.5)/9,0,1.7)*55*dt+tap-(p>0?o.fuite*(pret?.4:1)*dt:0),0,100);tap=0;const dans=p>=o.bas&&p<=o.haut;
        if(p>=95){p=30;vert=0;hors=0;rate('soupape');return}
        if(!pret){vert=dans?vert+dt:Math.max(0,vert-dt*.8);if(vert>=o.dur)fini()}else{hors=dans?0:hors+dt;if(hors>1.6){perdu();geste('ko');message('La pression est retombée')}}},
      draw(S){const C=S/2,Y=S*.62,R=S*.4,an=v=>PI+v/100*PI,arc=(a,b,col,l)=>{x.strokeStyle=col;x.lineWidth=l;x.beginPath();x.arc(C,Y,R,an(a),an(b));x.stroke()};x.lineCap='butt';
        arc(0,100,'#232a31',S*.09);arc(o.bas,o.haut,VERT,S*.09);arc(92,100,ROUGE,S*.09);for(let v=0;v<=100;v+=10){const a=an(v);x.strokeStyle='#8d979f';x.lineWidth=2;x.beginPath();x.moveTo(C+Math.cos(a)*R*.8,Y+Math.sin(a)*R*.8);x.lineTo(C+Math.cos(a)*R*.86,Y+Math.sin(a)*R*.86);x.stroke()}
        const a=an(p+(p>3?Math.sin(performance.now()/40)*.8:0));x.strokeStyle='#fff';x.lineWidth=S*.018;x.lineCap='round';x.beginPath();x.moveTo(C-Math.cos(a)*R*.1,Y-Math.sin(a)*R*.1);x.lineTo(C+Math.cos(a)*R*.92,Y+Math.sin(a)*R*.92);x.stroke();x.fillStyle=OR;x.beginPath();x.arc(C,Y,S*.045,0,TAU);x.fill();
        txt('PRESSION',C,S*.1,S*.06,'#a7b0b8');x.fillStyle='#232a31';rr(S*.2,Y+S*.13,S*.6,S*.045,S*.02);x.fill();x.fillStyle=VERT;rr(S*.2,Y+S*.13,S*.6*clamp(pret?1:vert/o.dur,0,1),S*.045,S*.02);x.fill();
        txt(pret?'VÉRIN EN PRESSION : TIENS-LA':p>o.haut?'TROP FORT !':p<o.bas?'SECOUE !':'COMME ÇA…',C,Y+S*.26,S*.075,pret?VERT:p>o.haut?ROUGE:p<o.bas?'#fff':VERT)}}},
  /* La Perceuse : appuyer pour percer, relâcher avant le rouge */
  perc(o){let p=0,ch=0,app=false,gel=0,rot=0;
    return{aide:'Garde le doigt sur l’écran pour percer. Relâche avant la surchauffe.',pr:()=>p,w:()=>app&&!pret,reset(){p=0;ch=0;app=false},relache(){p=Math.min(p,.75);app=false},dbg:()=>({p,ch}),
      down(){app=true},up(){app=false},
      tick(dt,t){const dur=o.z.some(z=>p>=z[0]&&p<z[1]);if(app&&!pret&&t>gel){p+=dt/o.dur*(dur?.55:1);ch+=o.chauffe*(dur?1.55:1)*dt;rot+=dt*26;if(navigator.vibrate&&(rot|0)%3===0)vib(8);if(ch>=100){ch=40;p=Math.max(0,p-.2);gel=t+1.4;app=false;rate('foret')}else if(p>=1){p=1;fini()}}else ch=Math.max(0,ch-42*dt)},
      draw(S,t){const X0=S*.1,W=S*.56,Y0=S*.2,H=S*.68,cx=X0+W/2;let g=x.createLinearGradient(X0,0,X0+W,0);g.addColorStop(0,'#6b757d');g.addColorStop(.5,'#aab3ba');g.addColorStop(1,'#5d676f');x.fillStyle=g;rr(X0,Y0,W,H,S*.02);x.fill();
        for(const z of o.z){x.fillStyle='#2b3238';x.fillRect(X0,Y0+z[0]*H,W,(z[1]-z[0])*H);x.save();x.beginPath();x.rect(X0,Y0+z[0]*H,W,(z[1]-z[0])*H);x.clip();x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=2;for(let q=-H;q<W;q+=S*.04){x.beginPath();x.moveTo(X0+q,Y0+z[1]*H);x.lineTo(X0+q+(z[1]-z[0])*H,Y0+z[0]*H);x.stroke()}x.restore();txt('ACIER DUR',cx,Y0+(z[0]+z[1])/2*H,S*.045,'#c9d2d9',TEXTE)}
        const py=Y0+p*H,bw=S*.06;x.fillStyle='#050607';x.fillRect(cx-bw,Y0,bw*2,p*H);
        /* le foret, qui tourne et vibre */
        const jx=app&&!pret&&t>gel?Math.sin(t*120)*1.5:0;x.fillStyle=t<gel?ROUGE:ch>70?'#ffb36a':'#dfe5ea';x.beginPath();x.moveTo(cx-bw*.8+jx,Y0-S*.12);x.lineTo(cx+bw*.8+jx,Y0-S*.12);x.lineTo(cx+bw*.8+jx,py-S*.03);x.lineTo(cx+jx,py+S*.025);x.lineTo(cx-bw*.8+jx,py-S*.03);x.fill();
        x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;for(let q=0;q<9;q++){const yy=Y0-S*.12+((q*S*.05+rot*S*.02)%(Math.max(1,py-Y0+S*.09)));x.beginPath();x.moveTo(cx-bw*.8+jx,yy);x.lineTo(cx+bw*.8+jx,yy+S*.025);x.stroke()}
        if(app&&!pret&&t>gel)for(let q=0;q<6;q++){x.fillStyle=q%2?'#ffd27a':'#fff';x.fillRect(cx+(Math.random()-.5)*S*.2,py-Math.random()*S*.08,3,3)}
        /* thermomètre */
        const TX=S*.8,TW=S*.085;x.fillStyle='#14191e';rr(TX-TW/2,Y0,TW,H,TW/2);x.fill();const hc=ch/100*H;x.fillStyle=ch>80?ROUGE:ch>50?'#ffb020':VERT;rr(TX-TW/2,Y0+H-hc,TW,Math.max(hc,1),TW/2);x.fill();x.fillStyle=ROUGE;x.fillRect(TX-TW*.8,Y0-2,TW*1.6,4);txt('CHAUD',TX,Y0-S*.06,S*.05,ch>80?ROUGE:'#a7b0b8');
        txt(Math.round(p*100)+' %',X0,S*.075,S*.1,'#fff',TITRE,'left');if(t<gel)txt('FORET FONDU !',S/2,S*.5,S*.1,ROUGE);else if(pret)txt('PERCÉ !',cx,S*.95,S*.07,VERT)}}},
  /* L'Oreille : la molette, et le signal qui grandit près du bon numéro */
  orei(o){let th=0,i=0,dw=0,da=null;const N=o.c.length,val=()=>((-th/TAU*60)%60+60)%60,ec=(a,b)=>{const d=Math.abs(a-b)%60;return Math.min(d,60-d)},ctr=()=>[Sz/2,Sz*.53];
    return{aide:'Tourne la molette. Le signal grandit près du bon numéro : arrête-toi dessus.',pr:()=>i/N,reset(){i=0;dw=0},relache(){i=Math.min(i,N-1);dw=0},dbg:()=>({i,v:val()}),
      down(X,Y){const[c1,c2]=ctr();da=Math.atan2(Y-c2,X-c1)},move(X,Y){if(da===null||pret)return;const[c1,c2]=ctr(),a=Math.atan2(Y-c2,X-c1);let d=a-da;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;th+=d;da=a},up(){da=null},
      tick(dt){if(pret)return;if(ec(val(),o.c[i])<=o.tol){dw+=dt;if(dw>=.65){i++;dw=0;vib([40,40,80]);if(i>=N)fini()}}else dw=Math.max(0,dw-dt*2)},
      draw(S){const[C,Y]=ctr(),R=S*.33,v=val(),d=pret?99:ec(v,o.c[i]),sg=pret?0:clamp(1-d/10,0,1);
        for(let k=0;k<N;k++){const X=C+(k-(N-1)/2)*S*.2;x.fillStyle=k<i?'#0c2a18':'#11161b';rr(X-S*.085,S*.025,S*.17,S*.115,S*.02);x.fill();x.strokeStyle=k<i?VERT:k===i?OR:'#333a41';x.lineWidth=2;x.stroke();txt(k<i?String(o.c[k]):'?',X,S*.088,S*.085,k<i?VERT:'#69747d',MONO)}
        let g=x.createRadialGradient(C-R*.3,Y-R*.3,R*.2,C,Y,R*1.15);g.addColorStop(0,'#f0cf7a');g.addColorStop(1,'#7a5c1c');x.fillStyle=g;x.beginPath();x.arc(C,Y,R*1.13,0,TAU);x.fill();x.fillStyle='#0b0e11';x.beginPath();x.arc(C,Y,R,0,TAU);x.fill();
        x.save();x.translate(C,Y);x.rotate(th);for(let k=0;k<60;k++){const a=k/60*TAU-PI/2,gd=k%5===0;x.strokeStyle=gd?'#f4f1e8':'#69747d';x.lineWidth=gd?2.5:1.2;x.beginPath();x.moveTo(Math.cos(a)*R*.97,Math.sin(a)*R*.97);x.lineTo(Math.cos(a)*R*(gd?.84:.9),Math.sin(a)*R*(gd?.84:.9));x.stroke();if(gd){x.save();x.rotate(a+PI/2);txt(String(k),0,-R*.7,S*.055,'#f4f1e8',MONO);x.restore()}}
        g=x.createRadialGradient(-R*.1,-R*.1,2,0,0,R*.45);g.addColorStop(0,'#cfd6dc');g.addColorStop(1,'#4d565e');x.fillStyle=g;x.beginPath();x.arc(0,0,R*.42,0,TAU);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=3;for(let k=0;k<12;k++){const a=k/12*TAU;x.beginPath();x.moveTo(Math.cos(a)*R*.3,Math.sin(a)*R*.3);x.lineTo(Math.cos(a)*R*.41,Math.sin(a)*R*.41);x.stroke()}x.restore();
        x.fillStyle=d<=o.tol?VERT:ROUGE;x.beginPath();x.moveTo(C,Y-R*1.02);x.lineTo(C-S*.035,Y-R*1.2);x.lineTo(C+S*.035,Y-R*1.2);x.fill();
        if(dw>0){x.strokeStyle=VERT;x.lineWidth=S*.02;x.beginPath();x.arc(C,Y,R*1.19,-PI/2,-PI/2+TAU*dw/.65);x.stroke()}
        /* le stéthoscope : des barres qui grandissent */
        const nb=15,bw=S*.72/nb;for(let k=0;k<nb;k++){const on=k/nb<sg,hh=S*.02+S*.07*(k/nb)*(on?1:.35)*(1+.2*Math.sin(performance.now()/60+k));x.fillStyle=on?(k>nb*.75?VERT:k>nb*.4?OR:'#d8dde2'):'#232a31';x.fillRect(S*.14+k*bw,S*.975-hh,bw*.7,hh)}
        if(pret)txt('COMBINAISON TROUVÉE',C,S*.94,S*.06,VERT);else if(d<=o.tol)txt('CLIC !',S*.9,S*.88,S*.07,VERT)}}},
  /* L'Œil : l'écran de surveillance. Le faisceau rouge est la caméra ; elle ne voit rien tant qu'on brouille. */
  guet(o,m){let cam=m.cam||{s:[],m:[],demi:15};const angle=T=>{let s=cam.s[0];if(!s)return null;for(const q of cam.s)if(q[0]<=T)s=q;return s[1]+s[2]*(T-s[0])};
    return{aide:'Préviens celui que le faisceau va toucher. Garde ton brouilleur pour le grand moment.',pr:()=>bat,maj(o2,m2){if(m2&&m2.cam)cam=m2.cam},
      draw(S,t){const ar=clamp(cam.ar||1,.7,2.2),rp=cam.rp||.6,Wm=S*.96,Hm=S*.7,h=Math.min(Hm,Wm/ar),w=h*ar,C=S/2,Y=S*.145+Hm/2,k=h/2,X0=C-w/2,Y0=Y-h/2,a=angle(t+(dh||0)),dm=cam.demi*PI/180;
        x.fillStyle='#061008';rr(X0,Y0,w,h,S*.025);x.fill();x.save();rr(X0,Y0,w,h,S*.025);x.clip();
        x.strokeStyle='rgba(57,226,122,.13)';x.lineWidth=1;const pas=h/6;x.beginPath();for(let q=C%pas;q<S;q+=pas){x.moveTo(q,Y0);x.lineTo(q,Y0+h)}for(let q=Y0+pas;q<Y0+h;q+=pas){x.moveTo(X0,q);x.lineTo(X0+w,q)}x.stroke();
        /* le faisceau tourne autour de la porte, comme sur la grande image */
        let touche=null,bientot=null;if(a!==null){x.fillStyle=tenu?'rgba(90,184,255,.16)':'rgba(255,60,40,.42)';x.beginPath();x.moveTo(C,Y);for(let q=0;q<=12;q++){const b=a-dm+2*dm*q/12;x.lineTo(C+Math.cos(b)*k*5,Y+Math.sin(b)*k*5)}x.closePath();x.fill();if(!tenu){x.strokeStyle='#ff5a44';x.lineWidth=2;x.stroke()}
          const sg=cam.s.filter(q=>q[0]<=t+(dh||0)).pop(),vt=sg?sg[2]:0;for(const b of cam.m){const d=Math.atan2(Math.sin(a-b.a),Math.cos(a-b.a));if(Math.abs(d)<dm+.09)touche=touche||b;else if(vt&&-d*Math.sign(vt)>0&&Math.abs(d)<dm+Math.abs(vt)*2)bientot=bientot||b}}
        x.fillStyle='#061008';x.strokeStyle='#39e27a';x.lineWidth=3;x.beginPath();x.arc(C,Y,rp*k,0,TAU);x.fill();x.stroke();txt('PORTE',C,Y,Math.min(S*.05,rp*k*.42),'#39e27a');
        for(const b of cam.m){const bw=Math.max(S*.17,b.w*w/2),bh=clamp(b.h*k*.9,S*.075,S*.13),X=C+b.x*w/2-bw/2,Yy=Y+b.z*k-bh/2,col=COULEURS[b.c][1],sous=touche===b&&!tenu;x.fillStyle=col;rr(X,Yy,bw,bh,S*.015);x.fill();if(sous||bientot===b){x.strokeStyle=sous?'#fff':OR;x.lineWidth=sous?4:3;x.stroke()}
          txt(b.n.toUpperCase().slice(0,8),X+bw/2,Yy+bh*.54,Math.min(bh*.62,bw*.26),encre(col));x.fillStyle=b.e===2?'#fff':b.e===1?VERT:'#4a525a';x.strokeStyle='#061008';x.lineWidth=2;x.beginPath();x.arc(X+bw-S*.012,Yy+S*.012,S*.022,0,TAU);x.fill();x.stroke()}
        x.restore();const al=touche&&!tenu?'STOP, '+touche.n.toUpperCase()+' !':tenu?'CAMÉRA AVEUGLE':bientot?'ATTENTION, '+bientot.n.toUpperCase()+'…':'RIEN À SIGNALER';txt(al,C,S*.075,S*.085,touche&&!tenu?ROUGE:tenu?'#5ab8ff':bientot?OR:'#39e27a');
        x.fillStyle='#14191e';rr(S*.3,S*.915,S*.66,S*.055,S*.027);x.fill();x.fillStyle=bat<.2?ROUGE:'#5ab8ff';rr(S*.3,S*.915,S*.66*bat,S*.055,S*.027);x.fill();txt('BROUILLEUR',S*.03,S*.945,S*.05,'#a7b0b8',TITRE,'left')}}}};

/* ---------- boucle d'affichage ---------- */
let derI=reel();
function image(){const t=reel(),dt=clamp(t-derI,0,.1);derI=t;
  if(page==='porte'&&O&&S&&S.o){if(O.tick)O.tick(dt,t);const o=S.o,g=ta==='guet';
    if(g){if(tenu){bat-=dt/o.bat;if(bat<=0){bat=0;lache();message('Brouilleur à plat !')}}else bat=Math.min(1,bat+dt/o.rech)}
    else{if(tenu&&t-tDeb>o.tenir){lache();message('Ça glisse ! On recommence ensemble')}if(pret&&o.expire&&t-tPret>o.expire){perdu();geste('ko');message('Ton verrou se resserre : refais la fin !')}}
    if(O.draw){x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,Sz,Sz);O.draw(Sz,t)}
    /* le grand bouton */
    const b=$('tenir'),sp=b.lastElementChild,bar=b.firstElementChild,libre=g?bat>=.2:pret&&t>=repos;b.className='tenir'+(tenu?' bas':libre?'':' off');
    const lab=tenu?(g?'Ça brouille !':'Ne lâche pas !'):g?(bat<.2?'Recharge…':'Brouiller'):pret?(t<repos?'…':'Je tiens !'):'Prépare ton verrou';if(sp.textContent!==lab)sp.textContent=lab;bar.style.transform='scaleX('+(tenu?(g?1-bat:clamp((t-tDeb)/o.tenir,0,1)):0)+')';
    const ai=$('aide'),reste=pret&&!g&&o.expire?Math.ceil(o.expire-(t-tPret)):0,tx=pret&&!g?'PRÊT !'+(reste&&reste<=20?' Encore '+reste+' s':' Attends le signal'):O.aide||'';if(ai.textContent!==tx){ai.textContent=tx;ai.className=pret&&!g?'pret':''}
    if(S.fin){const r=Math.max(0,Math.ceil(S.fin-(t+(dh||0)))),c=Math.floor(r/60)+':'+String(r%60).padStart(2,'0'),e=$('t_chrono');if(e.textContent!==c){e.textContent=c;$('t_ch').classList.toggle('rouge',r<30)}}}
  else if(page==='pillage'&&S){$('attrape').classList.toggle('off',tenu);$('file').className='tenir'+(tenu?' bas':'');if(S.pol){const r=S.pol-(t+(dh||0)),p=$('police');p.classList.toggle('pres',r<8);$('pol_tx').textContent=r<1.5?'La police':'Police à';$('pol_m').textContent=r<1.5?'EST LÀ !':Math.max(0,Math.round(r*3.2)*10)+' m';$('pol_j').style.transform='scaleX('+clamp(1-r/45,0.03,1)+')'}}
  envoie(false);if(ok&&vu&&t-vu>6)etat('L’écran ne répond plus… vérifie qu’il est allumé.');requestAnimationFrame(image)}
requestAnimationFrame(image);setInterval(()=>{if(document.hidden)envoie(false)},500);
window.__manette={moi,mouvement,geste,fini,rate,tient,lache,get S(){return S},get O(){return O},get page(){return page},get pret(){return pret},get tenu(){return tenu},get dh(){return dh},get file(){return file},get direct(){return direct},get ta(){return ta},set sm(v){sm=v},set capteur(v){capteur=v},penche(a,b){capteur=true;lx=a;ly=b}};
}
