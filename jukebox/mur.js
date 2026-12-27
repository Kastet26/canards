/* Le mur de disques : l'affichage, et rien d'autre. MUR.montre(E, L) reçoit exactement ce que reçoivent les téléphones (E : l'état, L : la liste),
   si bien que le même dessin sert à l'écran qui commande la musique et à ceux qui le recopient (télé, PC).
   - Le mur prend la couleur de la pochette, le vinyle celle de l'invité qui l'a choisi, et son prénom est collé dessous à l'étiqueteuse.
   - Un même élément suit chaque chanson : elle arrive sur l'étagère du bas, monte sur celle du haut quand vient son tour, puis s'en va.
   Règles d'affichage de Spotify suivies : pochette entière, sans rien dessus ni déformation, titres tels quels, logo complet, couleur tirée de la pochette. */
const MUR=(()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),T=()=>performance.now()/1000,
  pl=(n,m)=>n+' '+m+(n>1?'s':''),coul=c=>(COULEURS[c]||COULEURS[0])[1];
const COEUR='M12 21.2S2.6 15.5 2.6 8.9A5 5 0 0 1 12 6.6a5 5 0 0 1 9.4 2.3c0 6.6-9.4 12.3-9.4 12.3z';
const svg=(d,c)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);if(c)p.setAttribute('fill',c);s.append(p);return s};
/* les adresses de Spotify disent la taille : 64, 300 ou 640 points */
const taille=(h,t)=>String(h||'').replace(/^ab67616d0000(4851|1e02|b273)/,'ab67616d0000'+t),URLI=h=>'https://i.scdn.co/image/'+h;
/* un ruban se lit toujours : encre noire sur les couleurs claires, blanche sur les autres */
const lum=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
function ruban(t,c,cl){const e=el('span','ruban'+(cl?' '+cl:''),t);habille(e,c);return e}
function habille(e,c){e.style.setProperty('--c',c);const cl=lum(c)>.27;e.style.setProperty('--t',cl?'#1d1418':'#fff');e.style.setProperty('--o',cl?'rgba(255,255,255,.35)':'rgba(0,0,0,.38)')}

