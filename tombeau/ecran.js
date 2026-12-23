/* Le tombeau du pharaon : l'écran projeté au sol, ou au mur et sur une télé (MUR : tout se lit dans un seul sens). Il mène la partie tout seul (personne au clavier) : accueil par QR code,
   six salles, sable qui monte, aide du Sphinx quand on bloque, trésor ou ensevelissement, puis nouvelle partie.
   Chaque téléphone reçoit seulement ses propres indices ; il renvoie ses gestes numérotés jusqu'à l'accusé de réception. */
'use strict';
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),now=()=>performance.now()/1000,un=L=>L[Math.random()*L.length|0];
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('tb_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('tb_code',code)}
const {SALLES,possede,partage}=TOMBEAU,NMAX=12,INTRO=9,ENTREE=5,OUVRE=4.6,FIN=30;
const DIFS=[{n:'Découverte',t:20*60},{n:'Explorateur',t:15*60},{n:'Pilleur de tombes',t:11*60}];
const AIDE1=95,AIDE2=45;/* le Sphinx aide après 95 s dans une salle, puis toutes les 45 s */
const GAGES=[['🧟','marche comme une momie jusqu’à la prochaine partie'],['🐪','fait le chameau et transporte quelqu’un sur trois pas'],['👑','se prosterne devant chacun en disant « Ô grand pharaon »'],['🐍','se fait charmer comme un cobra, au son d’une flûte invisible'],['🗿','prend la pose du Sphinx, sans rire, pendant vingt secondes'],['💃','danse comme sur une fresque égyptienne, toujours de profil'],
  ['🧻','se laisse enrouler dans du papier toilette, version momie'],['🏺','présente un verre vide comme un vase vieux de 4 000 ans'],['🐱','salue tout le monde en chat sacré, très hautain'],['☀️','supplie le dieu Soleil de revenir, avec les grands gestes'],['📜','invente la malédiction du tombeau et la lance à voix très grave'],['🐊','traverse la pièce en crocodile du Nil']];

/* ---------- état ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,plein=false,relaisOk=-1;
const P={i:0,E:null,dif:1,total:900,passe:0,av:null,nAv:0,tAide:0,nb:0,vide:0,record:false,heros:null,maudit:null,gage:null,temps:[]};
const presents=()=>[...J.values()].filter(p=>now()-p.vu<14).sort((a,b)=>a.arr-b.arr),S=()=>SALLES[P.i];
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Archéologue';
function couleurLibre(c,id){const q=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!q.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!q.has(i))return i;return c}
function avis(txt,ty){P.av={txt,ty,t:now(),d:Math.max(6,txt.split(' ').length*.55),n:++P.nAv};toutLeMonde()}

/* ---------- messages des téléphones ---------- */
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{4,14}$/.test(m.id))return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){plein=true;return}p={id:m.id,n:nettoie(m.n),c:couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),arr:T,k:'',s:-1,pret:false,vote:1,bien:0,faute:0,tH:0,env:0,dit:'',flash:0};J.set(m.id,p);SONS.entre()}
  p.vu=T;p.cl=cl;if(m.k!==p.k){p.k=m.k;p.s=-1;p.dit=''}p.n=nettoie(m.n);
  if(isFinite(+m.h)&&T-p.tH>.3){p.tH=T;publie(p,{h:+m.h,e:+T.toFixed(4)})}
  if(Array.isArray(m.a))for(const a of m.a.slice(0,20)){if(!Array.isArray(a)||!(a[0]>p.s))continue;p.s=a[0];p.dit='';geste(p,String(a[1]),a[2],+a[3])}
  envoie(p)}
function geste(p,t,v,quand){const T=now();if(t==='pret'){p.pret=!!v;return}if(t==='dif'){p.vote=clamp(v|0,0,2);return}
  if(ph!=='salle')return;const e=env();S().action(P.E,p,t,v,{...e,bien(){p.bien++;p.flash=T;e.bien()},faute(s,x){p.faute++;e.faute(s,x,p)}},isFinite(quand)&&Math.abs(quand-T)<3?quand:T);if(ph==='salle')toutLeMonde()}
