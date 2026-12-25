/* Les règles du jeu, vérifiées une à une sans attendre : l'écran est mis en pause, des joueurs factices lui parlent directement
   et l'horloge est avancée à la main. node regles.mjs   (site servi sur 8800, relais aedes sur 8899). Sort en erreur au premier contrôle raté. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const B='http://127.0.0.1:8800/cachee/',R='ws://127.0.0.1:8899',err=[];
const b=await chromium.launch(),c=await b.newContext({viewport:{width:800,height:450}}),e=await c.newPage();
e.on('pageerror',x=>err.push('page : '+x.message+' '+(x.stack||'').split('\n')[1]));e.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))err.push('console : '+m.text().slice(0,200))});
/* l'horloge de la page est tenue par le banc : rien n'avance tout seul pendant qu'on calcule ou qu'on photographie */
await e.addInitScript(()=>{let t=5000;performance.now=()=>t;window.__temps=d=>{t+=d*1000}});
await e.goto(`${B}?relais=${R}&ecran=mur`);await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&!document.getElementById('charge'),null,{timeout:15000});
await e.evaluate(()=>{window.__pause=1;const X=__ecran;window.B={vu:{},n:1000,cl:{connected:true,publish(t,m){B.vu[t.split('/').pop()]=JSON.parse(m)}},
  msg(id,nom,c,x){X.recoit(SUJET+X.code+'/j/'+id,{id,n:nom,c,t:0,x:x||[]},this.cl)},
  vivants(){for(const p of X.J.values())if(!p.muet)this.msg(p.id,p.n,p.cd)},
  g(id,a,v){const p=X.J.get(id);this.msg(id,p.n,p.cd,[[++this.n,X.S.k,a,v]])},
  pas(s=.1,dt=.05){for(let t=0;t<s-1e-9;t+=dt){__temps(dt);this.vivants();X.tick(X.now(),dt)}},
  jusqua(f,max=120,dt=.05){let t=0;while(!f()&&t<max){this.pas(dt,dt);t+=dt}return t},
  entre(n){for(let i=0;i<n;i++)this.msg('j'+i,'Joueur'+i,i);this.pas(.2)},
  lance(m=0,d=0){X.accueil();X.REGL.m=m;X.REGL.d=d;X.emission()},
  /* aller à la première photo de la manche m et attendre qu'elle soit chargée (vrai chargement d'image) */
  async photo(m,i=0){const s=X.S.R.filter(s=>s.ph==='photo'&&s.m===m)[i];X.va(X.S.R.indexOf(s));for(let k=0;k<400&&!X.S.d.im;k++){await new Promise(r=>setTimeout(r,25));this.pas(.05)}this.pas(.7);return!!X.S.d.im}}});
let n=0;const ok=(nom,v,detail='')=>{n++;if(!v)err.push('✗ '+nom+(detail?' : '+JSON.stringify(detail):''));else if(process.env.LONG)console.log('✓ '+nom)};
const ev=(f,a)=>e.evaluate(f,a);