/* ---------- la place de chaque chose, en centièmes de hauteur ---------- */
let G=null,E=null,L={l:[]};
function mesure(){const W=innerWidth,H=innerHeight,debout=W/H<1.15,pano=W/H>=2,u=debout?Math.min(W/100,H/150):Math.min(H/100,W/160),w=W/u,h=H/u,m=debout?6:6.5,g={u,w,h,debout,m,qx:m,t2x:m-1.5,t2w:w-2*m+3,zt:debout?15:17},sq=!!(window.APPLIS&&APPLIS.sansQR); // sq : pas de QR code sur cet écran, la carte n'a plus que son titre et se fait petite, le reste ne bouge pas
  document.body.classList.toggle('debout',debout);document.body.classList.toggle('pano',pano);
  /* panoramique (une zone ou un écran au moins deux fois plus large que haut) : une seule rangée. La pochette prend toute la hauteur, à gauche ;
     à droite, le titre au-dessus de la suite, chacun sur sa tablette ; le ruban « Choisie par » pend sous la pochette. Avec la carte du QR code,
     le titre a deux places possibles (étroite et haute à gauche de la carte, ou large et basse au-dessus) : ajuste() garde celle où il est le plus gros. */
  if(pano){g.t2=h-14.6;g.t1=g.t2;g.P=Math.min(g.t2-8,w*.3);g.y=g.t1-g.P;g.cw=33;g.ch=Math.min(50,45.5+(h-100)*.3);g.cx=w-m-g.cw;const x=m+g.P*1.56+4,large=g.cx-x-4;g.qx=x;
    g.n=clamp(Math.floor(large/24),2,7);g.pas=large/g.n;g.p=Math.min(22,g.pas*.86);const bas=g.t2-g.p-17.4;g.titre=[x,8,(sq?w-m:g.cx-3)-x,bas-8];g.bravo=[x,bas+1.8,g.cx-x-3];if(!sq){const b2=g.t2-g.ch-4;g.titres=[[g.titre,g.bravo],[[x,8,w-m-x,b2-8],[x,b2+1.8,g.cx-x-3]]]}
    g.t1w=x-m-1;g.t2x=x-1.5;g.t2w=w-m+1.5-g.t2x;g.zt=21}
  else if(!debout){g.t2=h-14.6-(h-100)*.16;g.p=Math.min(24,19.6+(h-100)*.22);g.t1=g.t2-g.p-7.6;g.P=Math.min(g.t1-7,w*.322);g.y=g.t1-g.P;
    g.cw=33;g.ch=Math.min(50,45.5+(h-100)*.3);g.cx=w-m-g.cw;const x=m+g.P*1.56+4;g.titre=[x,9,w-m-x,0];if(h>112){g.titre[1]=Math.max(9,g.y-2)}g.titre[3]=g.t2-g.ch-4-g.titre[1];
    g.bravo=[x,g.t2-g.ch+1.5,g.cx-x-3];const large=g.cx-m-4;g.n=clamp(Math.floor(large/26),2,7);g.pas=large/g.n;g.t1w=g.cx-m-1}
  else{g.t2=h-15.5;g.P=57;g.y=8+Math.max(0,h-160)*.16;g.t1=g.y+g.P;g.cw=37;g.ch=48;g.cx=w-m-g.cw;const x=m,y=g.t1+7.5;g.titre=[x,y,w-2*m,Math.max(20,g.t2-g.ch-2-y)];
    const large=g.cx-m-3;g.n=2;g.pas=large/2;g.p=Math.min(21.5,g.pas*.86);g.bravo=[x,g.t2-g.ch+2,large];g.t1w=w-2*m+1}
  g.q=Math.max(1,Math.min(g.cw-6,g.ch-18.5));G=g;const r=document.documentElement.style,px=v=>v*u+'px',pose=(e,x,y,l,ht)=>{const s=$(e).style;s.left=px(x);s.top=px(y);if(l)s.width=px(l);if(ht)s.height=px(ht)};
  r.setProperty('--u',u+'px');r.setProperty('--P',px(g.P));r.setProperty('--k',g.P/g.p);r.setProperty('--q',px(g.q));
  pose('t1',m-1.5,g.t1,g.t1w);pose('t2',g.t2x,g.t2,g.t2w);pose('titre',...g.titre);pose('bravo',...g.bravo);pose('choix',pano||debout?m+.6:m+g.P+1.6,pano?g.t1+2.5:debout?g.t1+.2:g.t1-1);pose('suivre',g.qx,g.t2-g.p-4.6);pose('carte',g.cx,g.t2-(sq?18:g.ch),g.cw,sq?18:g.ch);
  pose('logo',g.cx+g.cw-14,g.t2+5.8,14,4.375);pose('fil',g.cx,g.t2+5,g.cw-15.5);
  $('cases').replaceChildren(...Array.from({length:g.n},(_,i)=>{const c=el('div','case');c.style.cssText=`left:${px(g.qx+i*g.pas)};top:${px(g.t2+.15)};width:${px(g.pas-2.2)}`;return c}));cases=[];
  sansMouvement(()=>{for(const d of pose_.values())place(d,d.rang)});ajuste();if(E)dessine()}
function sansMouvement(f){$('disques').classList.add('fige');f();$('disques').offsetWidth;$('disques').classList.remove('fige')}

