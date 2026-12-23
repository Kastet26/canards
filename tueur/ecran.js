/* Le tueur de la ville : le grand écran, projeté au sol ou affiché au mur et sur une télé (MUR : rien n'est écrit à l'envers).
   La carte de Brumont occupe toute l'image. Le Corbeau téléphone quatre fois entre 21 h et minuit ; les téléphones des joueurs
   suivent chacun une piste (écoute, caméras, témoins, archives) et l'équipe doit lancer l'assaut sur le bon bâtiment avant minuit.
   Personne n'est à l'ordinateur : tout s'enchaîne seul, les votes se font sur les téléphones. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,lisse=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},TAU=Math.PI*2,hasard=a=>a[Math.random()*a.length|0];
let decal=0;const now=()=>performance.now()/1000+decal; /* l'heure du jeu ; le banc d'essai peut l'avancer */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('tu_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('tu_code',code)}
/* réglages : la durée réelle des trois heures d'enquête, et le temps d'un vote */
const DUREES=[['8 min',480],['10 min',600],['13 min',780]],T_VOTE=22,T_TRACE=9,T_LABO=35,T_SON=75;let du=clamp(+(ls('tu_regl')??1)||0,0,2);
const TITRE='Bebas,"Arial Narrow",Impact,sans-serif',TXT='Barlow,"Segoe UI",system-ui,sans-serif',MACH='Elite,"Courier New",monospace',OR='#ffcf5a',CREME='#f3ecd8',ROUGE='#d6303a';
const mots=t=>t.trim().split(/\s+/).length,lec=t=>Math.max(6.5,mots(t)*.55+2.2);

/* ---------- les joueurs ---------- */
const J=new Map();let P={k:'attente',n:Date.now()%100000,t0:now(),dur:0,d:{}},num=P.n,A=null,S=null,departA=0,relaisOk=-1,qrUrl=null,seulDepuis=now(),avant={},record=+(ls('tu_record')||0);
const net=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Agent',vivant=p=>now()-p.vu<(P.k==='attente'?25:16),actifs=()=>[...J.values()].filter(vivant).sort((a,b)=>a.arr-b.arr);
const entier=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/i.test(m.id)||!t.endsWith('/'+m.id))return;let p=J.get(m.id);const T=now();
  if(!p){if(J.size>=24)return;p={id:m.id,n:net(m.n),vu:T,arr:T,ok:-1,tr:[-1,0],sn:[],pin:[],pr:Array.isArray(m.pr)?m.pr[0]|0:0,vo:[0,0],L:''};J.set(m.id,p);SONS.arrive();
    if(P.k==='attente')departA=Math.max(departA,T+(J.size>=3?30:45))}
  p.vu=T;p.n=net(m.n);p.ok=m.ok|0;
  if(Array.isArray(m.tr))p.tr=[m.tr[0]|0,m.tr[1]?1:0];if(Array.isArray(m.sn))p.sn=m.sn.filter(x=>entier(x,0,1)).slice(0,2);
  if(Array.isArray(m.pin))p.pin=m.pin.filter(x=>Array.isArray(x)&&entier(x[0],0,6)&&entier(x[1],0,59)).slice(0,8).map(x=>[x[0],x[1]]);
  if(Array.isArray(m.pr)&&entier(m.pr[1],0,NB-1)&&(m.pr[0]|0)!==p.pr){p.pr=m.pr[0]|0;p.veut=m.pr[1]}
  if(Array.isArray(m.vo))p.vo=[m.vo[0]|0,m.vo[1]?1:0]}
/* qui tient quelle piste : refait dès que quelqu'un arrive ou s'en va */
function roles(){const L=actifs(),R=pistesDe(L.length),por={T:[],C:[],A:[],E:[]};L.forEach((p,i)=>{p.L=R[i];for(const k of R[i])por[k].push(p.id)});for(const p of J.values())if(!L.includes(p))p.L='';
  const cle=L.map(p=>p.id+p.L).join();if(S&&cle!==S.cleRoles){if(S.cleRoles!==undefined&&P.k==='jeu')dit('L’équipe change','Les pistes sont redistribuées : regardez vos téléphones.','Regardez vos téléphones');S.cleRoles=cle;S.ver++}return por}

/* ---------- le déroulé ---------- */
function dit(e,t,b,devant){if(!S)return;const m={e,t,b:b||t};devant?S.msgs.unshift(m):S.msgs.push(m)}
function lance(){A=nouvelleAffaire(G.asp,avant);avant={h:A.h};const T=now();
  S={g:num+1,min:0,der:T,ch:0,appel:null,ant:[],labo:[],bruits:[],sons:[],pins:[],raids:RAIDS,rates:[],prop:null,gel:0,assaut:null,msgs:[],msg:null,dits:[],ver:1,rateDu:null,saut:0};
  for(const p of J.values()){p.veut=undefined;p.sn=[];p.pin=[]}
  P={k:'intro',n:++num,t0:T,dur:31,d:{}};mesure();diffuse(true);prives(true)}
function salle(){A=null;S=null;for(const[id,p]of J)if(!vivant(p))J.delete(id);departA=J.size?now()+20:0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};mesure();diffuse(true)}
function appel(k){const T=now(),L=actifs(),prenom=k==='rate'?S.rateDu.nom:L.length?hasard(L).n:'',lignes=texteAppel(A,k,prenom),vrai=typeof k==='number',sonne=vrai?3.4:1.8,durs=lignes.map(l=>Math.max(3.6,mots(l)*.44+1.9));
  let t=sonne;const debuts=durs.map(d=>{const x=t;t+=d;return x});S.appel={k,t0:T,lignes,debuts,durs,sonne,dur:t+2.4,trace:0,dite:-1,vrai};
  if(vrai){S.ch=k+1;S.ver++;S.dits.push([k,lignes])}S.rateDu=null;SONS.sonnerie(vrai?2:1);if(k==='minuit')SONS.minuit()}
function finAppel(){const a=S.appel,T=now(),k=a.k;S.appel=null;SONS.raccroche();
  if(k==='minuit')return fin(false,'minuit');if(k==='rate'){if(S.raids<=0)return fin(false,'equipes');return}
  if(a.trace>=1)anneau(k);else{S.labo.push({i:k,quand:T+T_LABO});dit('Appel trop court','La localisation n’est pas finie : le labo termine le calcul. L’anneau arrive dans une demi-minute.','L’anneau arrive bientôt')}
  if(k<A.bruits.length)S.sons.push({i:k,limite:T+T_SON});
  if(k===0)dit('Au travail','Trois témoins attendent, les caméras ont filmé de 20 h à 21 h, et les archives ont les fiches des 16 bâtiments.','Chacun sa piste : parlez-vous !');
  if(k===1)dit('Du nouveau','Deux nouveaux témoins au commissariat. Le fichier des véhicules volés arrive aux archives.','Nouveaux témoins, nouvelles archives');
  if(k===2)dit('Du nouveau','Un dernier témoin se présente, et le service des eaux a enfin répondu aux archives.','Dernier témoin, dernières archives');
  if(k===3)dit('Dernière ligne droite','Vous avez tout en main. Lancez l’assaut avant minuit !','Lancez l’assaut avant minuit !')}