/* ----- l'accueil ----- */
let r=await ev(()=>{const X=__ecran;B.entre(3);const a=X.J.size;B.g('j0','P',1);B.g('j1','P',1);B.pas(3);const b=X.S.ph;B.g('j2','P',1);B.pas(1);const c=X.S.ph;B.pas(1.6);return[a,b,c,X.S.ph,B.vu.j0.ph]});
ok('trois joueurs entrent',r[0]===3);ok('pas de départ tant que tous ne sont pas prêts',r[1]==='attente'&&r[2]==='attente',r);ok('départ 2,2 s après le dernier « prêt »',r[3]==='generique',r);
r=await ev(()=>{const X=__ecran;X.accueil();const a=[X.REGL.m,X.REGL.d,X.REGL.n];B.g('j0','R','m');B.g('j0','R','d');B.g('j0','R','n');return[a,[X.REGL.m,X.REGL.d,X.REGL.n],B.vu.j0.R,localStorage.getItem('ic_duree')]});
ok('les réglages se changent depuis un téléphone',r[1][0]===(r[0][0]+1)%6&&r[1][1]===(r[0][1]+1)%3&&r[1][2]===(r[0][2]+1)%3,r);ok('le téléphone affiche les réglages',Array.isArray(r[2])&&r[2].length===3,r[2]);
r=await ev(()=>{const X=__ecran;X.accueil();for(let i=3;i<14;i++)B.msg('j'+i,'Joueur'+i,i%12);B.pas(.2);return[X.J.size,B.vu.j12&&B.vu.j12.ti,new Set([...X.J.values()].map(p=>p.c)).size]});
ok('douze joueurs au plus, le treizième est prévenu',r[0]===12&&/pleine/.test(r[1]||''),r);ok('douze couleurs différentes',r[2]===12,r);
await e.reload();await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&!document.getElementById('charge'));
await e.evaluate(()=>{window.__pause=1;const X=__ecran;window.B={vu:{},n:1000,cl:{connected:true,publish(t,m){B.vu[t.split('/').pop()]=JSON.parse(m)}},
  msg(id,nom,c,x){X.recoit(SUJET+X.code+'/j/'+id,{id,n:nom,c,t:0,x:x||[]},this.cl)},vivants(){for(const p of X.J.values())if(!p.muet)this.msg(p.id,p.n,p.cd)},g(id,a,v){const p=X.J.get(id);this.msg(id,p.n,p.cd,[[++this.n,X.S.k,a,v]])},
  pas(s=.1,dt=.05){for(let t=0;t<s-1e-9;t+=dt){__temps(dt);this.vivants();X.tick(X.now(),dt)}},jusqua(f,max=120,dt=.05){let t=0;while(!f()&&t<max){this.pas(dt,dt);t+=dt}return t},
  entre(n){for(let i=0;i<n;i++)this.msg('j'+i,'Joueur'+i,i);this.pas(.2)},lance(m=0,d=0){X.accueil();X.REGL.m=m;X.REGL.d=d;X.emission()},
  async photo(m,i=0){const s=X.S.R.filter(s=>s.ph==='photo'&&s.m===m)[i];X.va(X.S.R.indexOf(s));for(let k=0;k<400&&!X.S.d.im;k++){await new Promise(r=>setTimeout(r,25));this.pas(.05)}this.pas(.7);return!!X.S.d.im}}});

/* ----- la cagnotte ----- */
r=await ev(()=>{const X=__ecran,V=[];for(let i=0;i<=100;i++)V.push(X.pot(i/100));return[V[0],V[100],V.every((v,i)=>!i||v<=V[i-1]),V.every(v=>v%10===0),X.demi(1000),X.demi(730),X.demi(100)]});
ok('la cagnotte va de 1 000 à 100, par dizaines, sans jamais remonter',r[0]===1000&&r[1]===100&&r[2]&&r[3],r);ok('une erreur coûte la moitié, arrondie à la dizaine',r[4]===500&&r[5]===370&&r[6]===50,r);

/* ----- le déroulé ----- */
r=await ev(()=>{const X=__ecran;B.entre(4);const O=[];for(const d of[0,1,2]){B.lance(0,d);O.push(X.S.R.map(s=>s.ph+(s.m??'')).join(' '))}B.lance(3,0);O.push(X.S.R.map(s=>s.ph+(s.m??'')).join(' '));
  B.lance(0,2);const Q=X.S.R.filter(s=>s.q).map(s=>s.q.f);return[O,Q.length,new Set(Q).size,X.S.R.filter(s=>s.q).every(s=>X.PHOTOS.includes(s.q))]});