/* ---------- les disques ---------- */
const pose_=new Map();
function fabrique(cle,o){const e=el('div','disque'+(o.vide?' vide':'')),c=el('div','carton'),v=el('div','vinyle'),t=el('div','tourne'),lab=el('div','etiquette'),r=el('img','reflet');r.src='img/disque.webp';r.alt='';
  e.style.setProperty('--c',o.c||'#26222a');lab.append(el('b','',o.n||'Juke-box'),el('i','',o.n?'l’a choisie':'de la soirée'));t.append(lab);v.append(t,r);
  if(o.art)c.innerHTML=o.art;else if(o.im||o.mi){const i=el('img');i.alt='';i.decoding='async';i.onerror=()=>{i.onerror=null;if(o.mi&&o.mi!==o.im)i.src=URLI(o.mi)};i.src=URLI(o.im||o.mi);c.append(i)}
  e.append(v,c);$('disques').append(e);const d={cle,e,b:lab.firstChild,t,rang:null,tour:t.animate([{transform:'rotate(0)'},{transform:'rotate(1turn)'}],{duration:3400,iterations:Infinity})};d.tour.pause();
  requestAnimationFrame(()=>{const b=d.b,l=b.clientWidth;if(b.scrollWidth>l)b.style.fontSize='calc(var(--P)*'+(.05*l/b.scrollWidth).toFixed(4)+')'});pose_.set(cle,d);return d}
const vers=rang=>rang<0?`translate(${G.m*G.u}px,${G.y*G.u}px) scale(1)`:`translate(${(G.qx+rang*G.pas)*G.u}px,${(G.t2-G.p)*G.u}px) scale(${G.p/G.P})`;
function place(d,rang){d.rang=rang;d.e.style.transform=vers(rang);d.e.classList.toggle('petit',rang>=0);d.e.style.zIndex=rang<0?3:2}
/* le plateau prend de la vitesse et ralentit, comme un vrai */
function vitesse(d,v){if(d.v===v)return;d.v=v;if(v)d.tour.play();clearInterval(d.ti);let r=d.tour.playbackRate,n=0;const de=v?0:1;d.ti=setInterval(()=>{n++;const k=Math.min(1,n/14);d.tour.playbackRate=Math.max(.001,de+(v-de)*k);if(k===1){clearInterval(d.ti);if(!v)d.tour.pause()}},90)}
function arrive(d){const t=vers(d.rang),h=t.replace(/,(-?[\d.]+)px/,(_,y)=>`,${y-G.u*34}px`),r=t.replace(/,(-?[\d.]+)px/,(_,y)=>`,${y-G.u*1.3}px`),s=d.e.style;s.setProperty('--haut',h);s.setProperty('--la',t);s.setProperty('--rebond',r);d.e.classList.add('arrive');d.e.addEventListener('animationend',e=>{if(e.target===d.e)d.e.classList.remove('arrive')},{once:true})}
function part(d){pose_.delete(d.cle);clearInterval(d.ti);const e=d.e;e.classList.remove('joue','arrive');if(d.rang<0){setTimeout(()=>{e.style.transform=`translate(${-G.P*1.2*G.u}px,${G.y*G.u}px) scale(1)`},260);e.style.zIndex=1}else e.style.opacity=0;setTimeout(()=>{d.tour.cancel();e.remove()},1700)}

/* la pochette de la maison : quand rien ne joue encore, ou pendant un jeu */
const ART=`<svg viewBox="0 0 400 400" aria-hidden="true"><rect width="400" height="400" fill="#f4e6cb"/><g fill="none" stroke-width="31"><circle cx="400" cy="400" r="302" stroke="#d9412f"/><circle cx="400" cy="400" r="271" stroke="#f08a24"/><circle cx="400" cy="400" r="240" stroke="#f7c342"/><circle cx="400" cy="400" r="209" stroke="#2c9c8f"/><circle cx="400" cy="400" r="178" stroke="#245a86"/></g><circle cx="400" cy="400" r="163" fill="#3b1f3a"/><text x="24" y="80" font-family="Bricolage,sans-serif" font-weight="800" font-size="78" letter-spacing="-3" fill="#3b1f3a" style="font-stretch:80%">Juke-box</text><text x="27" y="108" font-family="Bricolage,sans-serif" font-weight="600" font-size="19" fill="#3b1f3a">La playlist de la soirée</text></svg>`;