const env=()=>({T:now(),dif:P.dif,ids:presents().map(p=>p.id),bien(){SONS.bien()},pas(){SONS.pas()},pose(){SONS.pose()},pret(){SONS.gong();toutLeMonde()},
  souffle(){SONS.gagne();P.tAide=now()+40;avis('Le nom est juste ! Posez tous le doigt sur votre écran, puis lâchez exactement en même temps.','or')},rate(x){SONS.faute();SCENE.tremble(.6);avis(x,'rouge')},
  faute(s,x,p){P.passe+=s;SONS.faute();SCENE.jaillit();avis(x+' Le sable gagne '+s+' secondes.','rouge')},gagne(){if(ph!=='salle')return;P.temps.push(now()-t0);if(P.i===SALLES.length-1)fini(true);else{phase('ouvre');SONS.gagne();SCENE.eclat(0,SCENE.ZC,160,0xffc860,2.2)}}});
/* ce que voit un téléphone */
function vue(p){const T=now(),m={k:p.k,ak:p.s,ph,c:p.c,nb:presents().length,t:Math.max(0,Math.round(P.total-P.passe)),dep:departA?Math.max(0,Math.ceil(departA-T)):0};
  if(ph==='attente'){m.pr=p.pret;m.v=p.vote;m.np=presents().filter(q=>q.pret).length}
  else if(ph==='salle'||ph==='entree'||ph==='ouvre'){m.i=P.i;m.ti=S().nom;m.co=P.E&&P.E.souffle?'Posez tous le doigt. L’un de vous compte, et vous lâchez tous en même temps !':S().regle;if(ph==='salle'){m.it=S().vue(P.E,possede(P.E,p.id),p.id);if(P.av&&T-P.av.t<P.av.d)m.av=[P.av.n,P.av.txt,P.av.ty]}}
  else if(ph==='fin'||ph==='perdu'){m.i=P.i;m.b=p.bien;m.f=p.faute;m.r=P.heros===p.id?'h':P.maudit===p.id?'m':'';m.g=P.gage}
  return m}
const clients=[],publie=(p,m)=>{const s=JSON.stringify(m);if(p.cl&&p.cl.connected)p.cl.publish(SUJET+code+'/r/'+p.id,s,{qos:0})};
function envoie(p,force){const m=vue(p),t=m.t;delete m.t;delete m.dep;const s=JSON.stringify(m),T=now();if(!force&&s===p.dit&&T-p.env<2)return;p.dit=s;p.env=T;m.t=t;m.dep=departA?Math.max(0,Math.ceil(departA-T)):0;publie(p,m)}
function toutLeMonde(){for(const p of presents())envoie(p)}
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}})))}

/* ---------- déroulé ---------- */
let spotEn=false;/* une playlist Spotify du site qui joue est mise en pause pendant la partie, puis rendue */
async function silence(){try{if(SPOT.on){const m=await SPOT.morceau();if(m&&m.joue){spotEn=true;SPOT.voulu=true;SPOT.veut(false)}}}catch(e){}}
function phase(n){ph=n;t0=now();P.av=null;toutLeMonde()}
function votes(){const v=presents().map(p=>p.vote).sort((a,b)=>a-b);return v.length?v[(v.length-1)>>1]:1}
function partie(){const L=presents();if(!L.length)return;P.dif=votes();P.total=DIFS[P.dif].t;P.passe=0;P.temps=[];P.i=0;for(const p of L){p.bien=p.faute=0;p.pret=false}departA=0;silence();SONS.gong();phase('intro')}
function entre(i){P.i=i;P.E=null;const ids=presents().map(p=>p.id);P.E=S().prep(ids.length?ids:['x'],P.dif);partage(P.E,ids);SCENE.salle(S().cle,P.E);SONS.pierre();phase('entree')}
function fini(g){const L=presents();if(g){SONS.victoire();SONS.pierre()}else SONS.perdu();const b=[...L].sort((a,c)=>c.bien-c.faute-(a.bien-a.faute))[0],f=[...L].sort((a,c)=>c.faute-a.faute)[0];P.heros=L.length>1&&b&&b.bien?b.id:null;P.maudit=g&&L.length>1&&f&&f.faute&&f!==b?f.id:null;P.gage=un(GAGES);
  P.record=false;if(g){const k='tb_rec'+P.dif,r=+ls(k)||1e9,q=Math.round(P.passe);if(q<r){P.record=true;ls(k,q)}P.rec=Math.min(r,q)}phase(g?'fin':'perdu')}