const attendu=n=>['generique0',...[0,1,2,3,4,5].flatMap(m=>['annonce'+m,...Array(n).fill('photo'+m),...(m<5?['classement'+m]:[])]),'victoire5','fin5'].join(' ');
ok('partie express : 6 manches de 2 photos',r[0][0]===attendu(2),r[0][0]);ok('partie normale : 6 manches de 3 photos',r[0][1]===attendu(3));ok('grand soir : 6 manches de 4 photos',r[0][2]===attendu(4));
ok('manche de départ 4 : on commence à la manche 4',r[0][3].startsWith('generique3 annonce3 photo3'),r[0][3]);ok('24 photos, toutes différentes',r[1]===24&&r[2]===24&&r[3],r);
r=await ev(()=>{const X=__ecran,V=new Set;let n=0;for(let k=0;k<12;k++){B.lance(0,2);for(const s of X.S.R)if(s.q){V.add(s.q.f);n++}}return[n,V.size,X.PHOTOS.length]});
ok('d’une partie à l’autre, on fait le tour des photos avant d’en revoir une',r[1]>=Math.min(r[0],r[2])-30,r);

/* ----- une photo ordinaire : buzzer, main, erreur, paris, bonne réponse ----- */
ok('la photo se charge',await ev(async()=>{B.lance(0,0);return B.photo(0)}));
r=await ev(()=>{const X=__ecran,d=X.S.d;return[d.o.length,new Set(d.o).size,d.o[d.b]===d.q.r,d.o.filter(x=>x!==d.q.r).every(x=>X.leurres(d.q.r,5).length===5),Object.values(B.vu).every(m=>m.ph==='jeu'&&m.o===undefined&&m.br===undefined&&m.b===undefined),B.vu.j0.st,B.vu.j0.po]});
ok('six réponses différentes, dont la bonne',r[0]===6&&r[1]===6&&r[2],r);ok('avant le buzz, aucun téléphone ne reçoit les réponses',r[4],r);ok('les téléphones peuvent buzzer',r[5]==='e'&&r[6]>900,r);
r=await ev(()=>{const X=__ecran,d=X.S.d;B.pas(6);const p0=d.p,T=X.now();
  /* j1 appuie 0,2 s avant j0, mais son message arrive après : c'est lui qui doit avoir la main */
  B.g('j0','B',T-.05);B.pas(.1);B.g('j1','B',T-.25);B.pas(.5);const qui=d.qui&&d.qui.id,p1=d.p,potM=d.potM;B.pas(1);
  return{p0,qui,p1,gel:d.p===p1,potM,pot:X.pot(p1),st:[B.vu.j0.st,B.vu.j1.st,B.vu.j2.st],o1:B.vu.j1.o,o0:B.vu.j0.o,re:B.vu.j1.re,pm:B.vu.j0.pm}});
ok('la photo avance (6 s = un sixième)',Math.abs(r.p0-6.7/36)<.02,r.p0);ok('le buzz le plus tôt l’emporte, même arrivé en second',r.qui==='j1',r.qui);ok('l’image se fige pendant la main',r.gel);
ok('la cagnotte est celle de l’instant du buzz',r.potM>=r.pot&&r.potM-r.pot<=20,[r.potM,r.pot]);ok('seul celui qui a la main voit les réponses',r.st.join()==='a,m,a'&&Array.isArray(r.o1)&&r.o1.length===6&&r.o0===undefined,r.st);ok('neuf secondes pour répondre',r.re>7&&r.re<=9,r.re);
r=await ev(()=>{const X=__ecran,d=X.S.d,J=X.J,s0=[...J.values()].map(p=>p.sc),potM=d.potM;B.g('j0','Y',1);B.g('j2','Y',0);B.g('j3','Y',0);B.g('j3','Y',1);B.g('j3','Y',0);
  const faux=(d.b+1)%6,mot=d.o[faux];B.g('j1','O',faux);B.g('j1','O',d.b);B.pas(.5);const avant=d.qui&&d.qui.id;B.pas(3);const p=d.p;B.pas(1);
  return{avant,qui:d.qui,sc:[...J.values()].map(p=>p.sc),s0,potM,demi:X.demi(potM),ex:[...d.ex],faux:d.faux,mot,el:d.el,nf:faux,repart:d.p>p,st:B.vu.j1.st,fa:B.vu.j0.fa,ft:B.vu.j1.ft,fx:B.vu.j1.fx,ph:X.S.ph,par:J.get('j2').st.paris+J.get('j3').st.paris+J.get('j0').st.paris}});