/* ---------- la couleur du mur ---------- */
let teinteDe='';
const PRUNE='oklch(.36 .085 350)';
function teinte(cle,c){if(cle===teinteDe)return;teinteDe=cle;const mur=v=>document.documentElement.style.setProperty('--mur',v);if(!c)return mur(PRUNE);
  const i=new Image();i.crossOrigin='anonymous';i.onerror=()=>teinteDe===cle&&mur(PRUNE);
  i.onload=()=>{if(teinteDe!==cle)return;try{const k=document.createElement('canvas');k.width=k.height=32;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,32,32);const D=g.getImageData(0,0,32,32).data,B=Array.from({length:24},()=>[0,0,0]);let tot=0,l=0,n=0;
      for(let p=0;p<D.length;p+=4){const[r,gg,b]=[D[p],D[p+1],D[p+2]].map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4),x=Math.cbrt(.4122*r+.5363*gg+.0515*b),y=Math.cbrt(.2119*r+.6807*gg+.1074*b),z=Math.cbrt(.0883*r+.2817*gg+.63*b),
          Lk=.2105*x+.7936*y-.0041*z,A=1.978*x-2.4286*y+.4506*z,Bk=.0259*x+.7828*y-.8087*z,C=Math.hypot(A,Bk);l+=Lk;n++;if(C<.03||Lk<.12)continue;const o=B[((Math.atan2(Bk,A)/(2*Math.PI)+1)%1*24)|0],w=C*(.35+Math.min(1,Lk));o[0]+=w;o[1]+=A*w;o[2]+=Bk*w;tot+=w}
      const s=B.map((o,j)=>o[0]+.6*(B[(j+1)%24][0]+B[(j+23)%24][0])),j=s.indexOf(Math.max(...s));
      if(tot/n<.012)return mur(`oklch(${(.27+.08*l/n).toFixed(3)} .012 60)`);let a=0,b=0,w=0;for(const k of[j,(j+1)%24,(j+23)%24]){w+=B[k][0];a+=B[k][1];b+=B[k][2]}a/=w;b/=w;const h=(Math.atan2(b,a)*180/Math.PI+360)%360,C=clamp(Math.hypot(a,b)*.8,.035,.115);
      /* un jaune sombre tire vers l'olive : on le garde plus clair et plus chaud */
      const jaune=Math.exp(-(((h-95)/28)**2));mur(`oklch(${(.385+.06*jaune).toFixed(3)} ${(C*(1-.15*jaune)).toFixed(3)} ${(h-22*jaune).toFixed(1)})`)}catch(e){mur(PRUNE)}};i.src=URLI(taille(c,'1e02'))}

/* ---------- les textes ---------- */
let dit='';
/* le titre prend toute la place qu'il peut, sans jamais couper un mot */
function ajuste(){if(!G)return;const b=$('titre'),t=$('ti'),px=v=>v*G.u+'px',
  essaie=B=>{G.titre=B[0];G.bravo=B[1];for(const[e,X]of[[b,B[0]],[$('bravo'),B[1]]]){e.style.left=px(X[0]);e.style.top=px(X[1]);e.style.width=px(X[2]);if(X[3])e.style.height=px(X[3])}
    const h=G.titre[3]*G.u,l=G.titre[2]*G.u;t.classList.remove('coupe');let z=Math.min(G.zt,h/G.u*.62);const tient=()=>{t.style.fontSize=z*G.u+'px';return t.scrollWidth<=l+1&&b.scrollHeight<=h+1&&[...b.children].reduce((s,e)=>{const c=getComputedStyle(e);return s+(e.hidden?0:e.offsetHeight+parseFloat(c.marginTop)+parseFloat(c.marginBottom))},0)<=h+1};while(!tient()&&z>5)z*=.96;if(!tient())t.classList.add('coupe');return z},L=G.titres||[[G.titre,G.bravo]];
  const z0=essaie(L[0]);if(L[1]&&essaie(L[1])<z0*1.03)essaie(L[0])}