function accueil(){for(const p of J.values()){p.pret=false}departA=0;P.E=null;SCENE.salle('accueil',null);if(spotEn){spotEn=false;SPOT.veut(true)}phase('attente')}
let derS=-1,derIds='';
function tic(dt){const T=now(),d=T-t0,L=presents();for(const[id,p]of J)if(T-p.vu>(ph==='attente'?12:90)){J.delete(id)}plein=J.size>=NMAX;
  if(ph==='attente'){const n=L.length,np=L.filter(p=>p.pret).length;if(!n||n<2&&!np)departA=0;else{if(!departA)departA=T+(n>1?75:6);if(np===n&&departA-T>6)departA=T+6;/* quelqu'un arrive au dernier moment : on l'attend */if(np<n&&departA-T<4)departA=Math.max(departA,Math.min(...L.map(p=>p.pret?1e9:p.arr+12)))}if(departA&&T>=departA)partie()}
  else if(ph==='intro'){if(d>INTRO)entre(0)}
  else if(ph==='entree'){if(d>ENTREE){phase('salle');P.tAide=T+AIDE1}}
  else if(ph==='salle'){P.vide=L.length?0:P.vide+dt;if(P.vide>60)return accueil();if(!L.length)return;P.passe+=dt;
    const k=L.map(p=>p.id).join();if(k!==derIds){derIds=k;if(partage(P.E,L.map(p=>p.id)))toutLeMonde()}
    const s=JSON.stringify([P.E.w,P.E.pret,P.E.sur]);S().tic&&S().tic(P.E,dt,env());if(ph==='salle'&&JSON.stringify([P.E.w,P.E.pret,P.E.sur])!==s)toutLeMonde();
    if(ph==='salle'&&T>P.tAide&&(!P.av||T-P.av.t>P.av.d)){P.tAide=T+AIDE2;const x=S().aider(P.E);if(x){SONS.aide();avis(x,'turq')}}
    if(P.passe>=P.total&&ph==='salle')fini(false)}
  else if(ph==='ouvre'){if(d>OUVRE)entre(P.i+1)}
  else if(d>FIN)accueil();
  const r=Math.ceil(P.total-P.passe);if(ph==='salle'&&r<=20&&r!==derS)SONS.tic();derS=r;SONS.tension(clamp(P.passe/P.total,0,1),ph==='salle'||ph==='entree'||ph==='ouvre')}
setInterval(()=>{for(const p of presents())envoie(p)},500);

