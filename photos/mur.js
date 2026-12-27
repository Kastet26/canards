/* Le mur de photos : l'affichage seul. Des guirlandes en travers du mur, des polaroïds pendus par des pinces à linge.
   - Une photo qui arrive : un éclair, elle sort en grand et se développe, puis va s'accrocher.
   - Entre deux arrivées : les photos se relaient sur les fils (toutes passent), et de temps en temps l'une revient devant, en grand.
   - Une place libre porte une idée de photo.
   ecran.js lui donne l'album (pose, arrive, retire) et la grande image (MUR.grande). Tout se mesure en u = un centième de la hauteur. */
const MUR=(()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),now=()=>performance.now()/1000;
const coul=i=>(COULEURS[i]||COULEURS[0])[1],SVG='http://www.w3.org/2000/svg',COEUR='M12 21s-7.500-4.600-9.600-9.200C.800 8 2.800 4.500 6.300 4.500c2 0 3.600 1 4.700 2.600l1 1.400 1-1.400c1.100-1.600 2.700-2.600 4.700-2.600 3.500 0 5.500 3.500 3.900 7.300C19.500 16.400 12 21 12 21z';
/* les idées de photo des places libres */
const IDEES=IMAGE.IDEES;
const T={grande:async()=>'',surVedette(){}},F=new Map(),vus=new Map(),file=[];
let u=8,W=0,H=0,G=null,R=[],reg={taille:0,rythme:1},enCours=false,fige=false,nIdee=Math.random()*IDEES.length|0,nTour=0,tTour=0,depuisVedette=0;
const hasard=id=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return((h>>>0)%2001)/1000-1};
const cadre=f=>!f?.8:f.w/f.h>1.18?4/3:f.w/f.h<.86?.75:1,large=it=>G.hp*(cadre(it.f)+.1);

/* ---------- la place de chaque chose ---------- */
function mesure(){W=innerWidth;H=innerHeight;const debout=H>W*1.1;u=debout?W/64:Math.min(H/100,W/122);const Wu=W/u,Hu=H/u,n=debout?(reg.taille?4:3):(reg.taille?3:2);
  /* la carte du QR code, en bas à droite (en bas, couchée, sur un écran debout) : sa hauteur suit son texte. Sans QR code (les écrans de la soirée),
     elle n'a que deux lignes : elle reste petite, en bas à droite, même debout, et les photos gardent toute la hauteur. */
  const couche=debout&&!(window.APPLIS&&APPLIS.sansQR);
  const s=document.documentElement.style;s.setProperty('--u',u+'px');const q=couche?19:n>2||debout?15.500:20,cw=couche?Math.min(58,Wu-8):q+6,cx=couche?(Wu-cw)/2:Wu-3.200-cw,c=$('carte');
  c.classList.toggle('couchee',couche);c.style.cssText=`left:${cx*u}px;bottom:${3*u}px;width:${cw*u}px;--q:${q*u}px`;
  const ch=c.offsetHeight/u,carte={x:cx,y:Hu-3-ch,w:cw,h:ch,q},haut=4.500,bas=couche?carte.y-1:Hu-2.500,pas=(bas-haut)/n,hp=(pas-7.200)/1.27,fleche=2.200;
  const rangs=[...Array(n)].map((_,r)=>{const y=haut+r*pas,sous=y+2+1.27*hp+fleche>carte.y-1&&!couche;return{y,x0:3.500,x1:sous?carte.x-3.500:Wu-3.500}});
  G={Wu,Hu,debout,n,hp,pas,fleche,rangs,carte};
  s.setProperty('--hp',hp*u+'px');
  /* les fils et leurs petites lampes */
  const f=$('fils');f.setAttribute('viewBox',`0 0 ${W} ${H}`);f.replaceChildren(...rangs.map(g=>{const p=document.createElementNS(SVG,'path');p.setAttribute('d',`M${-2*u},${g.y*u} Q${W/2},${(g.y+2*fleche)*u} ${W+2*u},${g.y*u}`);return p}));
  const TEINTES=['#ffd9a0','#ffc978','#ffe6bf','#ffb7a0','#ffd9a0','#bfe6dc'],L=[];rangs.forEach((g,r)=>{const k=Math.round(Wu/9.500);for(let i=0;i<k;i++){const x=(i+.5+.22*hasard('l'+r+'-'+i))*Wu/k,b=el('i');
    b.style.cssText=`left:${x*u}px;top:${(fil(r,x)+.35)*u}px;--l:${TEINTES[(i+r*2)%TEINTES.length]};--d:${3.2+1.8*Math.abs(hasard('d'+i+r))}s;--r:${-4*Math.abs(hasard('r'+r+i))}s`;L.push(b)}});$('lampes').replaceChildren(...L);
  if(R.length!==n){for(const g of R)for(const it of g)it.e.remove();R=rangs.map(()=>[])}
  document.body.classList.add('fige');for(let r=0;r<n;r++)ajuste(r);requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('fige')));qr()}