function titre(s,t,a,lien){const k=[s,t,a,lien&&lien[0]].join('|');if(k===dit)return;const neuf=!dit||k.split('|')[1]!==dit.split('|')[1];dit=k;const f=()=>{$('sur').textContent=s;$('sur').hidden=!s;$('ti').textContent=t;$('ar').textContent=a;$('ar').hidden=!a;$('agir').hidden=!lien;if(lien)$('agir').replaceChildren(Object.assign(el('a','',lien[0]),{href:lien[1]}));ajuste();$('titre').classList.remove('change')};
  if(neuf&&$('ti').textContent){$('titre').classList.add('change');clearTimeout(titre.t);titre.t=setTimeout(f,360)}else f()}
let cases=[];
/* un titre long se resserre avant d'être coupé */
function serre(b){if(b.scrollWidth<=b.clientWidth+1)return;b.style.fontStretch='75%';const r=b.clientWidth/b.scrollWidth;if(r<1)b.style.fontSize='calc(var(--u)*'+Math.max(2.6,3.32*r).toFixed(2)+')'}
function lacase(i,cle,f){const c=$('cases').children[i];if(!c||cases[i]===cle)return;const vide=cases[i]===undefined;cases[i]=cle;clearTimeout(c.t);const pose=()=>{c.replaceChildren(...f());c.classList.remove('change');const b=c.querySelector('b');if(b)serre(b)};if(vide)return pose();c.classList.add('change');c.t=setTimeout(pose,350)}
/* « On zappe ? » : une pastille par voix nécessaire, rouge quand elle est donnée (sans dire par qui) */
const voix=(n,b)=>{const e=el('span','vote','On zappe ?');if(b>6)e.append(el('b','',n+' / '+b));else{const p=el('i');for(let i=0;i<b;i++)p.append(el('u',i<n?'oui':''));e.append(p)}e.setAttribute('aria-label','On zappe ? '+n+' sur '+b);return e};
const coeurs=n=>{const e=el('em');e.append(svg(COEUR,'#fff'),String(n));return e};