/* ---------- textes ---------- */
const hud=$('hud'),c=hud.getContext('2d'),EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='Cinzel,Georgia,serif',FN='Nunito,system-ui,'+EMO+',sans-serif',OR='#f3c25c',SAB='#f7e8c8',FOND='rgba(22,12,7,.92)',TEINTE={or:'#f3c25c',rouge:'#ff6a48',turq:'#5fd8cc'};
let U=100,W=0,H=0;function taille(){hud.width=W=innerWidth;hud.height=H=innerHeight;U=H/10;SCENE.taille(W,H)}addEventListener('resize',taille);
const min=()=>Math.min(W,H);
function ecrit(s,x,y,z,col,max,f=FN,al='center'){c.font='900 '+z+'px '+f;if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font='900 '+z+'px '+f}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
/* coupe un texte en lignes équilibrées */
function lignes(s,z,max,f=FN){c.font='900 '+z+'px '+f;const M=s.split(' '),coupe=l=>{const L=[''];for(const m of M){const e=L[L.length-1]+(L[L.length-1]?' ':'')+m;if(c.measureText(e).width>l&&L[L.length-1])L.push(m);else L[L.length-1]=e}return L};const n=coupe(max).length;let a=max*.4,b=max;if(n>1)for(let i=0;i<9;i++){const m=(a+b)/2;coupe(m).length>n?a=m:b=m}return coupe(b)}
/* stèle : pierre noire, double filet d'or et coins taillés */
function stele(x,y,w,h,bord=OR){const k=min()*.02,f=(d)=>{const X=x-w/2+d,Y=y-h/2+d,a=w-2*d,b=h-2*d,q=k-d*.2;c.beginPath();c.moveTo(X+q,Y);c.lineTo(X+a-q,Y);c.lineTo(X+a,Y+q);c.lineTo(X+a,Y+b-q);c.lineTo(X+a-q,Y+b);c.lineTo(X+q,Y+b);c.lineTo(X,Y+b-q);c.lineTo(X,Y+q);c.closePath()};c.fillStyle=FOND;f(0);c.fill();c.strokeStyle=bord;c.lineWidth=Math.max(2,min()*.0042);f(0);c.stroke();c.globalAlpha=.55;c.lineWidth=Math.max(1,min()*.0016);f(min()*.008);c.stroke();c.globalAlpha=1}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return(s/60|0)+':'+String(s%60).padStart(2,'0')};
/* grand panneau du haut : titre, texte ; rappel court en bas, tourné vers ceux d'en face (au sol seulement) */
function panneau({titre,txt=[],rappel,temps,etape,bord=OR,ct=OR,cs=SAB}){const m=min(),w=Math.min(W*.97,m*1.5),g=m*.012,tz=temps!==undefined?m*.17:0,lw=w-tz-m*.05,z=m*.0315,L=[].concat(txt).flatMap(s=>lignes(s,z,lw)),h=Math.max(m*.105,m*.07+L.length*z*1.24+m*.012),x0=W/2-tz/2,y0=g;stele(W/2,y0+h/2,w,h,bord);ecrit(titre,x0,y0+m*.041,m*.047,ct,lw,FT);L.forEach((l,i)=>ecrit(l,x0,y0+m*.074+z*.6+i*z*1.24,z,cs,lw));
  if(temps!==undefined){const x=W/2+w/2-tz/2-m*.008,u=temps<60;c.fillStyle=u&&temps%1>.5?'#ff6a48':u?'#ff9a70':'#fff';ecrit(mmss(temps),x,y0+h*.42,m*.058,c.fillStyle,tz*.88,FT);if(etape!==undefined)for(let i=0;i<6;i++){const X=x+(i-2.5)*m*.021,Y=y0+h*.76;c.save();c.translate(X,Y);c.rotate(Math.PI/4);c.fillStyle=i<etape?OR:i===etape?'#5fd8cc':'rgba(255,240,210,.22)';const q=m*.0115;c.fillRect(-q/2,-q/2,q,q);c.restore()}}
  if(rappel&&!MUR){const w2=Math.min(W*.86,m*1.1),h2=m*.068;c.save();c.translate(W/2,H-h2/2-g);c.rotate(Math.PI);stele(0,0,w2,h2,bord);const tt=temps!==undefined?m*.14:0;ecrit(rappel,-tt/2,m*.002,m*.034,SAB,w2-tt-m*.05);if(tt)ecrit(mmss(temps),w2/2-tt/2-m*.01,m*.002,m*.042,temps<60?'#ff9a70':'#fff',tt*.85,FT);c.restore()}return y0+h}
function plaque(s,x,y,z,o={}){c.font='900 '+z+'px '+(o.f||FN);const w=Math.min(o.max||1e9,c.measureText(s).width)+z*.9,h=z*1.5;c.fillStyle=o.fond||'rgba(22,12,7,.88)';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,z*.28);c.fill();if(o.bord){c.strokeStyle=o.bord;c.lineWidth=z*.09;c.stroke()}ecrit(s,x,y+z*.04,z,o.col||SAB,o.max,o.f||FN);return w}
const pt=(x,z,y=.35)=>SCENE.ecr(x,y,z+SCENE.ZC);
function hiero(s,x,y,z,col){c.save();c.fillStyle=c.strokeStyle=col;let X=x;const S=[...s].filter(a=>a!==' '),e=z*.62;S.forEach((g,i)=>{SCENE.signe(c,g,X+i*e,y,z,.045)});c.restore();return S.length*e}