const fil=(r,x)=>G.rangs[r].y+G.fleche*(1-(2*x/G.Wu-1)**2);

/* ---------- les polaroïds ---------- */
function fabrique(it){const e=el('div','polaroid'),b=el('div','balance'),fe=el('div','feuille'),c=el('div','cliche'),bas=el('div','bas'),h=hasard(it.id);
  e.style.setProperty('--fa',cadre(it.f));b.style.cssText=`--ba:${.5+.7*Math.abs(h)}deg;--bd:${5.5+3*Math.abs(hasard(it.id+'d'))}s;--br:${-6*Math.abs(hasard(it.id+'r'))}s`;
  if(it.f){const im=el('img');im.alt='';im.draggable=false;im.src=it.f.url;c.append(im);texte(bas,it.f,cadre(it.f))}else{e.classList.add('vide');c.append(el('span','',it.v[0]));bas.append(el('b','',it.v[1]))}
  fe.append(c,bas);b.append(el('i','pince'),fe);e.append(b);return e}
/* sur le fil, la légende tient toujours : sur une ligne si elle est courte, sinon sur deux, plus petite (fa = largeur du cliché, en hauteurs de photo) */
function texte(bas,f,fa){const n=(f.leg||'').length,l=el('b',n>24?'long':'',f.leg||''),q=el('span','qui'),d=el('i');
  if(fa&&n){const L=fa*.94,s1=L/(n*.4);if(s1>=.08)l.style.cssText=`font-size:calc(var(--hp)*${Math.min(.108,s1).toFixed(3)});white-space:nowrap;display:block`;else l.style.cssText=`font-size:calc(var(--hp)*${clamp(L/(n*.23),.056,.078).toFixed(3)});line-height:.98`}d.style.background=coul(f.c);q.append(d,f.n||'Invité');if(f.co&&f.co.length)q.append(el('em','','♥ '+f.co.length));bas.className='bas'+(f.leg?'':' sans');bas.replaceChildren(l,q)}
const surLeMur=id=>{for(const g of R)for(const it of g)if(it.id===id)return it;return null};
const dehors=()=>[...F.values()].filter(f=>!surLeMur(f.id)).sort((a,b)=>(vus.get(a.id)||0)-(vus.get(b.id)||0)||b.t-a.t);
function accroche(r,i,f,cache){const it=f?{id:f.id,f}:{id:'vide'+(nIdee++),v:IDEES[nIdee%IDEES.length]};it.r=r;it.depuis=now();it.e=fabrique(it);if(cache)it.e.classList.add('attend');else it.e.classList.add('entre');
  if(f)vus.set(f.id,Date.now());R[r].splice(i,0,it);$('photos').append(it.e);setTimeout(()=>it.e.classList.remove('entre'),1000);return it}
function decroche(it){const g=R[it.r],i=g.indexOf(it);if(i>=0)g.splice(i,1);it.e.classList.add('tombe');it.e.classList.remove('attend');setTimeout(()=>it.e.remove(),900)}
/* un fil garde ce qui tient dans sa largeur : le plus ancien cède sa place, et s'il reste de la place on complète */
function ajuste(r,garde){const g=R[r],rang=G.rangs[r],dispo=rang.x1-rang.x0,ecart=2.600,occupe=()=>g.reduce((s,it)=>s+large(it)+ecart,0);
  while(g.length>1&&occupe()>dispo+ecart){const v=g.filter(it=>it!==garde).sort((a,b)=>(a.f?1:0)-(b.f?1:0)||a.depuis-b.depuis)[0];if(!v)break;decroche(v)}
  for(let k=0;k<12;k++){const libre=dispo+ecart-occupe(),f=dehors().find(f=>G.hp*(cadre(f)+.1)+ecart<=libre);if(f){accroche(r,g.length,f);continue}if(G.hp*.9+ecart<=libre&&!dehors().length){accroche(r,Math.random()*(g.length+1)|0);continue}break}
  /* répartis le long du fil, chacun pend là où le fil passe */
  const total=g.reduce((s,it)=>s+large(it),0),e=g.length>1?Math.min(8,(dispo-total)/(g.length-1)):0;let x=rang.x0+(dispo-total-e*(g.length-1))/2;
  for(const it of g){const w=large(it),cx=x+w/2,pente=-G.fleche*4*(2*cx/G.Wu-1)/G.Wu;it.x=x*u;it.y=(fil(r,cx)+.9)*u;it.w=w*u;it.h=G.hp*1.27*u;it.a=hasard(it.id)*2.600+Math.atan(pente)*28;
    it.e.style.transform=`translate(${it.x}px,${it.y}px) rotate(${it.a}deg)`;x+=w+e}}

