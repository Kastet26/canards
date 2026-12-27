/* Le bar au mur : l'affichage, et rien d'autre. MUR.montre(E) reçoit exactement ce que reçoivent les téléphones, si bien que le même dessin
   sert à l'écran qui tient le bar et à ceux qui le recopient (télé, PC).
   - Un grand verre à gauche, photographié sur un papier de couleur : toute la page prend cette couleur.
   - Au milieu, qui prépare pour qui, et la recette, lisible depuis le plan de travail.
   - À droite, les bons de commande piqués l'un sous l'autre, et la carte au QR code.
   Ce qu'on montre, par ordre d'importance : un verre qui vient d'être prêt, les verres en préparation (à tour de rôle), la première commande
   qui attend, et quand le bar est calme, la carte, un verre après l'autre. */
const MUR=(()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),T=()=>performance.now()/1000,
  pl=(n,m)=>n+' '+m+(n>1?'s':''),coul=c=>(COULEURS[c]||COULEURS[0])[1];
/* un texte se lit toujours : encre noire sur les couleurs claires, blanche sur les autres */
const lum=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const teinte=k=>TEINTES[imageDe(k)]||'#1f5b46',encre=k=>lum(teinte(k))>.36?'#1d1418':'#ffffff';
function ruban(t,c,cl){const e=el('span','ruban'+(cl?' '+cl:''),t);e.style.setProperty('--c',c);const cl_=lum(c)>.27;e.style.setProperty('--t',cl_?'#1d1418':'#fff');e.style.setProperty('--o',cl_?'rgba(255,255,255,.35)':'rgba(0,0,0,.38)');return e}
const photo=(k,petit)=>'img/'+(petit?'p/':'')+imageDe(k)+'.webp'; // imageDe (carte.js) : une boisson ajoutée par l'hôte emprunte la photo d'une autre

/* ---------- la place de chaque chose, en centièmes de hauteur ---------- */
let G=null,E=null,sur={},cache=false;
function mesure(){const W=innerWidth,H=innerHeight,debout=W/H<1.05,u=debout?Math.min(W/100,H/140):Math.min(H/100,W/150),w=W/u,h=H/u,m=5,g={u,w,h,debout,m};document.body.classList.toggle('debout',debout);
  g.th=12.6;g.pas=14.2;
  if(!debout){g.cw=Math.min(36,w*.215);g.ch=g.cw+4.5;g.cx=w-m-g.cw;g.cy=h-m-g.ch;g.bx=g.cx;g.by=m+6;g.bw=g.cw;g.n=Math.max(1,Math.floor((g.cy-3-g.by+1.8)/g.pas));
    g.P=Math.min(h*.9,(g.cx-m)*.5);g.px=m-3;g.py=(h-g.P)*.4;g.tx=g.px+g.P+2;g.ty=m+3;g.tw=g.cx-5-g.tx;g.tH=h-m-4-g.ty;g.fil=[m,h-m-3,g.P-4]}
  else{g.cw=30;g.ch=34.5;g.cx=w-m-g.cw;g.cy=h-m-g.ch;g.bx=m;g.by=g.cy+6;g.bw=g.cx-m-3;g.n=Math.max(1,Math.floor((g.ch-6+1.8)/g.pas));
    g.P=Math.min(w*.84,h*.4);g.px=(w-g.P)/2;g.py=0;g.tx=m;g.ty=g.P*.94;g.tw=w-2*m;g.tH=g.cy-4-g.ty;g.fil=[m,h-2.6,g.bw]}
  g.q=g.cw-10.5;G=g;const r=document.documentElement.style,px=v=>v*u+'px',pose=(e,x,y,l,ht)=>{const s=$(e).style;s.left=px(x);s.top=px(y);if(l)s.width=px(l);if(ht)s.height=px(ht)};
  r.setProperty('--u',u+'px');r.setProperty('--P',px(g.P));r.setProperty('--q',px(g.q));
  $('rubans').style.setProperty('--rmax','calc(var(--u)*'+(g.tx>m+1?g.tx-2:w-m)+')'); /* un ruban ne passe pas sur le texte */
  pose('photo',g.px,g.py);pose('texte',g.tx,g.ty,g.tw);pose('carte',g.cx,g.cy,g.cw,g.ch);pose('suivre',g.bx,g.by-5.4);pose('fil',...g.fil);
  for(const b of bons.values())place(b,b.rang,true);ajuste();if(E)dessine(true)}