function lien(){const b=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return b+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
let qrUrl=null,qrCv=null;function qr(){const u=lien();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=3;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=(n+2*m)*k;const x=qrCv.getContext('2d');x.fillStyle='#fdf4de';x.fillRect(0,0,qrCv.width,qrCv.width);x.fillStyle='#1c0f07';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k);return qrCv}
function salleAttente(T){const L=presents(),n=L.length,np=L.filter(p=>p.pret).length,m=min();
  const l=relaisOk<0?'Connexion en cours…':!SONS.ac&&T%10<4?'Sur le PC : cliquez sur « Plein écran et son ».':n?(departA?'Départ dans '+Math.max(0,Math.ceil(departA-T))+' s':'Un explorateur attend du renfort, ou touche « Je suis prêt »')+' · '+np+' prêt'+(np>1?'s':'')+' sur '+n+' · '+DIFS[votes()].n+' ('+DIFS[votes()].t/60+' min)':'Scannez avec votre téléphone, sans compte ni application. De 2 à 12 explorateurs.';
  panneau({titre:'Le tombeau du pharaon',txt:l,rappel:n?(departA?'Départ dans '+Math.max(0,Math.ceil(departA-T))+' s':'Scannez pour entrer'):'Scannez pour entrer dans le tombeau'});
  const q=qr(),t=U*2.5,X=Math.max(2.92,Math.min(3.6,W/U/2-1.95));for(const s of[-1,1]){const[x,y]=pt(s*X,-.55);c.save();c.translate(x,y);if(s>0&&!MUR)c.rotate(Math.PI);stele(0,U*.14,t*1.14,t*1.32);c.imageSmoothingEnabled=false;c.drawImage(q,-t/2,-t*.53,t,t);c.imageSmoothingEnabled=true;ecrit(plein?'Tombeau complet':'Code '+code,0,t*.61,U*.27,OR,t,FT);c.restore();
    L.filter((_,i)=>i%2===(s>0?1:0)).forEach((p,i)=>{const[a,b]=pt(s*X,1.62+i*(n>8?.375:.42));plaque((p.pret?'✓ ':'')+p.n,a,b,U*.25,{bord:COULEURS[p.c][1],col:p.pret?'#c9fff8':SAB,max:U*2.2})})}}