/* ---------- la vie du mur ---------- */
function pose(L){for(const g of R)for(const it of g)it.e.remove();R=G.rangs.map(()=>[]);F.clear();for(const f of L)F.set(f.id,f);document.body.classList.add('fige');for(let r=0;r<G.n;r++)ajuste(r);requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('fige')))}
function place(f,cache){let it=surLeMur(f.id);if(it)return it;const tous=R.flat().filter(x=>!x.vedette),v=tous.filter(x=>!x.f).sort(()=>Math.random()-.5)[0]||tous.sort((a,b)=>a.depuis-b.depuis)[0];if(!v){it=accroche(0,0,f,cache);ajuste(0,it);return it}
  const r=v.r,i=R[r].indexOf(v);decroche(v);it=accroche(r,i,f,cache);ajuste(r,it);return it}
/* quelqu'un envoie dix photos d'un coup : les premières passent devant en grand, les autres s'accrochent sans bruit */
function arrive(f,discret){F.set(f.id,f);if(discret||fige||file.length>=3){if(!surLeMur(f.id)&&R.flat().some(x=>!x.f))place(f);return}file.push(f.id);suite()}
function retire(id){F.delete(id);vus.delete(id);const it=surLeMur(id);if(it){decroche(it);ajuste(it.r)}const i=file.indexOf(id);if(i>=0)file.splice(i,1)}
function change(f){F.set(f.id,f);const it=surLeMur(f.id);if(it){it.f=f;texte(it.e.querySelector('.bas'),f,cadre(f))}}
/* à tour de rôle : une photo qui attend prend la place de la plus ancienne */
function tour(){if(enCours||fige||document.hidden)return;const T0=now(),pas=[15,9,5.500][reg.rythme]||9;if(T0-tTour<pas)return;tTour=T0;
  if(file.length)return suite();const vraies=R.flat().filter(it=>it.f);
  if(vraies.length&&(++nTour%4===0||!dehors().length)&&T0-depuisVedette>pas*2.500){const it=vraies.sort((a,b)=>(vus.get(a.id+'v')||0)-(vus.get(b.id+'v')||0)||Math.random()-.5)[0];vus.set(it.id+'v',Date.now());return vedette(it.f,false)}
  const f=dehors()[0];if(f)place(f)}
setInterval(tour,500);
function suite(){if(enCours||fige)return;const id=file.shift(),f=id&&F.get(id);if(f)vedette(f,true);else if(file.length)suite()}