function anneau(i){const o=A.ant[i],n=ANTENNES[o.a];S.ant.push({...o,i,t:now()});SONS.radar();dit('Antenne '+n.n,`Le signal passe par l’antenne ${n.n}. La cachette est dans l’anneau ${n.k}, entre ${metres(o.lo)} et ${metres(o.hi)} de l’antenne.`,`La cachette est dans l’anneau ${n.k}`,true)}
function bruit(i){const b=A.bruits[i];S.bruits.push({b,i,t:now()});SONS.halo();dit('Bruit de fond',`Derrière sa voix, on entend ${BRUITS[b].n}. La cachette est à portée d’oreille ${BRUITS[b].p} : dans le halo doré.`,`On entend ${BRUITS[b].n} : halo doré`,true)}
function fin(gagne,raison){const T=now(),min=Math.min(180,S.min),gage=gagne?'':hasard(GAGES);let rec=false;if(gagne&&(!record||min<record)){record=Math.round(min*10)/10;ls('tu_record',record);rec=true}
  P={k:'fin',n:++num,t0:T,dur:gagne?36:20+lec(gage),d:{gagne,raison,min,gage,rec}};S.appel=S.prop=S.assaut=null;if(gagne)SONS.gagne();else SONS.coupure();diffuse(true)}
function vote(T){const p=S.prop,L=actifs(),V=L.filter(x=>x.vo[0]===p.id),oui=V.filter(x=>x.vo[1]).length+(V.some(x=>x.id===p.par)||!L.some(x=>x.id===p.par)?0:1),non=V.filter(x=>!x.vo[1]).length,n=Math.max(1,L.length);p.oui=oui;p.non=non;
  if(oui>n/2||(T-p.t0>=T_VOTE&&oui>non))return assaut(p);if(non>=n/2||T-p.t0>=T_VOTE){S.prop=null;S.gel=T+6;SONS.refus();dit('Vote','L’assaut sur le n° '+(p.b+1)+' est refusé. Discutez-en, puis proposez de nouveau.','Assaut refusé')}}
function assaut(p){S.prop=null;S.assaut={b:p.b,t0:now(),nom:p.nom,ok:p.b===A.h};S.raids--;SONS.vote();SONS.sirenes(6.5);setTimeout(()=>SONS.porte(),7200/1)}
function finAssaut(){const a=S.assaut,T=now();S.assaut=null;if(a.ok)return fin(true);
  S.rates.push(a.b);S.saut=T;S.min=Math.min(180,S.min+PENALITE);SONS.rate();S.rateDu={nom:a.nom};S.gel=T+8;
  dit('Raté','Personne au n° '+(a.b+1)+' ! '+PENALITE+' minutes perdues, et il ne reste que '+(S.raids>1?S.raids+' équipes':S.raids===1?'une équipe':'… plus d’équipe')+' d’assaut.','Personne au n° '+(a.b+1)+' !',true)}
const spm=()=>DUREES[du][1]/180;
function jeu(T){const dt=T-S.der;S.der=T;if(!S.assaut&&!S.appel)S.min=Math.min(180,S.min+dt/spm());const L=actifs(); /* l'horloge retient son souffle pendant les appels et les assauts */
  /* les épingles des caméras : ce que les joueurs ont signalé, si le passage existe vraiment */
  {const vu=new Set(),pins=[];for(const p of L)if(p.L.includes('C'))for(const[cm,t]of p.pin){const k=cm+'-'+t,x=A.cams[cm].find(q=>q.t===t);if(x&&!vu.has(k)&&pins.length<10){vu.add(k);pins.push([cm,t,x.vers])}}if(pins.length>S.pins.length)SONS.epingle();S.pins=pins}
  /* le labo : anneaux en retard, bruits de fond isolés par un téléphone ou, à défaut, par le labo */
  S.labo=S.labo.filter(l=>T<l.quand||(anneau(l.i),false));
  S.sons=S.sons.filter(s=>!(T>=s.limite||L.some(p=>p.L.includes('E')&&p.sn.includes(s.i)))||(bruit(s.i),false));
  if(!S.msg||T>=S.msg.fin){if(S.msgs.length){const m=S.msgs.shift();S.msg={...m,fin:T+lec(m.t)};SONS.message()}else S.msg=null}
  if(S.appel){const a=S.appel,t=T-a.t0;
    if(a.dite<0&&t>=a.sonne){a.dite=0;SONS.decroche();if(a.vrai&&A.bruits.length)SONS.fond(A.bruits[a.k%A.bruits.length],a.dur-a.sonne)}
    for(let i=0;i<a.lignes.length;i++)if(a.dite===i&&t>=a.debuts[i]){a.dite=i+1;SONS.voix(Math.min(a.durs[i]-1.1,mots(a.lignes[i])*.3+.5))}
    if(a.vrai&&t>=a.sonne&&a.trace<1){const n=L.filter(p=>p.L.includes('E')&&p.tr[0]===a.k&&p.tr[1]&&T-p.vu<1.5).length;a.trace=Math.min(1,a.trace+dt*Math.min(n,2)/T_TRACE);if(a.trace>=1)SONS.verrou()}
    if(t>=a.dur)finAppel();return}
  if(S.assaut){if(T-S.assaut.t0>=9.5)finAssaut();return}
  if(S.prop)return vote(T);
  if(S.rateDu)return appel('rate');
  if(S.min>=180)return appel('minuit');
  if(S.raids<=0)return fin(false,'equipes');
  if(S.ch<4&&S.min>=HEURES_APPELS[S.ch])return appel(S.ch);
  /* une proposition d'assaut */
  for(const p of L)if(p.veut!==undefined){const b=p.veut;p.veut=undefined;if(T<S.gel||S.rates.includes(b))continue;S.prop={id:++num,b,par:p.id,nom:p.n,t0:T,oui:1,non:0};SONS.vote();if(L.length<=1)return assaut(S.prop);break}}