function textes(T){c.clearRect(0,0,W,H);const m=min(),d=T-t0,r=P.total-P.passe;
  if(ph==='attente')return salleAttente(T);
  if(ph==='intro')return void panneau({titre:'La porte s’est refermée…',txt:['Le sable coule des murs. Il vous reste '+P.total/60+' minutes pour franchir six salles et atteindre le trésor.','Personne n’a les mêmes indices : gardez votre écran pour vous, et parlez-vous !'],rappel:'Gardez votre écran secret et parlez-vous !'});
  if(ph==='ouvre')return void panneau({titre:P.i===4?'Dernière porte !':'La porte s’ouvre !',txt:'Salle '+(P.i+1)+' franchie en '+mmss(P.temps[P.temps.length-1])+'. Avancez dans l’obscurité…',rappel:'Salle '+(P.i+1)+' franchie',temps:r,etape:P.i+1});
  if(ph==='fin'||ph==='perdu')return bilan(T,d);
  /* un message (erreur, Sphinx) prend la place de la règle, dans le panneau du haut, le temps d'être lu */
  const E=P.E,cle=S().cle,av=P.av&&T-P.av.t<P.av.d?P.av:null;panneau({titre:S().nom,bord:av?TEINTE[av.ty]:OR,cs:av?{rouge:'#ffb59c',turq:'#aef7ee',or:'#ffe2a0'}[av.ty]:SAB,txt:av?av.txt:E.souffle?'Posez tous le doigt. L’un de vous compte, et vous lâchez tous en même temps !':S().regle,rappel:E.souffle?'Lâchez tous en même temps !':S().but,temps:r,etape:P.i});
  if(ph==='salle'){const q=SCENE.P;
    if(cle==='ordre')for(const n of q.noms()){const[x,y]=pt(n.x,n.z,.1);plaque(n.n,x,y,U*.235)}
    if(cle==='balance'){const[x,y]=pt(-2.15,-.05,.9),s=TOMBEAU.nombre(E.cible),z=U*.44,l=[...s].filter(a=>a!==' ').length*z*.62;const[,y2]=pt(0,1.32);c.fillStyle='rgba(22,12,7,.9)';c.strokeStyle=OR;c.lineWidth=U*.025;c.beginPath();c.roundRect(x-Math.max(l,U*1.7)/2-U*.15,y2-U*.42,Math.max(l,U*1.7)+U*.3,U*.76,U*.08);c.fill();c.stroke();ecrit('Le cœur pèse',x,y2-U*.27,U*.19,SAB);hiero(s,x-l/2+z*.31,y2+U*.1,z,OR);
      const lx=W/2+2.15*U;c.fillStyle='rgba(22,12,7,.9)';c.beginPath();c.roundRect(lx-U*1.3,y2-U*.42,U*2.6,U*.76,U*.08);c.fill();c.stroke();for(const[k,g,t]of[[-.95,0x133FA,'= 1'],[.28,0x13386,'= 10']]){hiero(String.fromCodePoint(g),lx+k*U,y2-U*.03,z*.9,OR);ecrit(t,lx+(k+.48)*U,y2-U*.02,U*.34,'#fff')}
      const p=TOMBEAU.SALLES[2].somme(E),e=E.mis.length?p===E.cible?'Équilibre !':p<E.cible?'Trop léger':'Trop lourd':'Posez des amulettes',[gx,gy]=pt(0,-2.92);plaque(e,gx,gy,U*.27,{col:p===E.cible?'#9dffb8':SAB,bord:p===E.cible?'#60ff90':OR})}
    if(cle==='miroirs')for(const[i,o]of q.mi){const[x,y]=pt(o.x,o.z+q.co*.34,.3);c.fillStyle='rgba(22,12,7,.86)';c.beginPath();c.arc(x,y,U*.225,0,7);c.fill();c.strokeStyle=OR;c.lineWidth=U*.018;c.stroke();hiero(E.S[i].g,x,y,U*.33,SAB)}
    if(cle==='sceaux'){const[x,y]=pt(0,0,.8);if(!E.aide||E.trouve.some(f=>f.g===E.aide))plaque(E.trouve.length+' sur '+E.total,x,y+U*1.2,U*.3,{bord:OR,f:FT})}
    if(cle==='nom'){for(let i=0;i<E.fait;i++){const[x,y]=pt(q.D[i].position.x,q.z0+.84);plaque(E.nom[i],x,y,Math.min(U*.4,U*q.pas*.52),{f:FT,col:OR})}
      if(E.souffle){const L=presents(),n=L.length;L.forEach((p,i)=>{const s=i%2?1:-1,k=(i/2|0),[x,y]=pt(s*2.45,-.9+k*.72),on=E.tient[p.id];c.beginPath();c.arc(x+s*U*.72,y,U*.2,0,7);c.fillStyle=on?'#ffd06a':'rgba(22,12,7,.9)';c.shadowColor='#ffb030';c.shadowBlur=on?U*.3:0;c.fill();c.shadowBlur=0;c.strokeStyle=COULEURS[p.c][1];c.lineWidth=U*.04;c.stroke();plaque(p.n,x-s*U*.1,y,U*.23,{max:U*1.05,col:on?OR:SAB})});if(E.pret){const[x,y]=pt(0,3.2,1.2);plaque('Comptez… et lâchez !',x,y,U*.34,{bord:OR,f:FT,col:OR})}}}}}