ok('le suspense dure au moins 2,8 s',r.avant==='j1');ok('mauvaise réponse : la main est rendue',r.qui===null&&r.ph==='photo',r.ph);
ok('mauvaise réponse : la moitié de la cagnotte en moins',r.sc[1]===r.s0[1]-r.demi,[r.sc,r.demi]);ok('on ne change pas de réponse après coup',r.faux.length===1&&r.faux[0]===r.mot,r.faux);
ok('paris : +50 pour ceux qui n’y croyaient pas, rien pour l’autre',r.sc[0]===r.s0[0]&&r.sc[2]===r.s0[2]+50&&r.sc[3]===r.s0[3]+50&&r.par===2,r.sc);ok('un pari se change tant que la réponse n’est pas tombée',r.sc[3]===r.s0[3]+50);
ok('le fautif est hors jeu sur cette photo',r.ex.join()==='j1'&&r.st==='x',r.st);ok('la mauvaise réponse est affichée et retirée des choix',r.el.join()===String(r.nf)&&r.fa.join()===r.mot,r.fa);ok('la photo repart',r.repart);ok('le téléphone du fautif est prévenu',r.ft==='faux'&&+r.fx===r.demi,[r.ft,r.fx]);
r=await ev(()=>{const X=__ecran,d=X.S.d;B.g('j1','B',X.now());B.pas(.6);const a=d.qui;B.g('j2','B',X.now());B.pas(.6);const o=B.vu.j2.o.map(x=>x[0]),jk0=B.vu.j2.jk;B.g('j1','Y',1);B.g('j2','J',1);B.pas(.2);
  const o2=B.vu.j2.o.map(x=>x[0]),jk1=B.vu.j2.jk;B.g('j2','J',1);B.pas(.2);const o3=B.vu.j2.o.map(x=>x[0]);return{a,qui:d.qui&&d.qui.id,o,o2,o3,b:d.b,el:d.el,jk0,jk1,hj:B.vu.j1.hj,pa:B.vu.j1.pa}});
ok('un joueur hors jeu ne peut plus buzzer',r.a===null&&r.qui==='j2',r.qui);ok('mais il peut parier',r.hj===1&&r.pa===1,[r.hj,r.pa]);ok('il reste cinq réponses après une erreur',r.o.length===5&&!r.o.includes(r.el[0]),r.o);
ok('le moitié-moitié enlève trois mauvaises réponses',r.o2.length===2&&r.o2.includes(r.b)&&r.jk0===1&&r.jk1===0,r.o2);ok('un seul moitié-moitié par partie',r.o3.join()===r.o2.join());
r=await ev(()=>{const X=__ecran,d=X.S.d,J=X.J,s0=[...J.values()].map(p=>p.sc),potM=d.potM;B.g('j0','Y',1);B.g('j2','O',d.b);B.pas(3.2);
  return{ph:X.S.ph,sc:[...J.values()].map(p=>p.sc),s0,potM,gag:X.S.d.gag&&X.S.d.gag.id,v:X.S.d.v,rep:B.vu.j2,rep0:B.vu.j0,bon:J.get('j2').st.bon}});