let sec=-1;
function tick(){const T=now();
  if(P.k==='attente'){for(const[id,p]of J)if(!vivant(p))J.delete(id);const H=[...J.values()];if(!H.length){departA=0;return diffuse()}
    const ok=H.filter(p=>p.ok===P.n).length;if(ok>=H.length&&departA-T>4)departA=T+4;if(!departA)departA=T+45;if(T>=departA)lance();return diffuse()}
  roles();
  if(P.k==='intro'){const L=actifs(),a=T-P.t0;if(L.length&&L.every(p=>p.ok===P.n)&&P.dur-a>1.2)P.dur=a+1.2;if(a>=P.dur){P={k:'jeu',n:++num,t0:T,dur:0,d:{}};S.der=T;diffuse(true)}}
  else if(P.k==='jeu'){jeu(T);const r=Math.ceil((180-S.min)*spm());if(S&&P.k==='jeu'&&r!==sec){sec=r;if(r<=10&&r>0&&!S.appel&&!S.assaut)SONS.tic(r%2)}}
  else if(P.k==='fin'){const a=T-P.t0,L=actifs();if(a>12&&L.length&&L.every(p=>p.ok===P.n)&&P.dur-a>1.5)P.dur=a+1.5;if(a>=P.dur)return salle()}
  if(actifs().length)seulDepuis=T;else if(T-seulDepuis>90)return salle();
  diffuse();prives()}

/* ---------- ce que l'écran envoie ---------- /e : pour tous ; /p/<id> : le dossier d'un seul téléphone */
const clients=[];let derD=0;
const publie=(s,m)=>{const t=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+s,t,{qos:0})};
function diffuse(force){const T=now();if(!force&&T-derD<.45)return;derD=T;const L=P.k==='attente'?[...J.values()]:actifs(),R=P.k==='attente'?pistesDe(L.length):null,m={ph:P.k,n:P.n,t:+(P.k==='attente'?(departA?departA-T:0):P.dur-(T-P.t0)).toFixed(1),
    j:L.map((p,i)=>[p.id,p.n,R?R[i]:p.L]),ok:L.filter(p=>p.ok===P.n).length};
  if(S&&A){const a=S.appel,p=S.prop;Object.assign(m,{g:S.g,m:+S.min.toFixed(1),sp:+spm().toFixed(2),ch:S.ch,ap:a?[a.k,T-a.t0<a.sonne?0:1,Math.round(a.trace*100),+(a.dur-(T-a.t0)).toFixed(1)]:0,an:S.ant.map(o=>[o.a,o.lo,o.hi,o.i]),lb:S.labo.map(l=>l.i),br:S.bruits.map(b=>[b.i,b.b]),bd:S.sons.map(s=>s.i),
      ra:S.raids,rt:S.rates,pp:p?[p.id,p.b,p.nom,p.oui,p.non,Math.max(0,Math.ceil(T_VOTE-(T-p.t0))),p.par]:0,as:S.assaut?[S.assaut.b]:0,gel:T<S.gel?1:0});
    if(P.k==='fin')m.fin={g:P.d.gagne?1:0,h:A.h,min:+P.d.min.toFixed(0),r:P.d.raison||'',ga:P.d.gage,us:A.us[A.h],vo:A.vo[A.h],po:A.po[A.h]}}
  publie('/e',m)}
function prives(force){if(!S||!A)return;const T=now(),por=roles();for(const p of actifs()){const rangs={};for(const k of'TCAE')rangs[k]=[por[k].indexOf(p.id),por[k].length];
    const m={n:P.n,L:p.L,v:S.ver,...dossier(A,p.L,rangs,S.ch)};if(p.L.includes('E'))m.E=S.dits;const cle=JSON.stringify(m);if(!force&&cle===p.cle&&T-(p.envoi||0)<3)continue;p.cle=cle;p.envoi=T;publie('/p/'+p.id,m)}}
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}})))}
relais();
for(const f of['400 40px Bebas','600 40px Barlow','700 40px "Barlow Condensed"','400 40px Elite'])document.fonts?.load(f);

/* ---------- mise en page ---------- */
const cv=$('vue'),c=cv.getContext('2d');let W=0,H=0,G={asp:1.78},V=null,cleV='';
function mesure(){W=cv.width=innerWidth;H=cv.height=innerHeight;const asp=A?A.asp:VILLE.forme(W,H),mw=Math.min(W,H*asp),mh=mw/asp,reste=H-mh,bas=MUR?0:Math.min(reste*.26,H*.05),haut=reste>H*.06;
  G={asp,mw,mh,mx:(W-mw)/2,my:haut?reste-bas:reste/2,s:mh/100,hp:haut?Math.max(H*.13,reste-bas-H*.014):H*.132,haut};
  const k=Math.round(mw)+'x'+Math.round(mh)+'x'+asp;if(k!==cleV){cleV=k;V=VILLE.peint(mw,mh,asp)}}
addEventListener('resize',mesure);

/* ---------- outils de dessin ---------- */
function coupe(t,w){const L=[];for(const par of t.split('\n')){let l='';for(const m of par.split(' ')){const q=l?l+' '+m:m;if(c.measureText(q).width>w&&l){L.push(l);l=m}else l=q}L.push(l)}return L}
function texte(t,x,y,w,h,taille,col=CREME,f=TXT,gras=600,al='center',int=1.14){let s=taille,L;for(;;s*=.95){c.font=gras+' '+s+'px '+f;L=coupe(t,w);if(L.length*s*int<=h&&L.every(l=>c.measureText(l).width<=w*1.01)||s<5)break}
  if(L.length>1&&al==='center'&&!t.includes('\n'))for(let k=.55;k<1;k+=.05){const M=coupe(t,w*k);if(M.length===L.length){L=M;break}}
  c.fillStyle=col;c.textAlign=al;c.textBaseline='alphabetic';const y0=y+h/2-L.length*s*int/2+s*.84;L.forEach((l,i)=>c.fillText(l,x,y0+i*s*int));return{s,n:L.length,L,y0,int}}
function cadre(x,y,w,h){c.save();c.shadowColor='rgba(0,0,0,.75)';c.shadowBlur=H*.022;const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(13,17,26,.96)');g.addColorStop(1,'rgba(6,8,14,.96)');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
  /* un ruban de police en bas du panneau */
  const t=Math.max(3,H*.0075);c.save();c.beginPath();c.rect(x,y+h-t,w,t);c.clip();c.fillStyle='#f2c230';c.fillRect(x,y+h-t,w,t);c.fillStyle='#15171c';for(let i=x-t*3;i<x+w+t;i+=t*2.6){c.beginPath();c.moveTo(i,y+h);c.lineTo(i+t*1.3,y+h);c.lineTo(i+t*2.3,y+h-t);c.lineTo(i+t,y+h-t);c.fill()}c.restore();
  c.strokeStyle='rgba(255,207,90,.3)';c.lineWidth=Math.max(1,H*.0015);c.strokeRect(x+.5,y+.5,w-1,h-1)}