function bilan(T,d){const g=ph==='fin',nom=id=>J.get(id)?.n,h=nom(P.heros),f=nom(P.maudit),[em,ga]=P.gage||GAGES[0],m=min();
  const t=[g?'Trésor atteint en '+mmss(P.passe)+(P.record?' : nouveau record du tombeau !':' (record : '+mmss(P.rec)+').'):'Le sable a tout recouvert dans la salle '+(P.i+1)+' sur 6. '+(P.i>2?'Vous touchiez presque au but !':'La prochaine expédition ira plus loin !')];
  if(d<2.6&&g)return void panneau({titre:'Le sarcophage s’ouvre…'});
  if(h)t.push((g?'Fin limier de l’expédition : ':'Le plus vaillant : ')+h+'.');
  panneau({titre:g?'Le trésor est à vous !':'Ensevelis !',txt:t,rappel:g?'Le trésor est à vous !':'Ensevelis !',bord:g?OR:'#ff6a48',ct:g?OR:'#ff9a70'});
  if(d>(g?7:4)){const qui=g?f:'',s=(g?(f?'Malédiction pour '+f+' : ':'Malédiction pour le dernier à toucher le sarcophage : il '):'Malédiction pour toute l’équipe : chacun ')+ga+'.',[x,y]=pt(0,g?2.72:.6,.3),z=m*.036,w=Math.min(W*.8,m*.86),L=lignes(s,z,w-m*.2),hh=Math.max(m*.15,L.length*z*1.3+m*.045);stele(x,y,w,hh,'#5fd8cc');ecrit(em,x-w/2+m*.09,y+m*.004,m*.09,'#fff',0,EMO);L.forEach((l,i)=>ecrit(l,x+m*.07,y+(i-(L.length-1)/2)*z*1.3,z,SAB,w-m*.19))}}

/* ---------- boucle ---------- */
let der=now(),nImg=0,fin3D=1,lent=0;
function boucle(){const T=now(),br=T-der,dt=clamp(br,0,.1);der=T;tic(Math.min(br,1));const d=T-t0;
  /* si l'ordinateur peine, on allège la finesse de la 3D plutôt que la fluidité */
  if(!window.__banc&&br<.5){lent=br>.034?lent+1:Math.max(0,lent-2);if(lent>50&&fin3D>.55){lent=0;fin3D-=.15;SCENE.R.setPixelRatio(fin3D);SCENE.taille(W,H)}}
  const z=ph==='ouvre'?clamp((d-OUVRE+1.7)/1.7,0,1)**2:0,noir=ph==='ouvre'?clamp((d-OUVRE+1)/.9,0,1):ph==='entree'?clamp(1-d/1.1,0,1):ph==='intro'?clamp((d-INTRO+.9)/.8,0,1):ph==='attente'?clamp(1-d,0,1)*.99:0;
  const s=ph==='attente'?.12:ph==='perdu'?1+Math.min(1,d/3.4):ph==='fin'?Math.min(.5,P.passe/P.total):P.passe/P.total;SCENE.image(T,dt,{E:P.E,s,z,fin:ph==='fin'});textes(T);if(noir>0){c.save();c.globalCompositeOperation='destination-over';c.fillStyle='rgba(6,3,1,'+noir+')';c.fillRect(0,0,W,H);c.restore()}nImg++;requestAnimationFrame(boucle)}

/* ---------- démarrage ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('tb_code',code);J.clear();qrUrl=null;relais();accueil()};
Promise.all(['900 20px Cinzel','900 20px Nunito','20px Hiero'].map(f=>document.fonts.load(f,f.includes('Hiero')?'\u{13080}':'A'))).catch(()=>{}).then(()=>{taille();relais();accueil();requestAnimationFrame(boucle)});
GEOGAME.salon({ph:()=>ph,n:()=>presents().length,passe:'intro entree fin perdu',lance(){for(const p of presents())p.pret=true;departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,P,recoit,partie,entre,phase,fini,accueil,avis,env,presents,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg}};
}