ok('bonne réponse : on passe à la réponse',r.ph==='rep'&&r.gag==='j2',r.ph);ok('bonne réponse : toute la cagnotte',r.sc[2]===r.s0[2]+r.potM&&r.v===r.potM&&r.bon===1,[r.sc,r.potM]);
ok('paris : +50 pour ceux qui y croyaient',r.sc[0]===r.s0[0]+50&&r.sc[1]===r.s0[1]+50,r.sc);ok('le téléphone du gagnant affiche son gain',r.rep.ph==='rep'&&r.rep.ok===1&&r.rep.gain===r.potM&&typeof r.rep.br==='string',r.rep);ok('le téléphone d’un parieur affiche son pari gagné',r.rep0.pg===50&&r.rep0.ok===2,r.rep0);
r=await ev(()=>{const X=__ecran;const k=X.S.k;B.pas(X.K.T_REP+.3);return[X.S.ph,X.S.k>k]});ok('la réponse reste 7 secondes puis on enchaîne',r[0]==='photo'&&r[1],r);

/* ----- pas de réponse à temps, tout le monde hors jeu, personne ne buzze ----- */
ok('deuxième photo chargée',await ev(()=>B.photo(0,1)));
r=await ev(()=>{const X=__ecran,d=X.S.d,J=X.J,s0=J.get('j0').sc;B.pas(2);B.g('j0','B',X.now());B.pas(.5);const potM=d.potM;B.pas(X.K.T_MAIN-.3);const a=d.qui&&d.qui.id;B.pas(.6);
  return{a,qui:d.qui,sc:J.get('j0').sc,s0,demi:X.demi(potM),ex:[...d.ex],faux:d.faux.length}});
ok('la main dure 9 s',r.a==='j0');ok('pas de réponse à temps : même prix qu’une erreur, et hors jeu',r.qui===null&&r.sc===r.s0-r.demi&&r.ex.join()==='j0'&&r.faux===0,r);
r=await ev(()=>{const X=__ecran,d=X.S.d;for(const id of['j1','j2','j3']){B.pas(.6);B.g(id,'B',X.now());B.pas(.5);B.g(id,'O',(d.b+1+d.el.length)%6);B.pas(3.2)}const tous=d.ex.size,ph=X.S.ph;B.pas(2);return[tous,ph,X.S.ph,X.S.d.gag,X.S.d.mot]});
ok('tout le monde s’est trompé : la photo est dévoilée sans gagnant',r[0]===4&&r[1]==='photo'&&r[2]==='rep'&&!r[3],r);
ok('troisième essai : photo chargée',await ev(()=>B.photo(1)));
r=await ev(()=>{const X=__ecran,d=X.S.d;const t=B.jusqua(()=>d.p>=1,60);const po=B.vu.j0.po,pv=B.vu.j0.pv;B.pas(X.K.T_DER-.4);const a=X.S.ph;B.g('j3','B',X.now());B.pas(.6);const qui=d.qui&&d.qui.id,potM=d.potM;B.g('j3','O',d.b);B.pas(3.2);return{t,po,pv,a,qui,potM,ph:X.S.ph}});
ok('sans buzz, la photo est entière en 36 s',Math.abs(r.t-(36-.7))<1,r.t);ok('la cagnotte s’arrête à 100',r.po===100&&r.pv===0,[r.po,r.pv]);ok('dernière chance : on peut encore buzzer pour 100 points',r.a==='photo'&&r.qui==='j3'&&r.potM===100&&r.ph==='rep',r);
ok('photo chargée',await ev(()=>B.photo(1,1)));
r=await ev(()=>{const X=__ecran,d=X.S.d;B.jusqua(()=>d.p>=1,60);B.pas(X.K.T_DER+.3);return[X.S.ph,X.S.d.gag||null]});ok('personne ne buzze : la réponse tombe 4,5 s après la fin',r[0]==='rep'&&r[1]===null,r);