/* ---------- le grand verre et son texte ---------- */
let heros='',img=0,tourne=0,rang=0,fete=null;
function ajuste(){if(!G)return;const b=$('texte'),t=$('ti'),h=G.tH*G.u,l=G.tw*G.u,r=document.documentElement.style;let z=G.debout?12:14.5,k=1;
  const haut=()=>[...b.children].reduce((s,e)=>{if(e.hidden)return s;const c=getComputedStyle(e);return s+e.offsetHeight+parseFloat(c.marginTop)+parseFloat(c.marginBottom)},0);
  const pose=()=>{t.style.fontSize=z*G.u+'px';$('recette').style.setProperty('--z',3.3*k);$('phrase').style.setProperty('--z',3.7*k)};pose();
  while((t.scrollWidth>l+1||t.offsetHeight>z*G.u*2.2)&&z>5){z*=.95;pose()}
  for(let i=0;i<40&&haut()>h+1;i++){if(i%2&&z>7)z*=.95;else k*=.96;pose()}}
function vide(e){e.replaceChildren();return e}
function ecrit(h){const b=h.b,dans=$('sur');vide(dans);$('phrase').classList.remove('gros');vide($('ingr'));vide($('gestes'));let recette=true,phrase='';
  const manque=new Set(E.m||[]);
  if(h.t==='ferme'){$('ti').textContent='Le bar ouvre bientôt';phrase='Il reste à dire ce qu’il y a au bar : touche l’écran, puis « Ce qu’il y a au bar ».';recette=false}
  else{const o=h.o;$('ti').textContent=b.n;
    if(h.t==='pret'){dans.append(el('span','pastille','C’est prêt !'),ruban(o[3],coul(o[4])));phrase=o[6]&&o[6]!==o[2]?'Ton verre t’attend au bar, préparé par '+o[7]+'.':'Ton verre t’attend au bar.';recette=false;$('phrase').classList.add('gros')}
    else if(h.t==='prepa'){if(o[6]===o[2])dans.append(ruban(o[3],coul(o[4])),'prépare son verre');else dans.append(ruban(o[7],coul(o[8])),'prépare pour',ruban(o[3],coul(o[4])))}
    else if(h.t==='attente'){dans.append('Commandé par',ruban(o[3],coul(o[4])),el('span','pastille','Qui s’en occupe ?'))}
    else{dans.append('À la carte');if(b.s)dans.append(el('span','pastille','Sans alcool'));if(b.c)dans.append(el('span','pastille','Servi chaud'));phrase=b.d}
    if(recette||h.t==='carte'){for(const[d,t,k,f]of b.i){if(f&&k&&manque.has(k))continue;const q=el('span','',t);if(f)q.append(el('i','',' · si tu veux'));$('ingr').append(el('b','',d),q)}}
    if(recette&&h.t!=='carte')for(const p of b.p)$('gestes').append(el('li','',p))}
  $('phrase').textContent=phrase;$('phrase').hidden=!phrase;$('ingr').hidden=!$('ingr').children.length;$('gestes').hidden=!$('gestes').children.length;$('recette').hidden=$('ingr').hidden&&$('gestes').hidden;ajuste()}