/* ---------- à l'honneur ---------- */
async function vedette(f,neuve){enCours=true;depuisVedette=now();const it=place(f,neuve);it.vedette=true;let url='';try{url=await T.grande(f.id)}catch(e){}
  if(!F.has(f.id)){it.vedette=false;enCours=false;return suite()}
  const a=clamp(f.w/f.h,.62,1.9),pied=(f.leg&&f.leg.length>24?16:13.500),hi=Math.min(G.Hu-pied-16,(G.Wu-12)/a),wi=hi*a,bw=(wi+4.400)*u,bh=(hi+2.200+pied)*u,bx=(W-bw)/2,by=Math.max(10.500*u,(H-bh)/2+2*u);
  const v=$('vedette'),fe=el('div','feuille'),c=el('div','cliche'),im=el('img'),bas=el('div','bas');im.alt='';im.src=url||f.url;c.style.cssText=`width:${wi*u}px;height:${hi*u}px`;c.append(im);texte(bas,f);
  if(f.t){const h=new Date(f.t);bas.querySelector('.qui').append(' · '+h.getHours()+' h '+String(h.getMinutes()).padStart(2,'0'))}fe.append(c,bas);v.replaceChildren(fe);v.className=neuve?'neuve':'';
  const versFil=()=>`translate(${it.x+it.w/2-bw/2}px,${it.y+it.h/2-bh/2}px) rotate(${it.a}deg) scale(${it.w/bw})`,devant=`translate(${bx}px,${by}px) rotate(${-1.2+hasard(f.id)}deg)`;
  v.style.transition='none';v.style.transform=neuve?`translate(${bx}px,${H*1.05}px) rotate(-9deg) scale(.7)`:versFil();v.hidden=false;it.e.classList.add('attend');void v.offsetWidth;
  v.style.transition='transform .95s cubic-bezier(.25,1.05,.4,1)';v.style.transform=devant;$('voile').classList.add('on');
  const et=$('etiquette');et.textContent=neuve?'Nouvelle photo de '+(f.n||'un invité'):'À l’honneur';et.style.setProperty('--c',neuve?coul(f.c):'#fbf8f1');et.style.setProperty('--t',neuve&&[9,2,6,10].includes(f.c)?'#fff':'#1b1d21');et.classList.add('on');
  if(neuve){const e=$('eclair');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}T.surVedette(f,neuve);
  const mots=(f.leg||'').split(/\s+/).length,duree=(neuve?8:6.500)+Math.min(5,mots*.5)-(file.length>2?3:0);
  await new Promise(r=>setTimeout(r,duree*1000));
  const la=surLeMur(f.id)===it;$('voile').classList.remove('on');et.classList.remove('on');v.style.transition='transform .9s cubic-bezier(.5,0,.3,1),opacity .3s .7s';if(la){v.style.transform=versFil()}else{v.style.opacity=0}
  await new Promise(r=>setTimeout(r,930));it.e.classList.remove('attend');it.vedette=false;v.hidden=true;v.style.opacity='';v.replaceChildren();if(url&&url!==f.url)URL.revokeObjectURL(url);enCours=false;tTour=now();if(file.length)setTimeout(suite,500)}

/* ---------- le reste ---------- */
function coeur(id,c){const it=surLeMur(id),ca=G.carte,x=it?it.x+it.w/2:(ca.x+ca.w/2)*u,y=it?it.y+it.h*.4:(ca.y+2)*u,s=document.createElementNS(SVG,'svg'),p=document.createElementNS(SVG,'path');s.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',COEUR);p.setAttribute('fill',c||'#e8423a');p.setAttribute('stroke','#fff');p.setAttribute('stroke-width','1.2');s.append(p);
  s.style.cssText=`left:${x+(Math.random()-.5)*8*u}px;top:${y}px;--z:${5+Math.random()*4};--dt:${2.6+Math.random()*1.4}s;--dx:${(Math.random()-.5)*26*u}px;--rz:${(Math.random()-.5)*50}deg`;$('coeurs').append(s);setTimeout(()=>s.remove(),4200)}
let adresse='';function qr(url){if(url!==undefined)adresse=url;if(!adresse)return;dessineQr($('qr'),adresse)}
function dessineQr(cv,url){const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),k=Math.max(4,Math.ceil(cv.getBoundingClientRect().width*(devicePixelRatio||1)/(n+2))),x=cv.getContext('2d');cv.width=cv.height=(n+2)*k;x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#16181b';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+1)*k,(i+1)*k,k,k)}
const pl=(n,m,ms)=>n+' '+(n>1?ms||m+'s':m);
function compte(){const n=F.size,g=new Set([...F.values()].map(f=>f.pid)).size;$('compte').textContent=n?pl(n,'photo')+(g>1?' · '+pl(g,'photographe'):''):'À toi la première !'}
function muet(t,d){const m=$('muet');m.hidden=!t;if(t)m.replaceChildren(el('b','',t),d||'')}
let tAnn=0;function annonce(t,c){if(enCours)return;const et=$('etiquette');et.textContent=t;et.style.setProperty('--c',c||'#fbf8f1');et.style.setProperty('--t','#1b1d21');et.classList.add('on');clearTimeout(tAnn);tAnn=setTimeout(()=>{if(!enCours)et.classList.remove('on')},5500)}
addEventListener('resize',()=>{clearTimeout(mesure.t);mesure.t=setTimeout(()=>{if(G)mesure()},150)});
Object.assign(T,{mesure,pose,arrive,retire,change,coeur,qr,dessineQr,compte,muet,annonce,coul,el,pl,F,regle(r){const t=reg.taille;reg={...reg,...r};if(G&&reg.taille!==t)mesure()},fige(v){fige=v;if(!v)suite()},IDEES});
Object.defineProperties(T,{G:{get:()=>G},R:{get:()=>R},enCours:{get:()=>enCours},u:{get:()=>u}});return T})();