/* le corbeau, signature du tueur : un sceau clair, l'oiseau en noir */
function sceau(x,y,r){c.save();c.translate(x,y);c.scale(r,r);c.fillStyle='#e9dfc4';c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.strokeStyle='#15171c';c.lineWidth=.05;c.beginPath();c.arc(0,0,.9,0,TAU);c.stroke();c.fillStyle='#111318';
  c.save();c.rotate(-.32);c.beginPath();c.ellipse(.08,.12,.46,.27,0,0,TAU);c.fill();c.restore();c.beginPath();c.arc(-.3,-.22,.2,0,TAU);c.fill();
  c.beginPath();c.moveTo(-.44,-.32);c.lineTo(-.82,-.14);c.lineTo(-.42,-.12);c.fill();c.beginPath();c.moveTo(.3,.02);c.lineTo(.78,.5);c.lineTo(.62,.56);c.lineTo(.12,.3);c.fill();
  c.strokeStyle='#111318';c.lineWidth=.06;c.beginPath();c.moveTo(-.02,.36);c.lineTo(-.04,.64);c.moveTo(.14,.36);c.lineTo(.14,.64);c.moveTo(-.16,.66);c.lineTo(.26,.66);c.stroke();c.fillStyle='#e9dfc4';c.beginPath();c.arc(-.34,-.26,.045,0,TAU);c.fill();c.restore()}
const GLYPHES={
  cloches(){c.beginPath();c.moveTo(-.52,.32);c.quadraticCurveTo(-.4,-.05,-.3,-.25);c.quadraticCurveTo(0,-.78,.3,-.25);c.quadraticCurveTo(.4,-.05,.52,.32);c.closePath();c.fill();c.beginPath();c.arc(0,.5,.13,0,TAU);c.fill()},
  train(){c.beginPath();c.roundRect(-.42,-.6,.84,.9,.2);c.fill();c.save();c.fillStyle='#10131a';c.fillRect(-.28,-.44,.56,.3);c.beginPath();c.arc(-.22,.08,.08,0,TAU);c.arc(.22,.08,.08,0,TAU);c.fill();c.restore();c.lineWidth=.1;c.beginPath();c.moveTo(-.28,.34);c.lineTo(-.5,.64);c.moveTo(.28,.34);c.lineTo(.5,.64);c.stroke()},
  corne(){c.lineWidth=.12;c.beginPath();c.arc(0,-.5,.13,0,TAU);c.stroke();c.beginPath();c.moveTo(0,-.37);c.lineTo(0,.56);c.moveTo(-.26,-.14);c.lineTo(.26,-.14);c.stroke();c.beginPath();c.arc(0,.1,.46,.12*Math.PI,.88*Math.PI);c.stroke()},
  manege(){c.beginPath();c.moveTo(-.6,-.08);c.lineTo(0,-.62);c.lineTo(.6,-.08);c.closePath();c.fill();c.lineWidth=.09;c.beginPath();for(const x of[-.42,0,.42]){c.moveTo(x,-.08);c.lineTo(x,.46)}c.moveTo(-.56,.5);c.lineTo(.56,.5);c.stroke()},
  sirene(){c.fillRect(-.15,-.52,.3,1.04);c.fillRect(-.52,-.15,1.04,.3)},
  usine(){c.beginPath();c.moveTo(-.58,.5);c.lineTo(-.58,-.02);c.lineTo(-.22,-.3);c.lineTo(-.22,-.02);c.lineTo(.12,-.3);c.lineTo(.12,-.02);c.lineTo(.28,-.02);c.lineTo(.28,-.62);c.lineTo(.5,-.62);c.lineTo(.5,.5);c.closePath();c.fill()}};
function voiture(x,y,l,ok){c.save();c.translate(x,y);c.globalAlpha*=ok?1:.28;c.fillStyle='#e8ecf2';c.beginPath();c.roundRect(-l/2,-l*.22,l,l*.44,l*.1);c.fill();c.fillStyle='#1d4fc4';c.fillRect(-l*.12,-l*.22,l*.2,l*.44);c.fillStyle='#10131a';c.fillRect(l*.14,-l*.17,l*.14,l*.34);c.fillRect(-l*.32,-l*.17,l*.1,l*.34);c.fillStyle=ok?'#4d8dff':'#555';c.fillRect(-l*.06,-l*.12,l*.08,l*.24);c.restore()}