/* ----- la finale : chacun pour soi ----- */
ok('finale chargée',await ev(async()=>{for(const p of __ecran.J.values()){p.sc=1000;p.jk=1}return B.photo(5)}));
r=await ev(()=>{const X=__ecran,d=X.S.d,J=X.J;B.pas(3);const T=X.now(),p0=d.p;B.g('j0','B',T);B.g('j1','B',T);B.pas(1);const gel=d.p>p0,e0=d.sp.get('j0').pot,st=[B.vu.j0.st,B.vu.j1.st,B.vu.j2.st],o=B.vu.j0.o.length,x2=B.vu.j2.x2;
  B.g('j0','B',X.now());B.g('j0','O',d.b);B.g('j1','O',(d.b+1)%6);B.pas(.3);const st2=[B.vu.j0.st,B.vu.j1.st],sc1=[...J.values()].map(p=>p.sc);B.g('j0','O',(d.b+1)%6);B.pas(4);B.g('j2','B',X.now());B.pas(.3);const e2=d.sp.get('j2').pot;
  B.pas(X.K.T_MAIN+.6);const st3=B.vu.j2.st,ph=X.S.ph;B.jusqua(()=>X.S.ph!=='photo',60);return{gel,e0,e2,st,o,x2,st2,sc1,st3,ph,fin:X.S.ph,sc:[...J.values()].map(p=>p.sc),dit:B.vu.j0.dit,sprint:J.get('j0').st.sprint}});
ok('finale : la photo ne s’arrête pas quand on buzze',r.gel);ok('finale : plusieurs joueurs répondent en même temps',r.st.join()==='m,m,e'&&r.o===6,r.st);ok('finale : le téléphone annonce les points doublés',r.x2===1);
ok('finale : une seule réponse chacun',r.st2.join()==='f,f',r.st2);ok('finale : rien n’est payé avant la fin de la photo',r.sc1.every(v=>v===1000),r.sc1);ok('finale : sans réponse à temps, c’est perdu',r.st3==='f'&&r.ph==='photo',[r.st3,r.ph]);
ok('finale : juste = cagnotte doublée, faux ou muet = cagnotte perdue, absent = rien',r.fin==='rep'&&r.sc[0]===1000+2*r.e0&&r.sc[1]===1000-r.e0&&r.sc[2]===1000-r.e2&&r.sc[3]===1000&&r.sprint===2*r.e0,[r.sc,r.e0,r.e2]);
ok('finale chargée (2)',await ev(()=>B.photo(5,1)));
r=await ev(()=>{const X=__ecran,d=X.S.d;B.pas(2);for(const id of['j0','j1','j2','j3']){B.g(id,'B',X.now());B.g(id,'O',d.b)}const t=B.jusqua(()=>X.S.ph!=='photo',20);return[t,X.S.ph]});ok('finale : quand tout le monde a répondu, on n’attend pas la fin',r[0]<2&&r[1]==='rep',r);