/* ---------- le dessin ---------- */
const PANNES={aucun:['Ouvre Spotify','La musique partira toute seule dès que l’application Spotify sera ouverte.',['Ouvrir Spotify','https://open.spotify.com/']],premium:['Il faut Spotify Premium','Spotify n’accepte d’être commandé qu’avec un compte Premium.'],reseau:['Spotify ne répond pas','Vérifie la connexion Wi-Fi. La musique repartira toute seule.'],trop:['Une petite seconde…','Spotify demande de ralentir.'],autre:['Spotify n’a pas lancé la chanson','Nouvel essai dans quelques secondes.']};
let chansonAvant='',pretAvant=false;
function dessine(){if(!G||!E)return;const ph=E.ph,c=E.c,file=L.l||[],jeu=ph==='jeu',cache=jeu&&E.j&&E.j.s;let l=file,haut=null,dep=null;
  if(c&&(ph==='joue'||ph==='pause'||ph==='autre'))haut={cle:c.k?'k'+c.k:'s'+c.ti,o:{im:c.mi,mi:c.mi,c:c.k&&c.id!=='*'?coul(c.c):'#26222a',n:c.k&&c.id!=='*'?c.n:''},im:c.mi};
  else if(ph==='depart'&&E.jo&&file.length){dep=file[0];l=file.slice(1);haut={cle:'k'+dep[0],o:{im:taille(dep[4],'b273'),mi:dep[4],c:dep[5]==='*'?'#26222a':coul(dep[7]),n:dep[5]==='*'?'':dep[6]},im:dep[4]}}
  else haut={cle:'maison',o:{art:ART,c:'#d9412f',n:''},im:''};
  if(c)l=l.filter(f=>f[0]!==c.k);
  /* personne n'attend, mais Spotify sait ce qui vient : ce disque prend la première place (même élément quand il montera sur l'étagère du haut) */
  const ap=c&&E.ap;if(ap)l=[['',ap.id,ap.ti,ap.ar,ap.mi,'*',ap.g,0,0,'s'+ap.ti],...l];
  /* les textes */
  const pn=E.pn&&ph!=='joue'&&ph!=='autre'&&ph!=='jeu'&&PANNES[E.pn];
  if(E.muet)titre('',E.muet[0],E.muet[1]);
  else if(pn)titre('',...pn);
  else if(jeu)titre('',cache?'Place au jeu !':'Place au jeu !',(E.j&&E.j.a?E.j.a+' a pris la musique. ':'')+'Le juke-box reprend juste après.');
  else if(ph==='connexion')titre('','Il reste à relier Spotify','Touche l’écran, puis « Réglages ».');
  else if(ph==='joue'||ph==='pause'||ph==='autre')titre(ph==='pause'?'En pause':ph==='autre'&&file.length&&!ap?'Ensuite, vos chansons':'',c?c.ti:'',c?c.ar:'');
  else if(dep)titre(E.t?'Ça démarre dans '+E.t+' s':'La musique arrive…',dep[2],dep[3]);
  else if(file.length)titre('La playlist se remplit',pl(E.nb||file.length,'chanson'),'Elles sont enregistrées au fur et à mesure dans Spotify.');
  else titre('','On écoute quoi ?','Scanne le code et ajoute ta première chanson.');
  /* qui l'a choisie, sur le bord de l'étagère */
  const qui=c&&c.k&&(ph==='joue'||ph==='pause')&&c.id!=='*'?[c.n,c.c]:dep&&dep[5]!=='*'?[dep[6],dep[7]]:null,kq=qui?qui.join('|'):'';if($('choix').dataset.k!==kq){$('choix').dataset.k=kq;$('choix').replaceChildren(...qui?[ruban('Choisie par '+qui[0],coul(qui[1]))]:[])}
  const co=c&&(ph==='joue'||ph==='pause')?c.co:0,v=(ph==='joue'||ph==='autre')&&E.pa&&E.pa[0]?E.pa[0]+'/'+E.pa[1]:'',kb=co+'|'+v;if($('bravo').dataset.k!==kb){$('bravo').dataset.k=kb;const B=[];if(co){const s=el('span');s.append(svg(COEUR,'#fff'),String(co));B.push(s)}if(v)B.push(voix(...E.pa));$('bravo').replaceChildren(...B)}
  $('avance').style.transform='scaleX('+(c&&c.d&&(ph==='joue'||ph==='pause'||ph==='autre')?clamp(place_(),0,1):0)+')';
  /* les disques en place, ceux qui arrivent, ceux qui partent */
  const garde=new Set([haut.cle]),prete=pretAvant,voulu=[];let d=pose_.get(haut.cle);
  for(let i=0;i<G.n;i++){const f=!cache&&l[i];voulu.push(f?{cle:f[9]||'k'+f[0],f}:{cle:'v'+i+(cache?'c':''),f:null});garde.add(voulu[i].cle)}
  for(const x of[...pose_.values()])if(!garde.has(x.cle))part(x);
  if(!d){d=fabrique(haut.cle,haut.o);place(d,-1);if(prete)arrive(d)}else if(d.rang!==-1)place(d,-1);
  const joue=ph==='joue'||ph==='autre';d.e.classList.toggle('joue',joue||ph==='pause'||haut.cle==='maison');vitesse(d,joue||haut.cle==='maison'&&(ph==='vide'||jeu)?1:0);
  teinte(haut.im?haut.cle:'maison',haut.im);if(window.LUM)LUM.musique(haut.im||'',joue); // les lampes de la maison (lib/lumieres.js)
  voulu.forEach(({cle,f},i)=>{let x=pose_.get(cle);if(!x){x=fabrique(cle,f?{im:taille(f[4],'b273'),mi:f[4],c:f[5]==='*'?'#26222a':coul(f[7]),n:f[5]==='*'?'':f[6]}:{vide:1,c:['#d9412f','#f08a24','#2c9c8f','#245a86','#f7c342','#8a4a9a','#d9412f'][i]});place(x,i);if(f&&prete)arrive(x)}else if(x.rang!==i)place(x,i);
    /* le dernier titre annoncé déborde au-dessus des places vides */
    const libre=f&&i===l.length-1?G.n-i:1;if(f)lacase(i,cle+'|'+f[8]+'|'+f[6]+'|'+libre,()=>{$('cases').children[i].style.setProperty('--l',libre>1?(libre*G.pas-2.2)*G.u+'px':'100%');const r=[ruban(f[5]==='*'?f[6]&&f[9]?f[6]:'Spotify':f[6],f[5]==='*'?'#26222a':coul(f[7]))];if(f[8])r.push(coeurs(f[8]));const l=el('div');l.append(...r);return[l,el('b','',f[2]),el('small','',f[3])]});
    else lacase(i,'v'+(cache?'c':i===l.length?l.length?'t':'p':''),()=>{const l_=el('div');if(cache)l_.append(ruban('Surprise','#1f6f68'));else if(i===l.length)l_.append(ruban(l.length?'Et toi ?':'La tienne ?','#d9412f'));return[l_]})});
  const reste=l.length-G.n;$('suivre').replaceChildren(...cache||!l.length?[]:['À suivre',...reste>0?[el('small','',' et '+pl(reste,'autre'))]:[]]);
  pretAvant=true;fil()}