/* ---------- la carte : tout ce qui se dessine par-dessus la ville, en pas ---------- */
const NOMS={G:[.225,.4],C:[.5,.395],P:[.855,.395],U:[.14,.715],S:[.455,.783],H:[.82,.705]};
function etiquette(t,x,y,taille,col,fond='rgba(8,11,17,.9)',bord){c.font='600 '+taille+'px '+TXT;const w=c.measureText(t).width+taille*.9,h=taille*1.45;c.fillStyle=fond;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h*.28);c.fill();if(bord){c.strokeStyle=bord;c.lineWidth=taille*.09;c.stroke()}c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+taille*.06);return w}
function carte(T){const WP=V.WP,jeuEnCours=P.k==='jeu'||P.k==='fin',a=T-P.t0;
  /* les noms des quartiers */
  c.save();c.globalAlpha=P.k==='attente'?.35:.6;c.font='600 1.85px '+TXT;c.textAlign='center';c.textBaseline='middle';try{c.letterSpacing='0.55px'}catch(e){}for(const k in NOMS){const t=QUARTIERS[k].n.toUpperCase(),x=NOMS[k][0]*WP,y=NOMS[k][1]*100;c.fillStyle='rgba(0,0,0,.7)';c.fillText(t,x+.12,y+.14);c.fillStyle='#dfe6f2';c.fillText(t,x,y)}try{c.letterSpacing='0px'}catch(e){}c.restore();
  if(P.k==='attente')return;
  if(S){/* les halos des bruits de fond */
    for(const o of S.bruits){const k=lisse((T-o.t)/1.6),col='255,214,110';c.save();
      if(o.b==='train'){c.lineCap='round';c.strokeStyle=`rgba(${col},${.11*k})`;c.lineWidth=VILLE.PORTEE.train*2*k;c.beginPath();V.rail.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
        /* ses deux bords, en pointillés comme les autres halos */
        c.strokeStyle=`rgba(${col},.75)`;c.lineWidth=.28;c.lineCap='butt';c.setLineDash([.5,.9]);c.lineDashOffset=T*.8;const r=VILLE.PORTEE.train*k,n=V.rail.length;for(const sg of[-1,1]){c.beginPath();V.rail.forEach((p,i)=>{const a=V.rail[Math.max(0,i-1)],b=V.rail[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,x=p[0]-dy/d*r*sg,y=p[1]+dx/d*r*sg;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()}c.setLineDash([]);
        pastille('train',V.xRail(40.5)+.2,40.5,T-o.t)}
      else for(const s of VILLE.SOURCES[o.b]){const x=s[0]*WP,y=s[1]*100,r=VILLE.PORTEE[o.b]*k;c.fillStyle=`rgba(${col},.1)`;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle=`rgba(${col},.75)`;c.lineWidth=.28;c.setLineDash([.5,.9]);c.lineDashOffset=T*.8;c.stroke();c.setLineDash([]);pastille(o.b,x,y,T-o.t)}c.restore()}
    /* les anneaux des antennes */
    for(const o of S.ant){const[x,y]=V.ants[o.a],k=lisse((T-o.t)/2),col=ANTENNES[o.a].c,hi=o.hi*k,lo=o.lo*k;c.save();c.globalAlpha=.15;c.fillStyle=col;c.beginPath();c.arc(x,y,hi,0,TAU);c.arc(x,y,lo,0,TAU,true);c.fill('evenodd');
      c.globalAlpha=.9;c.strokeStyle=col;c.lineWidth=.34;c.setLineDash([1.5,1]);c.lineDashOffset=-T*1.1;c.beginPath();c.arc(x,y,hi,0,TAU);c.stroke();c.lineDashOffset=T*1.1;c.beginPath();c.arc(x,y,lo,0,TAU);c.stroke();c.setLineDash([]);
      if(T-o.t<2.4){c.globalAlpha=.5*(1-(T-o.t)/2.4);c.lineWidth=.7;c.beginPath();c.arc(x,y,hi,0,TAU);c.stroke()}
      /* son nom, posé dans l'anneau, du côté du centre de la carte */
      if(k>.95){const dx=WP/2-x,dy=52-y,d=Math.hypot(dx,dy)||1,m=(o.lo+o.hi)/2;let ex=x+dx/d*m,ey=y+dy/d*m;ex=clamp(ex,7,WP-7);ey=clamp(ey,19,95);c.globalAlpha=1;etiquette(ANTENNES[o.a].n.toUpperCase(),ex,ey,1.5,'#0b0e14',col)}c.restore()}}
  /* les antennes */
  V.ants.forEach((p,i)=>{const n=ANTENNES[i],bas=p[1]<50;c.save();c.strokeStyle=n.c;c.lineWidth=.2;c.globalAlpha=.9;for(const r of[1.7,2.5]){c.beginPath();c.arc(p[0],p[1],r,-2.3,-.84);c.stroke()}etiquette('ANTENNE '+n.n.toUpperCase(),clamp(p[0],7.5,WP-7.5),p[1]+(bas?2.9:-2.9),1.3,n.c);c.restore()});
  /* les caméras et les passages épinglés */
  V.cams.forEach((p,i)=>{const x=p[0],y=p[1];c.save();c.fillStyle='rgba(8,11,17,.92)';c.beginPath();c.roundRect(x-2.5,y-1.05,5,2.1,.5);c.fill();c.strokeStyle='#e8ecf2';c.lineWidth=.12;c.stroke();c.fillStyle='#e8ecf2';c.beginPath();c.roundRect(x-2,y-.5,1.15,1,.2);c.fill();c.beginPath();c.moveTo(x-.8,y);c.lineTo(x-.2,y-.5);c.lineTo(x-.2,y+.5);c.fill();
    c.font='700 1.5px '+TXT;c.textAlign='left';c.textBaseline='middle';c.fillText('C'+(i+1),x+.2,y+.08);c.restore()});
  if(S){const par={};for(const[cm,t,vers]of S.pins){const q=CAMERAS[cm].q,pont=cm>=4,sens=vers===q[1]?1:-1,dx=pont?0:sens,dy=pont?sens:0,cle=cm+'_'+sens,n=par[cle]=(par[cle]||0)+1,[x,y]=V.cams[cm],x0=x+dx*3.1+(pont?(n-1)*5.4-2.2:0),y0=y+dy*1.7+(pont?0:(n-1)*2.5*(y<50?-1:1)+(y<50?-2.3:2.3)),x1=x0+dx*3.4,y1=y0+dy*3.4;
      c.save();c.strokeStyle='#ffd23a';c.fillStyle='#ffd23a';c.lineWidth=.5;c.lineCap='round';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(x1+dx*1.2,y1+dy*1.2);c.lineTo(x1-dy*.9,y1+dx*.9);c.lineTo(x1+dy*.9,y1-dx*.9);c.fill();
      etiquette(heure(1200+t),pont?x0+2.6:x0+dx*1.6,pont?y0+dy*1.7:y0+(y<50?-1.6:1.6)*0+(-1.5),1.35,'#15171c','#ffd23a');c.restore()}}
  /* les seize bâtiments suspects */
  const visibles=P.k==='intro'?Math.floor(clamp((a-9.5)/7,0,1)*NB+.001):NB;
  V.bats.forEach((p,i)=>{if(i>=visibles)return;const[x,y]=p,rate=S.rates.includes(i),cible=S.prop?.b===i||S.assaut?.b===i,trouve=P.k==='fin'&&i===A.h,r=1.95,pop=P.k==='intro'?lisse((a-9.5-i*7/NB)/.4):1;c.save();c.translate(x,y);c.scale(pop,pop);
    if(cible||trouve){const k=.5+.5*Math.sin(T*6);c.strokeStyle=trouve&&!P.d.gagne?'#ff4b4b':'#ffd23a';c.lineWidth=.45;c.globalAlpha=.55+.45*k;c.beginPath();c.arc(0,0,3.6+k*.9,0,TAU);c.stroke();c.globalAlpha=1}
    c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(.28,.34,r,0,TAU);c.fill();c.fillStyle=rate?'#3d424b':ROUGE;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.strokeStyle=rate?'#8b919b':'#fff';c.lineWidth=.24;c.stroke();
    c.fillStyle=rate?'#aab0ba':'#fff';c.font='700 2.3px '+TXT;c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,0,MUR?.14:-.02);if(!MUR)c.fillRect(-.78,1.06,1.56,.17); /* au sol, le trait montre le bas du chiffre */
    if(rate){c.strokeStyle='#ff5a5a';c.lineWidth=.4;c.lineCap='round';c.beginPath();c.moveTo(-1.5,-1.5);c.lineTo(1.5,1.5);c.moveTo(1.5,-1.5);c.lineTo(-1.5,1.5);c.stroke()}c.restore()});
  /* l'assaut : les voitures partent du commissariat, gyrophares allumés */
  if(S.assaut){const t=T-S.assaut.t0,[x0,y0]=V.L.commissariat,[x1,y1]=V.bats[S.assaut.b],d=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/d,ny=(x1-x0)/d;c.fillStyle=`rgba(0,0,6,${.4*lisse(t/1.2)})`;c.fillRect(0,0,WP,100);
    c.save();c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const k=lisse((t-i*.35)/5.6),dec=(i-2)*1.1*Math.sin(k*Math.PI),fin_=3.2,ang=i/5*TAU,x=mix(x0,x1+Math.cos(ang)*fin_,k)+nx*dec,y=mix(y0,y1+Math.sin(ang)*fin_,k)+ny*dec,bl=Math.floor(T*7+i)%2;
      c.globalAlpha=1;c.fillStyle=bl?'rgba(60,120,255,.95)':'rgba(255,50,50,.95)';for(const r of[3.4,1.5,.5]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,bl?'rgba(80,140,255,.75)':'rgba(255,60,60,.75)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}}
    if(t>6){const g=c.createRadialGradient(x1,y1,0,x1,y1,9);g.addColorStop(0,`rgba(255,250,235,${.55*lisse((t-6)/1)})`);g.addColorStop(1,'rgba(255,250,235,0)');c.fillStyle=g;c.beginPath();c.arc(x1,y1,9,0,TAU);c.fill()}c.restore()}
  /* la fin : la ville s'éteint si le Corbeau s'échappe, les gyrophares restent s'il est pris */
  if(P.k==='fin'){const[x,y]=V.bats[A.h];if(!P.d.gagne){c.save();c.fillStyle=`rgba(0,0,5,${.72*lisse(a/3)})`;c.beginPath();c.rect(0,0,WP,100);c.arc(x,y,7,0,TAU,true);c.fill('evenodd');c.restore()}
    else{c.save();c.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const ang=i/5*TAU,bl=Math.floor(T*7+i)%2,g=c.createRadialGradient(x+Math.cos(ang)*3.2,y+Math.sin(ang)*3.2,0,x+Math.cos(ang)*3.2,y+Math.sin(ang)*3.2,3.4);g.addColorStop(0,bl?'rgba(80,140,255,.75)':'rgba(255,60,60,.75)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x+Math.cos(ang)*3.2,y+Math.sin(ang)*3.2,3.4,0,TAU);c.fill()}c.restore()}}}
function pastille(k,x,y,age){c.save();c.translate(x,y);const s=1.9*(1+.25*Math.max(0,1-age/1.2));c.scale(s,s);c.fillStyle='rgba(8,11,17,.94)';c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.strokeStyle='#ffd66e';c.lineWidth=.1;c.stroke();c.fillStyle=c.strokeStyle='#ffd66e';c.scale(.82,.82);GLYPHES[k]();c.restore()}

/* ---------- le panneau du haut ---------- */
const ATTENTES=[['L’enquête','Chacun suit sa piste sur son téléphone. Dites tout haut ce que vous trouvez !','Dites tout haut ce que vous trouvez'],
  ['La carte','Les 16 pastilles rouges sont les bâtiments abandonnés de Brumont. Le Corbeau se cache dans l’un d’eux.','Le Corbeau est dans un des 16 bâtiments'],
  ['L’assaut','Quand vous êtes sûrs, proposez l’assaut depuis un téléphone. Une erreur coûte '+PENALITE+' minutes et une équipe.','Sûrs de vous ? Proposez l’assaut'],
  ['Les indices','La cachette est à l’intérieur de chaque anneau de couleur et de chaque halo doré. Croisez-les avec les témoins et les archives.','La cachette est dans tous les anneaux']];
function moment(T){const a=T-P.t0,L=(e,t,b)=>({e,t,b:b||t});
  switch(P.k){
   case'attente':return J.size?L('Le tueur de la ville',`${J.size} enquêteur${J.size>1?'s':''} au commissariat. L’enquête commence dans ${Math.max(0,Math.ceil(departA-T))} secondes, ou dès que tout le monde a touché « Prêt ».`,'Scannez le code pour enquêter'):L('Le tueur de la ville','Scannez le code avec vos téléphones. Chacun suivra une piste : les témoins, les caméras, les archives ou l’écoute.','Scannez le code pour enquêter');
   case'intro':return a<9.5?L('Brumont, 21 heures','Le tueur que les journaux appellent « le Corbeau » vient de téléphoner au commissariat. À minuit, il frappera de nouveau.','Brumont, 21 heures')
     :a<20?L('Seize bâtiments abandonnés','Il se cache dans l’un des seize bâtiments abandonnés de la ville : les pastilles rouges de la carte. Lequel ?','Où se cache le Corbeau ?')
     :L('Chacun sa piste','Regardez votre téléphone : chacun suit une piste. Dites tout haut ce que vous trouvez, et lancez l’assaut quand vous êtes sûrs.','Chacun sa piste : parlez-vous !');
   case'jeu':{if(S.assaut){const t=T-S.assaut.t0;return t<6.4?L('Assaut','Les voitures foncent vers le n° '+(S.assaut.b+1)+'…','Assaut sur le n° '+(S.assaut.b+1)):L('Assaut','Les policiers enfoncent la porte du n° '+(S.assaut.b+1)+'…','On enfonce la porte…')}
     if(S.prop){const p=S.prop;return L('Vote · '+Math.max(0,Math.ceil(T_VOTE-(T-p.t0)))+' s',`${p.nom} propose l’assaut sur le n° ${p.b+1}. Votez sur vos téléphones : ${p.oui} pour, ${p.non} contre.`,'Assaut sur le n° '+(p.b+1)+' ? Votez !')}
     if(S.msg)return S.msg;const n=S.ant.length||S.bruits.length?4:3,k=Math.floor(T/11)%n;return L(...ATTENTES[k])}
   case'fin':{const d=P.d,n=A.h+1;if(d.gagne)return L('Le Corbeau est arrêté !',`Il se cachait bien au n° ${n}. Menottes à ${heure(1260+d.min)} : la ville peut dormir tranquille.`,'Le Corbeau est arrêté !');
     return d.raison==='equipes'?L('Plus d’équipe d’assaut',`Trois portes enfoncées pour rien… Le Corbeau se cachait au n° ${n}, et il court toujours.`,'Le Corbeau court toujours')
       :L('Minuit',`Trop tard : le Corbeau s’est envolé. Il se cachait au n° ${n}.`,'Trop tard : le Corbeau s’est envolé')}}
  return L('','','')}
function horloge(x,y,w,h){const m=S?S.min:0,T=now(),r=Math.max(0,180-m),urgent=S&&r<=20&&P.k==='jeu',saute=S&&T-S.saut<1.6,col=saute?'#ff5a5a':urgent&&Math.floor(T*2)%2?'#ff6a5a':CREME;
  c.save();if(saute){const k=1-(T-S.saut)/1.6;c.translate(x+w/2,y+h/2);c.scale(1+k*.18,1+k*.18);c.translate(-x-w/2,-y-h/2)}
  texte(heure(1260+m).replace(/ /g,' '),x+w/2,y+h*.02,w*.96,h*.66,h*.7,col,TITRE,400);c.restore();
  texte(P.k==='attente'?'minuit dans 3 h':r<=0?'minuit':r>=60?'minuit dans '+Math.floor(r/60)+' h '+String(Math.floor(r%60)).padStart(2,'0'):'minuit dans '+Math.ceil(r)+' min',x+w/2,y+h*.64,w*.96,h*.26,h*.2,urgent?'#ff8a72':'#aeb8c8',TXT,600)}
function haut(T){const m=moment(T),x=W*.012,y=H*.012,w=W-2*x,ap=S&&S.appel,h=ap?Math.max(G.hp,H*.3):G.hp;cadre(x,y,w,h);
  if(ap)return ligne(T,x,y,w,h,m);
  const g=Math.min(w*.17,h*1.9),e=h*.2;horloge(x+w*.008,y+h*.03,g,h*.9);
  c.fillStyle='rgba(255,207,90,.25)';c.fillRect(x+g+w*.012,y+h*.14,Math.max(1,H*.002),h*.68);c.fillRect(x+w-g-w*.012,y+h*.14,Math.max(1,H*.002),h*.68);
  const cx=x+g+w*.024,cw=w-2*g-w*.048;texte(m.e.toUpperCase(),cx+cw/2,y+h*.05,cw,e,e*1.02,OR,TITRE,400);texte(m.t,cx+cw/2,y+h*.27,cw,h*.62,h*.3,CREME,TXT,600,'center',1.12);
  /* à droite : les équipes d'assaut qui restent */
  const dx=x+w-g-w*.004;texte('ÉQUIPES D’ASSAUT',dx+g/2,y+h*.06,g*.9,e,e*.9,OR,TITRE,400);const n=S?S.raids:RAIDS,l=Math.min(g*.24,h*.36);for(let i=0;i<RAIDS;i++)voiture(dx+g/2+(i-1)*l*1.22,y+h*.5,l,i<n);
  texte(S&&P.k==='jeu'?(S.ch<4?'appel '+Math.max(1,S.ch)+' sur 4':'dernier appel passé'):'3 heures pour le trouver',dx+g/2,y+h*.68,g*.92,h*.2,h*.16,'#aeb8c8',TXT,600);
  bas(m)}
/* le rappel du bas, retourné pour ceux d'en face (au sol seulement) */
function bas(m){if(MUR||!m.b)return;const hb=Math.min(H*.046,Math.max(H*.034,H-G.my-G.mh>H*.03?H-G.my-G.mh-H*.004:H*.046));c.save();c.translate(W/2,H-hb/2-H*.004);c.rotate(Math.PI);c.font='600 '+hb*.6+'px '+TXT;const t=m.b+(S&&P.k==='jeu'?' · '+heure(1260+S.min):''),L=Math.min(W*.9,c.measureText(t).width+hb*1.8);c.fillStyle='rgba(8,11,17,.93)';c.fillRect(-L/2,-hb/2,L,hb);c.strokeStyle='rgba(255,207,90,.6)';c.lineWidth=Math.max(1,hb*.04);c.strokeRect(-L/2,-hb/2,L,hb);texte(t,0,-hb/2,L*.96,hb,hb*.6,CREME,TXT,600);c.restore()}
/* pendant un appel : le Corbeau en ligne, ses mots tapés à la machine, et la localisation */
function ligne(T,x,y,w,h,m){const a=S.appel,t=T-a.t0,g=Math.min(w*.19,h*.95),sonne=t<a.sonne,r=h*.2;
  /* à gauche : son sceau, qui tremble tant que ça sonne */
  const sx=x+g/2+w*.008+(sonne?Math.sin(T*46)*h*.012:0),sy=y+h*.33;sceau(sx,sy,r);
  texte('LE CORBEAU',x+g/2+w*.008,y+h*.56,g*.94,h*.17,h*.17,OR,TITRE,400);texte(sonne?'numéro masqué · ça sonne…':'numéro masqué · en ligne',x+g/2+w*.008,y+h*.73,g*.94,h*.12,h*.085,'#aeb8c8',TXT,600);
  /* au centre : ce qu'il dit */
  const cx=x+g+w*.03,cw=w-2*g-w*.06;c.fillStyle='rgba(255,207,90,.25)';c.fillRect(x+g+w*.016,y+h*.1,Math.max(1,H*.002),h*.76);c.fillRect(x+w-g-w*.016,y+h*.1,Math.max(1,H*.002),h*.76);
  if(sonne){texte('APPEL ANONYME',cx+cw/2,y+h*.2,cw,h*.4,h*.34,CREME,TITRE,400);texte(a.vrai?'Écoute : garde le doigt appuyé sur ton téléphone pour le localiser !':'Il rappelle…',cx+cw/2,y+h*.6,cw,h*.2,h*.12,OR,TXT,600)}
  else{const dites=a.lignes.filter((_,i)=>t>=a.debuts[i]),txt=dites.map(l=>'« '+l+' »').join('\n');c.save();const R=texte(a.lignes.map(l=>'« '+l+' »').join('\n'),cx,y+h*.08,cw,h*.78,Math.min(h*.17,H*.05),'rgba(0,0,0,0)',MACH,400,'left',1.22);
    /* on réécrit par-dessus, lettre après lettre, dans la mise en page calculée pour le texte entier */
    c.fillStyle=CREME;c.font='400 '+R.s+'px '+MACH;c.textAlign='left';let n=0,li=0;const vus=dites.length-1,frappe=Math.floor((t-a.debuts[vus])*34);let reste=dites.slice(0,vus).reduce((s,l)=>s+l.length+4,0)+Math.min(dites[vus].length+4,frappe);
    for(const l of R.L){if(reste<=0)break;c.fillText(l.slice(0,reste),cx,R.y0+li*R.s*R.int);reste-=l.length+1;li++}c.restore()}
  /* à droite : la localisation */
  const dx=x+w-g-w*.008;if(a.vrai){const k=a.trace,cy=y+h*.36,rr=h*.2;texte('LOCALISATION',dx+g/2,y+h*.56,g*.94,h*.17,h*.15,OR,TITRE,400);
    c.lineWidth=rr*.2;c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.arc(dx+g/2,cy,rr,0,TAU);c.stroke();c.strokeStyle=k>=1?'#74e39a':OR;c.lineCap='round';c.beginPath();c.arc(dx+g/2,cy,rr,-Math.PI/2,-Math.PI/2+TAU*Math.max(.003,k));c.stroke();c.lineCap='butt';
    texte(k>=1?'OK':Math.round(k*100)+' %',dx+g/2,cy-rr*.5,rr*1.5,rr,rr*.7,k>=1?'#74e39a':CREME,TITRE,400);
    texte(k>=1?'Antenne '+ANTENNES[A.ant[a.k].a].n+' accrochée':sonne?'':'Écoute : garde le doigt appuyé !',dx+g/2,y+h*.73,g*.94,h*.13,h*.085,k>=1?'#74e39a':'#aeb8c8',TXT,600)}
  else{horloge(dx,y+h*.2,g,h*.6)}
  bas({b:sonne?'Appel anonyme…':'Le Corbeau est en ligne'})}

/* ---------- l'accueil : le code à scanner ---------- */
let qrCv=null;
function qr(){const i=Math.max(0,relaisOk),R=new URLSearchParams(location.search).get('relais'),u=new URL('m.html',location.href);u.search=paramsManette(R);u.hash=code+'-'+i;if(qrUrl===u.href)return;qrUrl=u.href;const q=qrcode(0,'M');q.addData(qrUrl);q.make();const n=q.getModuleCount(),s=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=(n+6)*s;const x=qrCv.getContext('2d');x.fillStyle='#fffaf0';x.fillRect(0,0,qrCv.width,qrCv.height);x.fillStyle='#0b0e14';for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(q.isDark(a,b))x.fillRect((b+3)*s,(a+3)*s,s,s)}
function accueil(T){qr();const L=[...J.values()].sort((a,b)=>a.arr-b.arr),R=pistesDe(L.length),y0=G.haut?G.my:H*.012+G.hp,dispo=H-y0-(MUR?0:H*.06),t=Math.min(dispo*.42,W*.26),ph=t*1.62+(L.length?t*.42:0),pw=Math.max(t*1.34,Math.min(W*.6,t*2.3)),x=W/2-pw/2,y=y0+(dispo-ph)/2;cadre(x,y,pw,ph);
  texte('LE TUEUR DE LA VILLE',W/2,y+t*.05,pw*.92,t*.24,t*.24,OR,TITRE,400);if(relaisOk>=0)c.drawImage(qrCv,W/2-t/2,y+t*.31,t,t);else texte('Connexion…',W/2,y+t*.31,t,t,t*.12);
  texte('Code '+code,W/2,y+t*1.34,pw*.9,t*.18,t*.15,CREME,TITRE,400);
  if(L.length){const n=L.length,col=Math.min(n,n>8?4:n>4?3:n),lg=Math.ceil(n/col),cw=pw*.94/col,ch=Math.min(t*.2,t*.4/lg);L.forEach((p,i)=>{const cxx=x+pw*.03+cw*(i%col+.5),cy=y+t*1.55+ch*(i/col|0);c.fillStyle=PISTES[R[i][0]].c;c.beginPath();c.arc(cxx-cw*.42,cy+ch*.5,ch*.2,0,TAU);c.fill();texte(p.n+(p.ok===P.n?' ✓':''),cxx+cw*.03,cy,cw*.76,ch,ch*.62,p.ok===P.n?'#9ff0b8':CREME,TXT,600)})}}
/* la fin : le bilan, sous le panneau du haut */
function bilan(T){const a=T-P.t0,d=P.d;if(a<5.5)return;const k=lisse((a-5.5)/.8),y0=(G.haut?G.my:H*.012+G.hp)+H*.02,pw=Math.min(W*.74,H*1.25),ph=Math.min(H*.44,H-y0-H*.08),x=W/2-pw/2;c.save();c.globalAlpha=k;c.translate(0,(1-k)*-H*.03);cadre(x,y0,pw,ph);
  const u=USAGES[A.us[A.h]][0],fiche=`N° ${A.h+1} · ${u} · quartier ${QUARTIERS[A.q].de} · volets ${VOLETS[A.vo[A.h]]}, ${PORTES[A.po[A.h]][1]}`;
  if(d.gagne){const rg=RANGS.find(r=>d.min<=r[0])[1];texte(rg.toUpperCase(),W/2,y0+ph*.05,pw*.9,ph*.2,ph*.19,OR,TITRE,400);texte(`Arrêté à ${heure(1260+d.min)}`+(d.rec?' · nouveau record !':record?' · record : '+heure(1260+record):''),W/2,y0+ph*.25,pw*.9,ph*.12,ph*.1,d.rec?'#9ff0b8':CREME,TXT,600);
    texte(fiche,W/2,y0+ph*.4,pw*.92,ph*.14,ph*.085,CREME,MACH,400);
    texte(`Ce qui le trahissait : ${A.bruits.length?'on entendait '+A.bruits.map(b=>BRUITS[b].n).join(' et ')+' derrière sa voix, ':''}sa camionnette ${ECHELLE[A.van&1]} est entrée ${QUARTIERS[A.q].a} à ${heure(1200+A.fin)}, et un bâtiment vide ne consomme pas d’eau.`,W/2,y0+ph*.56,pw*.9,ph*.3,ph*.085,'#c9d2e0',TXT,600)}
  else{texte('LE GAGE DU CORBEAU',W/2,y0+ph*.05,pw*.9,ph*.18,ph*.17,'#ff7a6a',TITRE,400);texte(d.gage,W/2,y0+ph*.24,pw*.9,ph*.4,ph*.13,CREME,TXT,600);texte(fiche,W/2,y0+ph*.68,pw*.92,ph*.14,ph*.075,'#c9d2e0',MACH,400)}
  texte('Nouvelle enquête dans '+Math.max(0,Math.ceil(P.dur-a))+' s',W/2,y0+ph*.86,pw*.9,ph*.09,ph*.065,'#aeb8c8',TXT,600);c.restore()}

/* ---------- boucle ---------- */
let der=now(),derT=0;
function image(){requestAnimationFrame(image);const T=now(),dt=clamp(T-der,0,.1);der=T;if(!W||W!==innerWidth||H!==innerHeight)mesure();if(T-derT>.1){derT=T;tick()}
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,W,H);c.drawImage(V.cv,G.mx,G.my);
  c.save();c.beginPath();c.rect(G.mx,G.my,G.mw,G.mh);c.clip();c.setTransform(G.s,0,0,G.s,G.mx,G.my);VILLE.vie(c,V,T,dt);
  if(P.k==='attente'){c.fillStyle='rgba(3,5,10,.5)';c.fillRect(0,0,V.WP,100)}carte(T);c.restore();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  haut(T);if(P.k==='attente')accueil(T);if(P.k==='fin')bilan(T)}
setInterval(()=>{if(document.hidden)tick()},500);

/* ---------- boutons ---------- */
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement)e.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.()};
const nomDu=()=>{$('duree').textContent='Durée : '+DUREES[du][0]};nomDu();$('duree').onclick=()=>{du=(du+1)%3;ls('tu_regl',du);nomDu()};
$('arret').onclick=()=>{if(P.k!=='attente')salle()};
$('nouveau').onclick=()=>{code=gen();ls('tu_code',code);J.clear();A=null;S=null;departA=0;P={k:'attente',n:++num,t0:now(),dur:0,d:{}};mesure();relais()};
addEventListener('pointerdown',()=>SONS.ouvre());addEventListener('keydown',()=>SONS.ouvre());
let cal=0;const reveille=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),4000)};addEventListener('mousemove',reveille);reveille();
mesure();requestAnimationFrame(image);
GEOGAME.commandes({actif:()=>P.k==='attente'?J.size>0:P.k==='intro'||P.k==='fin',suite(){if(P.k==='attente')departA=now();else P.t0=now()-P.dur},nom:()=>P.k==='attente'?'Commencer l’enquête':'Passer'}); // touches communes
window.__ecran={get code(){return code},get relaisOk(){return relaisOk},get P(){return P},get A(){return A},get S(){return S},J,get G(){return G},avance(s){decal+=s},tick,recoit,appel,restants:ch=>restants(A,ch),lance,salle,fin};
}