/* ----- la suite, le retour, les arrivées, la fin ----- */
r=await ev(()=>{const X=__ecran;B.lance(0,0);const i0=X.S.i;for(const p of X.J.values())B.g(p.id,'S',1);B.pas(.2);const g=X.S.ph;B.pas(X.K.T_FIN>0?4.2:0);const a=X.S.ph;B.pas(.7);for(const id of['j0','j1','j2'])B.g(id,'S',1);B.pas(.3);const b=X.S.ph;B.g('j3','S',1);B.pas(.3);return[g,a,b,X.S.ph,B.vu.j0.su]});
ok('l’annonce attend que tous aient touché « Suite »',r[1]==='annonce'&&r[2]==='annonce'&&r[3]==='photo',r);
r=await ev(()=>{const X=__ecran;B.lance(0,0);const t0=B.jusqua(()=>X.S.ph==='annonce',10),t1=B.jusqua(()=>X.S.ph!=='annonce',15);X.va(X.S.R.findIndex(s=>s.ph==='annonce'&&s.m===3));const t2=B.jusqua(()=>X.S.ph!=='annonce',15);return[t0,t1,t2]});
ok('sans personne pour toucher « Suite », le générique et les annonces passent tout seuls (4 à 9 s)',r[0]>3&&r[0]<5&&r[1]>4&&r[1]<9&&r[2]>4&&r[2]<9,r);
r=await ev(()=>{const X=__ecran;B.lance(0,0);X.va(X.S.R.findIndex(s=>s.ph==='annonce'&&s.m===2));const Q=X.S.R.filter(s=>s.q&&s.m===2).map(s=>s.q.f);B.pas(4);X.retour();const a=[X.S.ph,X.S.m],Q2=X.S.R.filter(s=>s.q&&s.m===2).map(s=>s.q.f);B.pas(.5);X.retour();const b=[X.S.ph,X.S.m];X.suite();B.pas(1);return[a,b,Q.some(f=>Q2.includes(f)),X.S.ph]});
ok('flèche gauche : la manche recommence, avec d’autres photos',r[0].join()==='annonce,2'&&!r[2],r);ok('flèche gauche deux fois : la manche d’avant',r[1].join()==='annonce,1',r[1]);ok('flèche droite : la suite',r[3]==='photo',r[3]);
r=await ev(()=>{const X=__ecran;let i=0;for(const p of X.J.values())p.sc=[300,-200,50,120][i++];B.msg('j9','Retardataire',5);B.pas(.2);const sc=X.J.get('j9').sc;X.J.get('j9').muet=1;B.pas(13);const abs=X.J.get('j9').abs;B.pas(140);return[sc,abs,X.J.has('j9')]});
ok('un retardataire entre en cours de partie avec le score du dernier',r[0]===-200,r[0]);ok('un téléphone muet est compté absent, puis retiré',r[1]===true&&r[2]===false,r);
r=await ev(()=>{const X=__ecran;let i=0;for(const p of X.J.values()){p.sc=[900,-200,450,120][i++];p.st.bon=[3,0,2,1][i-1];p.st.faux=[0,4,1,1][i-1]}X.va(X.S.R.length-2);B.pas(1);const v=X.G.vainq.id,m=B.vu.j0.ti;B.pas(5.8);const ph=X.S.ph,g=X.G.gage,d=X.G.dern.id,pal=X.G.palm.map(x=>x[0]),f1=B.vu.j1,f0=B.vu.j0;
  B.g('j2','N',1);B.pas(.3);const a=X.S.ph;B.pas(1.5);B.g('j2','N',1);B.pas(.2);return{v,m,ph,g,d,pal,gage1:f1.gage,gage0:f0.gage,ti0:f0.ti,a,b:X.S.ph,sc:[...X.J.values()].map(p=>p.sc),jk:[...X.J.values()].map(p=>p.jk)}});
ok('le vainqueur est celui qui a le plus de points',r.v==='j0'&&/gagné/.test(r.m),r.m);ok('fin : palmarès et gage pour le dernier, sur son téléphone seulement',r.ph==='fin'&&r.d==='j1'&&Array.isArray(r.gage1)&&r.gage0===undefined&&r.pal.includes('Œil de lynx')&&r.pal.includes('Gâchette facile'),r);
ok('« Nouvelle partie » ne part pas par mégarde dans la première seconde',r.a==='fin');ok('« Nouvelle partie » relance tout à zéro depuis un téléphone',r.b==='generique'&&r.sc.every(v=>v===0)&&r.jk.every(v=>v===1),r);
r=await ev(()=>{const X=__ecran;X.va(X.S.R.length-1);B.pas(X.K.T_FIN+.5);return X.S.ph});ok('sans personne pour relancer, retour à l’accueil',r==='attente',r);
r=await ev(()=>{const X=__ecran;B.lance(0,0);for(const p of X.J.values())p.muet=1;B.pas(13);B.pas(26);return X.S.ph});ok('tout le monde est parti : retour à l’accueil',r==='attente',r);
console.log(`${n} contrôles`);console.log(err.length?'ERREURS\n'+err.join('\n'):'aucune erreur');await b.close();process.exit(err.length?1:0);