function montreHeros(h,vite){const cle=h.t+'|'+(h.o?h.o[0]+'|'+h.o[5]+'|'+h.o[6]:h.b?h.b.k:'')+'|'+(E.m||[]).join(); /* ce qui manque au bar change les lignes « si tu veux » */if(cle===heros)return;const meme=heros.split('|')[1]===cle.split('|')[1]&&h.o;heros=cle;
  const k=h.b?h.b.k:'pommechaude',r=document.documentElement.style;r.setProperty('--fond',teinte(k));r.setProperty('--encre',encre(k));document.querySelector('meta[name=theme-color]').content=teinte(k);
  const a=$('ph'+img),src=photo(k);if(!a.src.endsWith(src)){const n=$('ph'+(img^=1)),o=a;n.onload=()=>{n.classList.add('on');o.classList.remove('on')};n.src=src;if(n.complete&&n.naturalWidth)n.onload()}else a.classList.add('on');
  if(h.t==='pret'){$('photo').classList.remove('pret');$('photo').offsetWidth;$('photo').classList.add('pret')}
  for(const b of bons.values())b.e.classList.toggle('ici',!!h.o&&b.k===h.o[0]);
  clearTimeout(montreHeros.t);if(vite||meme||!$('ti').textContent){ecrit(h);$('texte').classList.remove('change')}else{$('texte').classList.add('change');montreHeros.t=setTimeout(()=>{ecrit(h);$('texte').classList.remove('change')},380)}}
function choisit(){if(!E)return null;const c=E.c||[],t=T();
  if(fete){const o=c.find(x=>x[0]===fete.k);if(o&&o[5]===2&&t<fete.fin)return{t:'pret',o,b:BOISSON[o[1]]};fete=null}
  const prep=c.filter(x=>x[5]===1&&BOISSON[x[1]]),att=c.filter(x=>x[5]===0&&BOISSON[x[1]]),L=prep.length?prep:att.slice(0,1);
  if(L.length){const o=L[Math.floor(t/11)%L.length];return{t:o[5]?'prepa':'attente',o,b:BOISSON[o[1]]}}
  const manque=new Set(E.m||[]),D=CARTE.filter(b=>servable(b,manque,E.sa));if(!D.length)return{t:'ferme'};
  if(!cache&&t-tourne>10){tourne=t;rang++}return{t:'carte',b:D[rang%D.length]}}

/* ---------- les bons ---------- */
const bons=new Map();
function place(b,r,net){b.rang=r;const x=G.bx*G.u,y=(G.by+r*G.pas)*G.u,a=(b.k%5-2)*.5;b.e.style.width=G.bw*G.u+'px';b.e.style.height=G.th*G.u+'px';if(net)b.e.style.transition='none';b.e.style.transform=`translate(${x}px,${y}px) rotate(${a}deg)`;if(net){b.e.offsetWidth;b.e.style.transition=''}}
const ETAT=o=>o[5]===2?'C’est prêt !':o[5]===1?(o[6]===o[2]?'Le prépare lui-même':o[7]+' s’en occupe'):'En attente';
function fabrique(o){const e=el('button','bon arrive'),i=el('img'),d=el('div'),s=el('span'),b=BOISSON[o[1]];e.type='button';i.src=photo(o[1],1);i.alt='';i.style.setProperty('--c',teinte(o[1]));s.append(ruban(o[3],coul(o[4])));d.append(el('b','',b?b.n:'Un verre'),s,el('em'));e.append(i,d);
  e.onclick=()=>sur.bon&&sur.bon(o[0]);e.addEventListener('animationend',()=>e.classList.remove('arrive'),{once:true});$('bons').append(e);return{k:o[0],e,em:d.lastChild,rang:-1}}