let vuE=0;const place_=()=>{const c=E&&E.c;return c&&c.d?(c.p+(E.ph==='pause'?0:T()-vuE))/c.d:0};
/* une petite nouvelle, à côté du logo, change toutes les 14 secondes */
let nFil=0,tFil=0;
function fil(){if(!E||T()-tFil<14&&$('fil').textContent)return;tFil=T();const F=[];if(E.np)F.push(pl(E.np,'invité')+' au juke-box');if(E.nb>2)F.push(pl(E.nb,'chanson')+' ce soir');if(E.so&&E.ph==='joue')F.push('Son : '+E.so.slice(0,22));$('fil').textContent=F.length?F[nFil++%F.length]:'';}
setInterval(()=>{if(E&&E.c&&(E.ph==='joue'||E.ph==='autre'))$('avance').style.transform='scaleX('+clamp(place_(),0,1)+')';fil()},1000);

/* ---------- les petits moments ---------- */
let filR=Promise.resolve(),enAttente=0;
function annonce(t,c){if(enAttente>3)return;enAttente++;filR=filR.then(()=>new Promise(fin=>{const r=ruban(t,c,'sort'),n=t.length;r.style.setProperty('--n',n);r.style.setProperty('--dt',Math.min(2.2,.5+n*.05)+'s');$('rubans').append(r);setTimeout(()=>{r.style.transform='none';r.classList.remove('sort');r.classList.add('tombe');enAttente--;setTimeout(()=>{r.remove();fin()},850)},6200)}))}
function coeur(c){if($('coeurs').childElementCount>26||!G)return;const s=svg(COEUR,c),r=(a,b)=>a+Math.random()*(b-a);s.style.cssText=`left:${(G.m+G.P*r(1.12,1.44))*G.u}px;top:${(G.t1-G.P*r(.05,.4))*G.u}px;--z:${r(6,10)};--dx:${r(-1,13)*G.u}px;--rz:${r(-24,24)}deg;--dt:${r(2.6,3.8)}s`;$('coeurs').append(s);setTimeout(()=>s.remove(),3900)}
let qrU='';
function qr(cv,u){const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;cv.width=cv.height=n*k;const x=cv.getContext('2d');x.clearRect(0,0,n*k,n*k);x.fillStyle='#17100f';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k)}
addEventListener('resize',mesure);
document.fonts.ready.then(()=>{ajuste()});
return{mesure,montre(e,l){if(e){E=e;vuE=T()-(e.age||0)}if(l)L=l;dessine()},annonce,coeur,qr,lien(u){if(u!==qrU){qrU=u;qr($('qr'),u)}},coul,svg,COEUR,taille,URLI,el,pl,lum,get G(){return G},get E(){return E},get L(){return L}};
})();