function rail(net){const c=(E.c||[]).filter(o=>BOISSON[o[1]]).sort((a,b)=>(b[5]===2)-(a[5]===2)||(b[5]===1)-(a[5]===1)||a[0]-b[0]),vus=new Set();
  c.slice(0,G.n).forEach((o,i)=>{vus.add(o[0]);let b=bons.get(o[0]);if(!b){b=fabrique(o);bons.set(o[0],b);place(b,i,true)}else if(b.rang!==i||net)place(b,i,net);
    b.e.className='bon e'+o[5]+(b.e.classList.contains('arrive')?' arrive':'')+(b.e.classList.contains('ici')?' ici':'');const t=ETAT(o);if(b.em.textContent!==t)b.em.textContent=t;b.e.setAttribute('aria-label',b.e.textContent)});
  for(const[k,b]of bons)if(!vus.has(k)){bons.delete(k);b.e.classList.add('part');b.e.style.pointerEvents='none';setTimeout(()=>b.e.remove(),600)}
  const reste=c.length-G.n;$('suivre').replaceChildren(...c.length?['Les commandes',...reste>0?[el('small','',' · et '+pl(reste,'autre'))]:[]]:[])}

/* ---------- ce qui change d'un état à l'autre ---------- */
let avant=null;
function nouveautes(){const c=E.c||[],ici=new Map(c.map(o=>[o[0],o[5]]));
  if(avant)for(const o of c){const b=BOISSON[o[1]];if(!b)continue;const a=avant.get(o[0]);
    if(a===undefined&&o[5]<2&&o[0]>Math.max(0,...avant.keys())){annonce(o[3]+' · '+b.n,coul(o[4]));sur.neuf&&sur.neuf(o)}
    if(o[5]===2&&a!==2&&o[9]<30){fete={k:o[0],fin:T()+11};annonce(o[3]+', c’est prêt !','#1f7a47');sur.pret&&sur.pret(o)}}
  avant=ici}
function dessine(net){if(!G||!E)return;rail(net);const h=choisit();if(h)montreHeros(h,net);fil()}
/* une petite nouvelle, en bas à gauche, change toutes les 12 secondes */
let nFil=0,tFil=-99;
function fil(){if(!E||T()-tFil<12)return;tFil=T();const F=[];if(E.nb)F.push(pl(E.nb,'verre')+(E.nb>1?' servis':' servi')+' ce soir');if(E.top&&E.top[2]>1)F.push(E.top[0]+' a déjà préparé '+E.top[2]+' verres');if(E.bm&&E.bm.length)F.push('Derrière le bar : '+E.bm.map(x=>x[0]).slice(0,3).join(', '));if(E.np)F.push(pl(E.np,'invité')+' sur la carte');
  $('fil').textContent=F.length?F[nFil++%F.length]:''}
setInterval(()=>{if(E)dessine()},500);

/* ---------- les petits moments ---------- */
let filR=Promise.resolve(),enAttente=0;
function annonce(t,c){if(enAttente>3||cache)return;enAttente++;filR=filR.then(()=>new Promise(fin=>{const r=ruban(t,c,'sort'),n=t.length;r.style.setProperty('--n',n);r.style.setProperty('--dt',Math.min(2.2,.5+n*.05)+'s');$('rubans').append(r);setTimeout(()=>{r.style.transform='none';r.classList.remove('sort');r.classList.add('tombe');enAttente--;setTimeout(()=>{r.remove();fin()},850)},6200)}))}
let qrU='';
function qr(cv,u){const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;cv.width=cv.height=n*k;const x=cv.getContext('2d');x.clearRect(0,0,n*k,n*k);x.fillStyle='#17100f';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k)}
addEventListener('resize',mesure);document.fonts.ready.then(ajuste);
/* la carte a changé (noms, recettes, photos) : on redessine tout */
function refait(){heros='';for(const[k,b]of bons){b.e.remove();bons.delete(k)}if(E)dessine(true)}
return{mesure,refait,montre(e){E=e;nouveautes();dessine()},annonce,qr,lien(u){if(u!==qrU){qrU=u;qr($('qr'),u)}},coul,el,pl,lum,ruban,teinte,encre,photo,sur,set cache(v){cache=v;document.body.classList.toggle('cache',v)},get G(){return G},get E(){return E},get heros(){return heros}};
})();
