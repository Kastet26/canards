/* Le flipper géant : physique, meneur de jeu, textes, sons, réglages.
   Le jeu ne voit pas les joueurs. Ils sont dans le flipper : ne pas se faire toucher. Touché = on sort jusqu'à la bille suivante.
   La physique est calculée en avance (SIM.av secondes) : c'est ce qui permet aux lampes de montrer où la bille va passer.
   À chaque rebond actif, la bille choisit la direction qui repasse là où elle n'est pas allée depuis longtemps : aucun coin n'est sûr. */
'use strict';
/* ---------- réglages ---------- */
const CFG={niveau:1,vitesse:'normal',duree:1,forme:'e',gage:1,lect:1,deux:1,musique:1,bruit:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('flipper_reg')||'{}'))}catch(e){}
const REGL=[
  ['niveau','Niveau de départ',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6']]],
  ['vitesse','Vitesse',[['doux','Douce'],['normal','Normale'],['rapide','Rapide']]],
  ['duree','Durée de chaque bille',[[.7,'Courte'],[1,'Normale'],[1.4,'Longue']]],
  ['forme','Forme de l’image au sol',[['e','Comme l’écran'],['c','Carrée']]],
  ['gage','Gage à la fin',[[1,'Oui'],[0,'Non']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique du jeu',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
/* v : vitesse de la bille ; av : avance des lampes, en secondes ; tr : secondes pour quitter une rangée rouge */
const VIT={doux:{v:4.1,av:1.95,tr:2.5},normal:{v:5.2,av:1.55,tr:2},rapide:{v:6.6,av:1.25,tr:1.6}};

/* ---------- pictogrammes ---------- */
const PIC={
  bille:bonhomme([66,18],['M64 33L58 55','M63 38L48 44','M63 38L80 48','M58 55L46 68L30 64','M58 55L68 70L64 88'],'<circle cx="22" cy="80" r="13" fill="#10181f" stroke="none"/><path d="M8 58L16 62M2 74H5" stroke-width="5"/>'),
  champi:'<svg viewBox="0 0 100 100"><path d="M10 52C10 24 30 12 50 12S90 24 90 52Z" fill="#10181f"/><path d="M36 58H64L70 88H30Z" fill="#10181f"/><circle cx="34" cy="37" r="7" fill="var(--c)"/><circle cx="58" cy="28" r="8" fill="var(--c)"/><circle cx="73" cy="43" r="5" fill="var(--c)"/></svg>',
  gant:'<svg viewBox="0 0 100 100" fill="none" stroke="#10181f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 50L10 34L17 66L24 34L31 66L37 50"/><path d="M42 34H54V66H42Z" fill="#10181f"/><path d="M58 34C62 22 90 22 94 40C98 60 90 72 74 72C64 72 58 70 58 64Z" fill="#10181f"/><path d="M62 28C62 16 78 14 80 26" stroke-width="9"/></svg>',
  batte:'<svg viewBox="0 0 100 100"><path d="M18 62A14 14 0 0 0 26 88L90 60A8 8 0 0 0 84 45Z" fill="#10181f"/><circle cx="23" cy="75" r="5" fill="var(--c)"/><path d="M62 38C58 24 46 14 32 12M32 12L42 6M32 12L40 21" fill="none" stroke="#10181f" stroke-width="7" stroke-linecap="round"/></svg>',
  multi:'<svg viewBox="0 0 100 100" fill="#10181f"><circle cx="50" cy="28" r="19"/><circle cx="27" cy="68" r="19"/><circle cx="73" cy="68" r="19"/><g fill="var(--c)"><circle cx="43" cy="21" r="5"/><circle cx="20" cy="61" r="5"/><circle cx="66" cy="61" r="5"/></g></svg>',
  monstre:'<svg viewBox="0 0 100 100" fill="#10181f"><circle cx="50" cy="46" r="41"/><circle cx="35" cy="29" r="9" fill="var(--c)"/><path d="M14 94L22 88M50 98V92M86 94L78 88" stroke="#10181f" stroke-width="7" stroke-linecap="round"/></svg>',
  aimant:'<svg viewBox="0 0 100 100" fill="none" stroke="#10181f" stroke-width="20"><path d="M24 90V46A26 26 0 0 1 76 46V90"/><path d="M12 74H36M64 74H88" stroke="var(--c)" stroke-width="5"/></svg>'};

/* ---------- les six billes ---------- */
const NIV=[
 {n:'La bille d’acier',t:'Les lampes montrent où elle va passer. Sors vite de son chemin !',b:'Quitte le chemin allumé !',p:PIC.bille,c:'#ffc23d',dur:27,special:['roulette'],ch:0},
 {n:'Les champignons',t:'Un cercle rouge au sol ? Un champignon va surgir juste là !',b:'Fuis la bille et les cercles rouges !',bas:'Fuis la bille et le rouge !',p:PIC.champi,c:'#ff7a55',dur:31,special:['roulette'],ch:3,tilt:1},
 {n:'Les gants à ressort',t:'Rangée rouge ? Un gant de boxe va jaillir du mur : change de rangée !',b:'Quitte le chemin allumé !',p:PIC.gant,c:'#ff6a5a',dur:34,special:['ressorts'],ch:0,tilt:1},
 {n:'Les grandes battes',t:'Elles balaient tout le rouge : saute par-dessus, à l’aller et au retour !',b:'Quitte le chemin allumé !',p:PIC.batte,c:'#53c6ff',dur:34,special:['battes'],ch:0,geantes:1,tilt:1},
 {n:'Multibille !',t:'L’aimant va lâcher plusieurs billes d’un coup. Regarde partout !',b:'Plusieurs billes : regarde partout !',bas:'Regarde partout !',p:PIC.multi,c:'#ffd84d',dur:31,special:['multi'],ch:1,tilt:1},
 {n:'La bille monstre',t:'Énorme, et tous les pièges reviennent. Tiens jusqu’au jackpot !',b:'Tiens jusqu’au jackpot !',p:PIC.monstre,c:'#ff9a3c',dur:36,special:['ressorts','roulette'],ch:2,monstre:1,tilt:1}];

const GAGES=[['🪩','Fais la boule à facettes : tourne sur toi-même, les bras écartés, pendant que tout le monde danse autour.'],['🥊','Un round contre ton pire ennemi : ta propre ombre. Dix secondes, et tu perds.'],['🎡','Tu es la grande roue : fais monter et descendre deux passagers assis, avec le bruit du moteur.'],
 ['🍭','Vends une barbe à papa invisible à chacun. Personne ne doit refuser.'],['🎢','Montagnes russes : assieds-toi, lève les bras et crie comme dans la grande descente.'],['🤖','Machine en panne : parle et marche comme un robot qui saute, jusqu’à ce que quelqu’un te « répare ».'],
 ['🎯','Tu es le champignon du flipper : à chaque fois qu’on te touche l’épaule, saute et crie « Ding ! » Cinq fois.'],['🔮','Prédis l’avenir de ton voisin dans une boule de cristal. Plus c’est absurde, mieux c’est.'],['🦆','La pêche aux canards : fais le canard pendant que quelqu’un essaie de t’attraper.'],
 ['🎪','Monsieur ou madame Loyal : présente tout le groupe comme les plus grandes vedettes du cirque.'],['📸','Trois photos souvenir de la fête foraine : le train fantôme, la barbe à papa, et la catastrophe.'],['🍏','La pomme d’amour : fais une déclaration enflammée à un objet de la pièce.'],
 ['🧸','Le nounours géant du stand : laisse-toi porter ou câliner par le gagnant pendant dix secondes.'],['🎠','Le cheval de bois : galope sur place, avec la petite musique du manège.']];

/* ---------- bruitages ---------- */
const DING=[76,79,81,83,86,88],sonDing=(k=0)=>{const n=DING[(k+DING.length)%DING.length];son(HZ(n+12),.9,.13,'sine');son(HZ(n+12)*2.76,.35,.05,'sine');vent(.02,.3,3200,0,1.5)};
const sonTac=(f=1)=>{son(1700,.05,.1*f,'triangle',0,900);vent(.04,.4*f,2400,0,1.4);son(180,.07,.2*f,'sine',0,90)};
const sonBatte=()=>{vent(.05,.7,900,0,1);son(110,.12,.45,'triangle',0,55);vent(.03,.35,3800,.012,2)};
const sonPop=()=>{vent(.07,.7,520,0,1);son(150,.18,.5,'sine',0,60);vent(.12,.2,3000,.03,1.4)};
const sonGant=()=>{vent(.16,.7,700,0,.8,'bandpass',2600);son(90,.22,.55,'sine',0,45);for(let i=0;i<7;i++)son(420+i%2*160,.09,.07*(1-i/8),'triangle',.12+i*.055,300)};
const sonBalai=()=>{vent(.75,.55,350,0,.9,'bandpass',1500,.25);son(75,.3,.4,'sine',.02,40)};
const sonTic=(h=0)=>{son(h?1320:880,.07,.2,'square');vent(.02,.3,2600,0,2)};
const sonTilt=()=>{son(620,1.3,.3,'sawtooth',0,38);son(310,1.1,.2,'square',0,30);vent(.5,.35,1500,0,.8,'lowpass',160)};
const sonRallume=()=>{for(let i=0;i<4;i++)son(HZ(64+i*5),.16,.13,'square',i*.07);vent(.06,.5,1200,.02,1)};
const sonLance=()=>{vent(.09,.8,420,0,.8);for(let i=0;i<6;i++)son(260+i%2*90,.08,.12*(1-i/7),'triangle',i*.045);vent(.6,.2,900,.05,.8,'bandpass',2600)};
const sonColle=()=>{son(70,.5,.5,'sawtooth',0,64);son(1500,.12,.16,'triangle',0,700);vent(.08,.6,1600,0,1.4)};
const sonPerdu=()=>{[67,64,60,55].forEach((n,i)=>son(HZ(n),.3,.18,'triangle',i*.12));vent(.5,.3,300,.3,.6,'lowpass',90)};
const sonSirene=()=>{for(let i=0;i<4;i++){son(560,.26,.13,'sawtooth',i*.5,980);son(980,.24,.13,'sawtooth',i*.5+.25,560)}};
const sonJackpot=()=>{for(let i=0;i<16;i++)son(HZ(72+[0,4,7,12][i%4]+(i>>2)*2),.5,.13,'triangle',i*.075);for(let i=0;i<14;i++)son(rnd(3600,2100),.25,.05,'sine',.4+i*.09)};
/* roulement : un souffle grave continu qui suit la vitesse et la place des billes */
let ROUL=null;
function roulement(v,pan,gros){if(!ac)return;if(!ROUL){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=souffle;s.loop=true;q.type='lowpass';q.frequency.value=300;k.type='peaking';k.frequency.value=120;k.gain.value=9;g.gain.value=0;s.connect(q).connect(k).connect(g).connect(p).connect(sortie);s.start();ROUL={g,q,p}}
  const t=ac.currentTime,on=ok()?1:0;ROUL.g.gain.setTargetAtTime(on*clamp(v*(gros?.12:.055),0,.6),t,.06);ROUL.q.frequency.setTargetAtTime((gros?130:240)+v*28,t,.08);if(ROUL.p.pan)ROUL.p.pan.setTargetAtTime(clamp(pan,-.8,.8),t,.08)}

/* ---------- musique : orgue de foire et guitare surf ---------- */
const GRILLE=[0,5,0,0,5,5,0,0,7,5,0,7],BA=[0,0,3,4,7,4,3,0];
const orgue=(a,n,d,v)=>{osc(mus,a,HZ(n),d,v,'square');osc(mus,a,HZ(n)*2.003,d,v*.5,'triangle',null,1)};
function air(p,m,a,d,niv){const f=GRILLE[m%12],R=40+f,r=[0,2].includes(niv);
  if(ZIK.sus){souf(mus,a,d*.9,.10+.012*(p%8),2100,.7);if(p%4===0)osc(mus,a,HZ(R-12+(p>>2)),d*4,.22,'triangle');return}
  if(p%8===0||(niv>1&&p===10))INS.pied(a,.95);if(p%8===4)INS.caisse(a,.42);if(niv>2&&p===15)INS.caisse(a,.2);if(p%2===0)INS.char(a,p%4===2?.13:.07,p%4===2?.09:.03);
  if(p%2===0)INS.basse(a,R+BA[p>>1],d*1.8,.42);
  if(niv>0&&(p===4||p===6||p===12))for(const n of[R+12,R+16,R+19])orgue(a,n,d*1.2,.022);
  /* guitare : notes répétées très vite, avec l'écho de la salle */
  const G1=[[12,,,12,,,15,,16,,15,,12,,,],[19,,,17,,,16,,15,,12,,10,,,],[12,12,15,12,16,,12,,19,19,16,19,15,,12,],[24,,22,,19,,17,,16,,15,,12,,,]][(m>>1)%4],q=G1[p];
  if(q!=null&&(m%12)>3||q!=null&&niv>2){const n=R+q;osc(mus,a,HZ(n),d*2.6,.10,'sawtooth',null,1);osc(mus,a,HZ(n)*1.005,d*2,.07,'triangle',null,1);if(niv>1)osc(mus,a+d*.5,HZ(n),d*.8,.05,'sawtooth',null,1)}
  if(m%12===11&&p>7)INS.caisse(a,.18+.03*(p-8))}
const ZIK={on:false,p:0,q:0,niv:0,sus:0,bpm:150,
  tic(){if(!this.on||!sonOn()||!CFG.musique||!P.on||P.tilt>0)return;const d=15/this.bpm;if(this.q<ac.currentTime-.3)this.q=ac.currentTime+.05;while(this.q<ac.currentTime+.14){air(this.p%16,this.p>>4,this.q,d,this.niv);this.p++;this.q+=d}}};

/* ---------- la physique, calculée en avance ---------- */
const PASDT=1/120,SIM={T:0,tete:0,av:1.55,B:[],EV:[],E:[],murs:[],m2:[],geantes:0};
let D=null,FROID=null,FW=0,FH=0;
const quand=(t,f)=>{SIM.EV.push({t,f})};
function mursDe(geantes){const S=[],{X,zh,zg,zp,PX,RC,Lb,th0}=TB,seg=(x1,z1,x2,z2,k,e=0,ref)=>S.push({x1,z1,dx:x2-x1,dz:z2-z1,l2:(x2-x1)**2+(z2-z1)**2,k,e,ref});
  for(const s of[-1,1]){seg(s*X,zh+RC,s*X,zg,'mur');for(let i=0;i<9;i++){const a=i/9*T2,b=(i+1)/9*T2,x=X-RC,z=zh+RC;seg(s*(x+Math.cos(a)*RC),z-Math.sin(a)*RC,s*(x+Math.cos(b)*RC),z-Math.sin(b)*RC,'arc')}
    seg(s*X,zg,s*(PX+.2),zp-.02,'guide',.12,s<0?0:1)}
  seg(-(X-RC),zh,X-RC,zh,'mur');
  if(geantes){for(const s of[-1,1])seg(s*TB.GX,TB.gz,s*(TB.GX-TB.Lg),TB.gz,'batte',.5,s<0?0:1);if(!TB.croise)seg(0,TB.gz+.1,.001,TB.gz+.1,'butee',.42)}
  else for(const s of[-1,1])seg(s*PX,zp+.12,s*(PX-Lb*Math.cos(th0)),zp+.12-Lb*Math.sin(th0),'batte',.33,s<0?0:1);
  return S}
const haut=(c,t)=>{for(const p of c.plan)if(t>=p.u&&t<p.d)return true;return false};
/* un pas de physique ; choc(k,nx,nz,ref) est appelé après le rebond (rien pour un essai) */
function pasBille(b,dt,t,choc){
  if(!b.gros)b.vz+=1.15*dt;let s=Math.hypot(b.vx,b.vz)||.01;const c=s+(b.vn-s)*Math.min(1,dt*1.1);b.vx*=c/s;b.vz*=c/s;b.x+=b.vx*dt;b.z+=b.vz*dt;
  for(const m of SIM.murs){if(b.sort&&(m.k==='guide'&&m.ref===1||m.k==='batte'))continue;const px=b.x-m.x1,pz=b.z-m.z1,u=m.l2?clamp((px*m.dx+pz*m.dz)/m.l2):0,ex=px-u*m.dx,ez=pz-u*m.dz,R=b.r+m.e,q=ex*ex+ez*ez;if(q>=R*R)continue;const l=Math.sqrt(q)||1e-4;let nx=ex/l,nz=ez/l;
    b.x=m.x1+u*m.dx+nx*R;b.z=m.z1+u*m.dz+nz*R;const v=b.vx*nx+b.vz*nz;if(v<0){b.vx-=2*v*nx;b.vz-=2*v*nz;if(choc)choc(m.k,nx,nz,m.ref,-v,u);else if(m.k==='batte'){/* essai : une batte renvoie vers le haut */b.vz=-Math.abs(b.vz)-1}}}
  for(let i=0;i<CH.length;i++){const h=CH[i];if(!haut(h,t))continue;const ex=b.x-h.x,ez=b.z-h.z,R=b.r+h.r,q=ex*ex+ez*ez;if(q>=R*R)continue;const l=Math.sqrt(q)||1e-4,nx=ex/l,nz=ez/l;b.x=h.x+nx*R;b.z=h.z+nz*R;const v=b.vx*nx+b.vz*nz;if(v<0){b.vx-=2*v*nx;b.vz-=2*v*nz;if(choc)choc('champi',nx,nz,i,-v)}}
  if(!b.sort){/* filet de sécurité : la bille reste dans la table */const X=TB.X-b.r+.02;if(Math.abs(b.x)>X+.3)b.x=clamp(b.x,-X,X);if(b.z<TB.zh+b.r-.3)b.z=TB.zh+b.r;if(b.z>TB.zb+.6){b.z=TB.zp-b.r;b.vz=-Math.abs(b.vz)}}}
/* carte du « froid » : depuis combien de temps la bille n'est pas passée par chaque case */
const CASE=.9,cel=(x,z)=>clamp(((z-TB.zh)/CASE)|0,0,FH-1)*FW+clamp(((x+TB.X)/CASE)|0,0,FW-1);
function chauffe(b,t){const R=b.r+.1;for(let z=b.z-R;z<=b.z+R;z+=CASE*.8)for(let x=b.x-R;x<=b.x+R;x+=CASE*.8)if((x-b.x)**2+(z-b.z)**2<R*R&&z>TB.zh&&z<TB.zp)FROID[cel(x,z)]=t}
function vise(b,t,base,large,n,nx,nz,vit){let best=null,bs=-1;const vu=new Set;
  for(let i=0;i<n;i++){const a=base+(n>1?large*(2*i/(n-1)-1):0)+rnd(.06,-.06);if(nx!=null&&Math.cos(a)*nx+Math.sin(a)*nz<.26)continue;const e={x:b.x,z:b.z,r:b.r,vn:b.vn,gros:b.gros,vx:Math.cos(a)*vit,vz:Math.sin(a)*vit};vu.clear();let s=0,dt=1/50;
    for(let k=0;k<115;k++){pasBille(e,dt,t+k*dt,null);if(k%3===0)for(const[ox,oz]of[[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]]){const z=e.z+oz*b.r;if(z>TB.zp)continue;const c=cel(e.x+ox*b.r,z);if(!vu.has(c)){vu.add(c);s+=Math.min(16,t-FROID[c])*(1-k/190)}}}
    s*=rnd(1.12,.88);if(s>bs){bs=s;best=a}}
  return best==null?base:best}
function dirige(b,t,base,large,n,nx,nz,kick){const v=b.vn*kick,a=vise(b,t,base,large,n,nx,nz,v);b.vx=Math.cos(a)*v;b.vz=Math.sin(a)*v;return a}
function nouvelle(o){const b=Object.assign({r:TB.r,vn:D.vn,vx:0,vz:0,h:0,mode:'roule',P:[],q:new T.Quaternion,vu:0,dern:-9},o);b.y=b.y||b.r;b.g=corpsBille();b.g.visible=false;b.g.boule.scale.setScalar(b.r);b.g.boule.material.uniforms.r.value=b.r;b.ru=ruban();b.ru.visible=false;sc.add(b.g,b.ru);SIM.B.push(b);return b}
function rebond(b,t){return(k,nx,nz,ref,force,u)=>{const x=b.x-nx*b.r,z=b.z-nz*b.r,mir=Math.atan2(b.vz,b.vx);
    if(b.mode==='roule'&&!b.sort){if(k==='mur')dirige(b,t,mir,.42,7,nx,nz,1.04);else if(k==='guide')dirige(b,t,mir,.7,9,nx,nz,1.2);else if(k==='batte')dirige(b,t,-T2,1.25,15,0,-1,1.35);else if(k==='champi')dirige(b,t,mir,.55,9,nx,nz,1.45);else if(k==='butee')dirige(b,t,-T2,1.1,9,0,-1,1.2)}
    if(t-b.dern<.06&&k!=='champi'&&k!=='batte')return;b.dern=t;if(force<.5&&k!=='batte')return;
    quand(t,()=>{const v=clamp(force/6,.25,1.1);if(k==='champi'){const c=CH[ref];c.choc=1;c.feu=1;sonPop();sonDing(P.son++);points(100);eclats(x,z,nx,nz)}else if(k==='batte'){(SIM.geantes?GBAT:BAT)[ref].t=SIM.T;sonBatte();points(10)}else if(k==='guide'){const e=ELAS[ref];if(e){e.t=0;e.u=u==null?.5:clamp(u,.12,.88);e.f=v}sonTac(v*.8);son(330,.18,.16*v,'triangle',0,190);points(10)}else{sonTac(v*(b.gros?1.5:1));points(10);if(b.gros){SON.boum(.5);G.choc=Math.max(G.choc,.7)}}})}}
/* un pas de tête : fait avancer toutes les billes de l'instant SIM.tete */
function pasTete(){const t=SIM.tete+=PASDT;
  if(D&&!D.lance&&t>=D.t0-(D.N.monstre?.62:0)){D.lance=1;SIM.geantes=D.N.geantes?1:0;SIM.murs=mursDe(SIM.geantes);
    if(D.N.monstre){const b=nouvelle({r:TB.R,gros:1,x:D.chute.x,z:D.chute.z,y:12,mode:'chute',vn:D.vn*.66,t0:t});quand(D.t0,()=>{SON.boum(1.4);sonPop();G.choc=2.4;eclats(b.dx,b.dz,0,0,30)})}
    else{const b=nouvelle({x:LANCE.x,z:LANCE.z,sort:1});b.vz=-D.vn*1.75;b.vx=0;quand(t,()=>{LANCE.tir=1;sonLance();points(50)})}}
  for(const c of CH)for(const p of c.plan)if(!p.ok&&t>=p.u){if(SIM.B.some(b=>b.mode!=='mort'&&Math.hypot(b.x-c.x,b.z-c.z)<b.r+c.r+.05))p.u=t+.12;else{p.ok=1;quand(p.u,()=>{sonPop();sonDing(P.son++);c.feu=1;c.choc=.7})}}
  for(const b of SIM.B){if(b.mode==='mort')continue;const am=TB.am;
    if(D&&b.d===undefined)b.d=D;const N=b.d;
    if(b.mode==='chute'){const u=clamp((t-b.t0)/.62);b.y=lerp(12,b.r,u*u);if(u>=1){b.mode='roule';b.y=b.r;const a=vise(b,t,0,Math.PI,16,null,null,b.vn);b.vx=Math.cos(a)*b.vn;b.vz=Math.sin(a)*b.vn}}
    else if(b.mode==='roule'||b.mode==='aimant'){
      if(b.sort&&b.z<TB.zg-b.r-.25){b.sort=0}
      if(t>=N.fin&&b.mode==='roule'){if(b.gros){if(!N.jack){b.mode='aimant';b.tA=t;b.jack=1;N.jack=1}}else{b.mode='vide';b.tA=t}}
      else if(b.mode==='roule'&&!b.sort&&!b.libre&&t>=N.prochain&&t<N.fin-5){b.mode='aimant';b.tA=t;quand(t,()=>{if(P.on)son(58,1.4,.3,'sawtooth',0,116)})}
      if(b.mode==='aimant'){const dx=am.x-b.x,dz=am.z-b.z,l=Math.hypot(dx,dz)||.01,k=5+16*(t-b.tA),am2=Math.exp(-PASDT*(1.1+(t-b.tA)*1.4));b.vx=(b.vx+dx/l*k*PASDT)*am2;b.vz=(b.vz+dz/l*k*PASDT)*am2;if(l<.7||t-b.tA>3.6&&l<1.6)capture(b,t,N)}
      const vn=b.vn;if(b.mode==='aimant')b.vn=Math.max(2.4,Math.hypot(b.vx,b.vz));pasBille(b,PASDT,t,rebond(b,t));b.vn=vn;chauffe(b,t)}
    else if(b.mode==='tenu'){const k=1-Math.exp(-PASDT*9);b.x+=(am.x-b.x)*k;b.z+=(am.z-b.z)*k;if(t>=b.lache)lache(b,t,N)}
    else if(b.mode==='vide'){const dx=-b.x,zs=TB.zb+1.4,dz=zs-b.z;b.vx+=clamp(dx*7,-13,13)*PASDT;b.vz+=15*PASDT;b.vx*=Math.exp(-PASDT*1.6);b.vz*=Math.exp(-PASDT*.5);b.x+=b.vx*PASDT;b.z+=b.vz*PASDT;b.x=clamp(b.x,b.r-TB.X,TB.X-b.r);
      const ax=Math.abs(b.x),zl=ax>TB.PX-.2?lerp(TB.zp,TB.zg,clamp((ax-TB.PX)/(TB.X-TB.PX))):TB.zp+(1-ax/TB.PX)*2.6;if(b.z>zl-b.r-.1&&ax>.12){b.z=zl-b.r-.1;b.vz=Math.min(b.vz,1.5);b.vx-=Math.sign(b.x)*22*PASDT}if(b.z>TB.zb+.2)b.y-=6*PASDT;if(b.z>TB.zb+1.3||t-b.tA>4){b.mode='mort';b.fin=t}}
    b.P.push(t,b.x,b.y,b.z)}
  /* chocs entre billes */
  const A=SIM.B.filter(b=>b.mode==='roule'&&!b.sort);for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||.01,R=a.r+b.r;if(l>=R||a.frais>t||b.frais>t)continue;const nx=dx/l,nz=dz/l,e=(R-l)/2;a.x-=nx*e;a.z-=nz*e;b.x+=nx*e;b.z+=nz*e;const v=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(v<0){a.vx+=v*nx;a.vz+=v*nz;b.vx-=v*nx;b.vz-=v*nz;const x=(a.x+b.x)/2,z=(a.z+b.z)/2;quand(t,()=>{son(2600,.09,.2,'triangle',0,2100);son(3900,.05,.09,'sine');sonTac(.6);points(50);eclats(x,z,0,0,8)})}}}

/* ---------- l'aimant et les pièges ---------- */
const ROULETTE=1.9;
function capture(b,t,N){b.mode='tenu';b.tC=t;b.vx=b.vz=0;const ty=b.jack?'jackpot':N.N.special[N.n++%N.N.special.length],E={type:ty,t0:t+.35,dur:0,b};
  if(ty==='ressorts')ressorts(E,N);else if(ty==='battes')battes(E,N);else if(ty==='jackpot')E.dur=2.7;else if(ty==='multi'){E.dur=.4;N.special=1}
  b.lache=E.t0+E.dur+(ty==='jackpot'?0:ROULETTE*(ty==='roulette'||ty==='multi'?1:.8));E.fin=b.lache;b.leve=ty==='battes'?[E.t0-.1,E.t0+E.dur+.1]:null;b.roul=ty==='jackpot'?0:ROULETTE*(ty==='roulette'||ty==='multi'?1:.8);
  b.angle=ty==='jackpot'?0:vise({x:TB.am.x,z:TB.am.z,r:b.r,vn:b.vn,gros:b.gros},b.lache,0,Math.PI,22,null,null,b.vn*1.3);SIM.E.push(E);
  /* le dernier piège va toujours au bout : la bille n'est perdue qu'après */
  if(!b.jack&&b.lache>N.fin-2.2)N.fin=b.lache+2.2;
  if(ty==='ressorts'||ty==='battes')quand(E.t0+E.dur,()=>surTexte({p:PIC.aimant,c:'#ffc23d',s:'L’aimant tient la bille',b:'Où va-t-elle partir ?',bas:'Où va-t-elle partir ?'},b.lache-E.t0-E.dur+.4));
  quand(t,()=>{sonColle();AIM.feu=1;G.choc=Math.max(G.choc,.5)});if(ty==='jackpot'){quand(E.t0,()=>{surTexte({p:PIC.monstre,c:'#ffd24a',s:'L’aimant a attrapé le monstre',b:'Jackpot dans un instant…',bas:'Jackpot…'},3)});quand(E.t0+E.dur,()=>explose(b))}
  if(ty==='multi')quand(E.t0,()=>{sonSirene();surTexte({p:PIC.multi,c:'#ffd84d',s:'L’aimant en a plusieurs dans le ventre',b:'Multibille !',bas:'Multibille !'},4.2)});
  if(ty==='roulette')quand(E.t0,()=>surTexte({p:PIC.aimant,c:'#ffc23d',s:'L’aimant tient la bille',b:'Où va-t-elle partir ?',bas:'Où va-t-elle partir ?'},b.lache-E.t0+.4))}
function lache(b,t,N){const v=b.vn*1.3,un1=(b,a)=>{b.mode='roule';b.x=TB.am.x;b.z=TB.am.z;b.vx=Math.cos(a)*v;b.vz=Math.sin(a)*v;b.frais=t+.8;quand(t,()=>{sonBatte();sonDing(P.son++);AIM.feu=1})};
  if(b.jack){b.mode='mort';b.fin=t;return}un1(b,b.angle);N.prochain=t+(N.N.geantes?rnd(6,4.8):rnd(8.2,6.4));
  if(N.special&&!N.fait){N.fait=1;b.libre=1;const n={doux:1,normal:2,rapide:3}[CFG.vitesse];for(let i=1;i<=n;i++){const a=b.angle+i*TAU/(n+1),c=nouvelle({x:TB.am.x,z:TB.am.z,libre:1,mode:'tenu',d:N,lache:t+i*.42,angle:a,roul:0,tC:t,special:1});c.y=c.r;c.monte=t;c.mode='tenu'}}
  if(b.special)b.special=0}
/* les gants : quelles rangées, à quel instant. Il reste toujours une rangée libre de chaque côté */
function ressorts(E,N){const n=TB.nR,tr=VIT[CFG.vitesse].tr,dense=N.n>2||N.N.monstre,L=[],cote=()=>{const o=ent(2);return dense&&Math.random()<.6?(k=>Array.from({length:n},(_,i)=>i!==k))(ent(n)):Array.from({length:n},(_,i)=>i%2===o)};
  let g=cote(),d=cote(),t=0;for(let k=0;k<(dense?3:2);k++){L.push({ta:t,tf:t+tr,r:[g,d]});t+=tr+1;/* vague suivante : les rangées sûres deviennent dangereuses */
    const inv=A=>{const s=A.map((v,i)=>v?-1:i).filter(i=>i>=0);const B=A.map(v=>!v);if(s.length===1){const l=(s[0]+1+ent(n-1))%n;return A.map((_,i)=>i!==l)}return B};g=inv(g);d=inv(d)}
  E.V=L;E.dur=t+.1;for(const v of L){quand(E.t0+v.ta,()=>{surTexte({p:PIC.gant,c:'#ff6a5a',s:'Les gants vont partir',b:'Quitte les rangées rouges !',bas:'Quitte le rouge !'},tr+.95);sonTic()});quand(E.t0+v.tf-.8,()=>sonTic());quand(E.t0+v.tf-.4,()=>sonTic(1));quand(E.t0+v.tf,()=>{sonGant();G.choc=1.2;points(250)})}}
/* les battes géantes : T−annonce, aller, pause, retour */
const UP=.78,DW=.95;
function battes(E,N){const tr=VIT[CFG.vitesse].tr*.95,s=un([0,1]),L=[],n=N.n;let t=0;const coup=(c,p)=>{L.push({c,ta:t,tm:t+tr,td:t+tr+UP+p});t+=tr+UP+p+DW+.35};if(n<=1){coup([s],1);coup([1-s],1)}else if(n===2){coup([s],.75);coup([0,1],.85)}else{coup([0,1],.7);coup([s],.6);}
  E.C=L;E.dur=t;for(const c of L){quand(E.t0+c.ta,()=>{surTexte({p:PIC.batte,c:'#53c6ff',s:c.c.length>1?'Les deux battes à la fois':'La batte de '+(c.c[0]?'droite':'gauche'),b:'Prêts à sauter…',bas:'Prêts à sauter…'},tr);sonTic()});quand(E.t0+c.tm-.9,()=>sonTic());quand(E.t0+c.tm-.45,()=>sonTic());
    quand(E.t0+c.tm,()=>{surTexte({p:'saute',c:'#53c6ff',s:'Elle balaie tout le rouge',b:'Saute !',bas:'Saute !'},UP+.22);sonTic(1);sonBalai()});quand(E.t0+c.tm+UP+.2,()=>surTexte({p:PIC.batte,c:'#53c6ff',s:'Attention',b:'Elle revient…',bas:'Elle revient…'},c.td-c.tm-UP-.2));quand(E.t0+c.td,()=>{surTexte({p:'saute',c:'#53c6ff',s:'Elle balaie tout le rouge',b:'Saute !',bas:'Saute !'},DW+.45);sonTic(1);sonBalai();points(250)})}}

/* ---------- partie ---------- */
const P={on:false,pret:false,ph:'demo',t:0,dur:0,k:0,txt:null,sur:null,tilt:0,score:0,vu:0,son:0};
function va(ph,dur){P.ph=ph;P.t=0;P.dur=dur}
function points(n){if(P.on)P.score+=n*(D?D.k+1:1)}
const ote=b=>{sc.remove(b.g,b.ru);b.ru.geometry.dispose()};
function purge(){for(const b of SIM.B)ote(b);SIM.B=[];SIM.EV=[];SIM.E=[];for(const c of CH)c.plan=[];SIM.tete=SIM.T;P.tilt=0;P.sur=null}
/* prépare la bille k : t0 = instant du lancement */
function prepare(k,dans){const N=NIV[k],v=VIT[CFG.vitesse],t0=SIM.T+dans,ca=TB.as>1.25?1:.86,dur=N.dur*(P.on?CFG.duree:1.3);SIM.av=v.av;
  D={k,N,t0,fin:t0+dur,n:0,lance:0,vn:v.v*ca*(1+.04*k),prochain:t0+(N.special[0]==='multi'?3.2:6.2),chute:{x:un([-1,1])*TB.X*.46,z:TB.am.z}};
  if(N.ch){const n=Math.min(N.ch,CH.length>4?3:2),per=8.6;let av=[];for(let a=N.monstre?t0+3:t0-1.3;a<D.fin-5;a+=per){const L=melange(CH.map((_,i)=>i).filter(i=>!av.includes(i))).slice(0,n);av=L;for(const i of L)CH[i].plan.push({a,u:a+2.2+rnd(.5),d:Math.min(a+per+1.2,D.fin-.2)})}}
  D.tilts=N.tilt&&P.on?[t0+rnd(dur-7,8)]:[]}
const pointDe=k=>k?'Encore sur la table ? 1 point !':'Touché ? Sors jusqu’à la bille suivante';
function annonce(k,dur=5.5*CFG.lect){P.k=k;const N=NIV[k];prepare(k,dur);dit({long:1,p:N.p,c:N.c,s:'Bille '+(k+1)+' sur 6 · '+pointDe(k),b:N.n,t:N.t,bas:N.n});ZIK.on=true;ZIK.sus=0;ZIK.niv=0;va('annonce',dur);if(P.on)SON.gong()}
function bande(k){const N=NIV[k];dit({bande:1,p:N.p,c:N.c,s:'Touché ? Sors jusqu’à la bille suivante',b:N.b,bas:N.bas||N.b});ZIK.niv=Math.min(3,1+(k>>1));ZIK.bpm=150+k*4;va('jeu',1e9)}
function saute(k){purge();if(k>=NIV.length)return bravo();annonce(Math.max(0,k))}
function lancePartie(){purge();P.score=0;P.affS=0;P.son=0;ZIK.p=0;P.sacG=P.sacG&&P.sacG.length?P.sacG:melange(GAGES);annonce(clamp(CFG.niveau-1,0,5))}
function explose(b){sonJackpot();SON.boum(1.3);G.choc=2.6;points(5000);const{x,z}=TB.am;for(let i=0;i<3;i++)gerbe({geo:G_JETON,mat:mJeton(),n:70,x,y:1,v:[1+i*2,5+i*3],vy:[6,12],t:[.16,.26],g:11,vie:3.4,rebond:.3,cols:['#ffd24a','#ffb52e','#fff0b0','#e98a2a'],init(p){p.z+=z}});P.fete=1}
function bravo(){purge();SON.bravo();P.fete=1;ZIK.sus=0;ZIK.niv=3;dit({long:1,p:'bravo',c:'#ffd24a',s:'Jackpot ! La partie est finie',b:'Qui a le plus de points ?',t:'C’est le roi ou la reine du flipper. Tout le monde s’incline !',bas:'Bravo à tous !'});D=null;va('bravo',(CFG.gage?7:11)*CFG.lect)}
function gage(){const g=P.sacG.length?P.sacG.pop():(P.sacG=melange(GAGES)).pop();dit({long:1,gage:1,p:g[0],c:'#ffb12e',s:'Le moins de points fait le gage',b:g[1],t:'',bas:'Le gage !'});SON.gong();va('gage',Math.max(12,lecture(g[1])+2))}
/* touches communes à tout Geogame : → la suite, ← le niveau d'avant */
function suite(){if(!P.pret)return;if(!P.on)return lance();if(P.ph==='annonce'){const r=D.t0-SIM.T,v=SIM.av+.15;if(r>v+.3){for(const c of CH)c.plan=c.plan.filter(p=>p.a<SIM.T);prepare(P.k,v)}}else if(P.ph==='jeu')saute(P.k+1);else if(P.ph==='bravo'&&CFG.gage)gage();else{P.fete=0;lancePartie()}}
function retour(){if(P.on)saute(P.ph==='annonce'||P.ph==='jeu'?P.k-1:5)}

function deroule(dt){P.t+=dt;
  if(P.tilt>0){P.tilt-=dt;if(P.tilt<=0){P.tilt=0;P.sur=null;sonRallume();surTexte({p:'bouge',c:'#66e28c',s:'La machine se rallume',b:'C’est reparti !',bas:'C’est reparti !'},1.4)}return}
  if(P.ph==='annonce'){if(SIM.T>=D.t0)bande(P.k)}
  else if(P.ph==='jeu'){const tenu=SIM.B.some(b=>b.mode==='tenu'||b.mode==='aimant'||b.gros&&b.jack);ZIK.sus=SIM.B.some(b=>b.roul&&SIM.T>b.lache-b.roul&&SIM.T<b.lache)?1:0;
    if(D.tilts.length&&SIM.T>=D.tilts[0]){if(tenu||SIM.E.some(e=>SIM.T>e.t0-1&&SIM.T<e.fin+.5))D.tilts[0]=SIM.T+.8;else{D.tilts.shift();if(SIM.T<D.fin-3){P.tilt=3.6;sonTilt();G.choc=1.6;surTexte({p:'statue',c:'#ff4a3a',s:'La machine se bloque',b:'TILT ! Plus un geste !',bas:'TILT ! Plus un geste !',k:1},4)}}}
    if(D.N.monstre){if(D.jack&&!SIM.B.length&&SIM.T>D.fin+1){if(!P.fj)P.fj=G.clock;if(G.clock-P.fj>1.1){P.fj=0;bravo()}}}
    else if(SIM.T>=D.fin){sonPerdu();annonce(P.k+1)}}
  else if(P.t>=P.dur){if(P.ph==='bravo'&&CFG.gage)gage();else{P.fete=0;lancePartie()}}
  if((P.ph==='bravo'||P.ph==='gage')&&(P.pluie=(P.pluie||0)-dt)<=0&&P.t<P.dur-2.5){P.pluie=P.ph==='bravo'?.45:1.5;const x=rnd(TB.X*.9,-TB.X*.9),z=rnd(TB.zp,TB.zh+1);gerbe({geo:G_JETON,mat:mJeton(),n:16,x,y:.3,ray:.3,v:[.6,3],vy:[5,9],t:[.15,.24],g:12,vie:2.6,rebond:.3,cols:['#ffd24a','#ffb52e','#fff0b0','#d63a1e'],init(p){p.z+=z}});if(P.ph==='bravo')sonDing(ent(6))}}

/* ---------- éclats et jetons ---------- */
const G_JETON=new T.CylinderGeometry(1,1,.22,20),G_ECL=new T.OctahedronGeometry(1,0);let _mj,_me;
const mJeton=()=>_mj||(_mj=std({color:0xffffff,metalness:.75,roughness:.3,envMapIntensity:1.4}));
function eclats(x,z,nx,nz,n=10){_me=_me||new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});if(G.gerbes.length>14)return;gerbe({geo:G_ECL,mat:_me,n,x,y:.6,ray:.15,v:[1.5,5],vy:[1.5,4.5],t:[.035,.085],g:9,vie:.7,ombre:false,cols:['#fff3c4','#ffc24a','#ffffff'],init(p){p.z+=z;p.vx+=nx*2;p.vz+=nz*2}})}

/* ---------- image ---------- */
const LUM={f:1};
function lumieresTable(){const e=salleArcade();eclaire({ciel:0xdfe6ff,sol:0x5a3a28,hemi:.62,soleil:0xffe9cc,force:2.0,pos:[-8,13,-7],env:e,flou:4});sc.traverse(o=>{if(o.isHemisphereLight)LUM.h=o;if(o.isDirectionalLight)LUM.s=o});LUM.h0=LUM.h.intensity;LUM.s0=LUM.s.intensity}
/* position de la bille à l'instant t : [x,y,z] ou null */
const _o=[0,0,0];
function place(b,t){const A=b.P,n=A.length/4;if(!n)return null;const i=(t-A[0])/PASDT;if(i<-1||i>n+.5)return null;const k=clamp(Math.floor(i),0,n-1),j=Math.min(n-1,k+1),f=clamp(i-k);for(let q=0;q<3;q++)_o[q]=lerp(A[k*4+1+q],A[j*4+1+q],f);return _o}
const ZV=new Map;
function zoneV(cle,op,...a){let m=ZV.get(cle);if(!m){m=zone(...a);ZV.set(cle,m)}m.vu=1;m.material.uniforms.o.value=clamp(op)}
const bat=(r)=>r<.7?.94:.62+.3*Math.sin(G.clock*(r<1.2?16:9));/* r : secondes avant le piège */
const _ax=new T.Vector3,_dq=new T.Quaternion,_col=[0,0,0];
function dessine(dt){const t=SIM.T,am=TB.am;
  /* billes */
  let vit=0,pan=0,gros=0;for(const b of SIM.B){const p=place(b,t);const fini=b.mode==='mort'&&t>=b.fin;if(!p||fini){b.g.visible=false;if(fini)b.ote=1;continue}const[x,y,z]=p;if(!b.g.visible){b.g.visible=true;b.dx=x;b.dz=z}const dx=x-b.dx,dz=z-b.dz,l=Math.hypot(dx,dz);b.dx=x;b.dz=z;
    if(l>1e-5){_ax.set(dz/l,0,-dx/l);b.q.premultiply(_dq.setFromAxisAngle(_ax,l/b.r))}let h=0,tr=0,ec=1;const tenu=b.lache&&t<b.lache&&t>=b.tC;
    if(tenu){const v=t-b.tC,r=b.lache-t;tr=.05*Math.exp(-v*2)+.028*clamp(1.4-r);h=b.jack?lisse((t-b.tC-.3)/2)*1.3:b.leve?2.15*(lisse((t-b.leve[0])/.5)-lisse((t-b.leve[1])/.32)):0;b.q.premultiply(_dq.setFromAxisAngle(_ax.set(0,1,0),dt*(b.jack?14*lisse((t-b.tC)/2):b.roul?6*clamp(v):0)));if(b.monte)ec=clamp((t-b.monte)*4)}
    b.g.position.set(x+Math.sin(G.clock*61)*tr,0,z+Math.cos(G.clock*53)*tr);const m=b.g.boule,o=b.g.ombre;m.position.y=y+h;m.scale.setScalar(b.r*ec);m.quaternion.copy(b.q);const u=m.material.uniforms;u.rot.value.setFromMatrix4(m.matrix);u.feu.value=b.jack&&tenu?lisse((t-b.tC)/2.6)*.9:0;const al=Math.max(0,y-b.r+h);o.scale.setScalar(b.r*(2.5+al*.35)*ec);o.material.opacity=clamp(1-al*.07,.25,1);if(dt>0){const v=l/dt;if(v<40){vit+=v;pan+=x/TB.X*v}}gros|=b.gros}
  for(const b of SIM.B)if(b.ote)ote(b);SIM.B=SIM.B.filter(b=>!b.ote);roulement(P.on&&P.tilt<=0?Math.min(vit,14):0,vit?pan/vit:0,gros);
  /* passé inutile : on garde une demi-seconde */
  for(const b of SIM.B){const n=Math.floor((t-.5-b.P[0])/PASDT);if(n>120)b.P.splice(0,n*4)}
  /* champignons */
  CH.forEach((c,i)=>{const h=haut(c,t);let av=null;for(const p of c.plan)if(t>=p.a&&t<p.u)av=p;c.y=c.y==null?-1.31:c.y;const cible=h?0:av?-1.31+.16*lisse((t-av.a)/1.2)+(av.u-t<.6?.03*Math.sin(G.clock*50):0):-1.31;c.v=(c.v||0)+((cible-c.y)*(h?420:120)-(c.v||0)*(h?17:20))*dt;c.y=clamp(c.y+c.v*dt,-1.32,.3);c.choc*=Math.exp(-dt*9);c.feu*=Math.exp(-dt*3.2);const q=c.choc*Math.sin(G.clock*55)*.05;c.g.position.y=c.y;c.g.scale.set(1+c.choc*.07+q,1-c.choc*.1,1+c.choc*.07-q);c.m.emissiveIntensity=((h?.32:.05)+c.feu*1.1)*LUM.f;c.h.material.opacity=((h?.2:0)+c.feu*.55)*LUM.f;if(av)zoneV('c'+i,bat(av.u-t),1,c.x,c.z,[c.r+.42]);else if(h&&t<c.plan.find(p=>t>=p.u&&t<p.d).u+.5)zoneV('c'+i,.9,1,c.x,c.z,[c.r+.42])});
  /* pièges de l'aimant */
  for(const g of GANTS)g.v=-.4;let aG=[0,0];
  if(D&&D.N.monstre&&!D.imp&&t>D.t0-2.4&&t<D.t0)zoneV('m',bat(D.t0-t),1,D.chute.x,D.chute.z,[TB.R+.35]);
  for(const E of SIM.E){const u=t-E.t0;if(u<0||t>E.fin)continue;
    if(E.V)E.V.forEach((v,k)=>{for(const g of GANTS){if(!v.r[g.s<0?0:1][g.i])continue;const cent=Math.abs(g.z-am.z)<TB.hR/2+E.b.r*.7,max=TB.X-(cent?E.b.r+.62:.12),a=u-v.ta,f=u-v.tf;if(a<0||f>1)continue;if(f<0)zoneV('g'+k+g.s+g.i,bat(-f),0,g.s*(TB.X+(TB.X-max))/2,g.z,[max/2,TB.hR/2-.05]);
        g.v=f<0?-.4+.5*lisse(a/.5)+(f>-.5?-.12*lisse((f+.5)*2)+.03*Math.sin(G.clock*60):0):f<.13?lerp(0,max,1-(1-f/.13)**2):f<.62?max-.16*Math.sin((f-.13)*34)*Math.exp(-(f-.13)*7):lerp(max,-.4,lisse((f-.62)/.36));if(f>=0&&f<.6)zoneV('g'+k+g.s+g.i,.9-f,0,g.s*(TB.X+(TB.X-max))/2,g.z,[max/2,TB.hR/2-.05])}});
    if(E.C)for(const c of E.C)for(const s of c.c){if(u<c.ta||u>c.td+DW+.2)continue;const h=1.5,m=u-c.tm,r=u-c.td;aG[s]=m<0?-.06*lisse((m+.5)*2)+(m>-.5?.012*Math.sin(G.clock*70):0):m<UP?h*Math.sin(lisse(m/UP)*T2):r<0?h+(r>-.45?.012*Math.sin(G.clock*70):0):h*(1-lisse(r/DW));
        if(r<DW){const x=(s?1:-1)*TB.GX;zoneV('b'+s,m<0?bat(-m):r<0?bat(-r):.7,2,x,TB.gz,[TB.Lg+.42,s?Math.PI-1.5:-.05,s?Math.PI+.05:1.5])}}}
  for(const g of GANTS)g.pose(g.v);for(const[k,m]of ZV){if(!m.vu){m.visible=false;ZV.delete(k)}m.vu=0}
  /* battes */
  const ge=!!(D&&(D.N.geantes?t>D.t0-2.6:D.k&&NIV[D.k-1].geantes&&t<D.t0-3.4&&SIM.B.length>0));P.ge=P.ge||0;P.ge+=((ge?1:0)-P.ge)*Math.min(1,dt*7);const v0=t>=(D?D.fin:1e9)||(D&&t<D.t0-1.2);
  BAT.forEach((b,i)=>{const u=t-b.t,k=u<0?0:u<.07?u/.07:clamp(1-(u-.1)/.16);b.a=(b.a==null?TB.th0:b.a);const c=lerp(v0&&SIM.B.length?-.85:TB.th0,.52,k);b.a=k>0?c:b.a+(c-b.a)*Math.min(1,dt*14);b.g.rotation.y=i?Math.PI-b.a:b.a;b.g.visible=P.ge<.6});
  GBAT.forEach((b,i)=>{const u=t-b.t,k=u<0||u>.3?0:Math.sin(u/.3*Math.PI)*.1;const a=aG[i]+k-(1-P.ge)*.5;b.g.visible=P.ge>.05;b.g.scale.setScalar(Math.max(.01,lisse(P.ge)));b.g.position.y=TB.croise&&i?1.26:.4;b.g.rotation.y=i?Math.PI-a:a});TB.butee.visible=P.ge>.5&&!TB.croise;
  /* élastiques, lanceur, porte, aimant */
  for(const e of ELAS){if(e.t>1.2)continue;e.t+=dt;e.a=e.t<.05?-.0+e.f*.3*(e.t/.05):-(e.f||1)*.3*-Math.cos((e.t-.05)*60)*Math.exp(-(e.t-.05)*7);if(e.t>1.1)e.a=0;e.trace()}
  if(D){const r=D.t0-t,d=D.dureeL=D.dureeL||Math.max(.5,r);LANCE.tir*=Math.exp(-dt*9);const tir=r>0&&!D.N.monstre?lisse(1-r/Math.min(d,2.6))*.5+(r<.6?.012*Math.sin(G.clock*70):0):0,z=tir-LANCE.tir*.3;LANCE.g.position.z=LANCE.z0+z;LANCE.r.long(Math.max(.18,.75-z))}
  const so=SIM.B.some(b=>{const p=place(b,t);return p&&b.sort&&p[2]<TB.zg+1.2});PORTE.rotation.x+=((so?-2.4:-.5)-PORTE.rotation.x)*Math.min(1,dt*18);
  AIM.feu*=Math.exp(-dt*2.4);const ti=SIM.B.some(b=>b.lache&&t<b.lache&&t>=b.tC);AIM.h.material.opacity=((ti?.35+.12*Math.sin(G.clock*11):0)+AIM.feu*.5)*LUM.f;
  majLampes(dt);
  const f=P.tilt>0?(P.tilt>3.35?(Math.sin(G.clock*80)>0?.9:.15):.13):1;LUM.f+=(f-LUM.f)*Math.min(1,dt*(P.tilt>0?30:9));LUM.h.intensity=LUM.h0*lerp(.14,1,LUM.f);LUM.s.intensity=LUM.s0*lerp(.13,1,LUM.f);M.uLum.value=lerp(.16,1,LUM.f);LUM.p=LUM.p||.8;LUM.p+=((P.on&&P.ph==='jeu'?.52:.8)-LUM.p)*Math.min(1,dt*2.5);M.plateau.color.setScalar(LUM.p);M.uT.value=G.clock}
/* jusqu'où montrer le chemin de la bille : rien au-delà d'un départ de l'aimant avant le dernier moment (suspense), ni après la fin de la bille */
const cache=(b,t,q)=>b.lache&&q>b.lache&&t<b.lache-(b.monte?.9:.5)&&t>=b.tC-SIM.av||b.d&&q>b.d.fin&&!b.gros;
function majRubans(){const t=SIM.T;for(const b of SIM.B){const m=b.ru;m.visible=false;if(P.tilt>0)continue;const A=m.geometry.attributes.position.array,K=m.geometry.attributes.k.array;let n=0,x0,z0,ax=0,az=0;for(let i=0;i<RN;i++){const q=t+i/(RN-1)*SIM.av,p=!cache(b,t,q)&&place(b,q);if(!p||p[1]>b.r+.5)break;const x=p[0],z=p[2];if(i){const dx=x-x0,dz=z-z0,l=Math.hypot(dx,dz);if(l<.003){x0=x;z0=z;continue}const ux=dx/l,uz=dz/l,w=b.r*.98,j=n*12,k=n*8,u=1-(i-1)/(RN-1),v=1-i/(RN-1),suit=n&&ux*ax+uz*az>.8;
        if(suit){A[j]=A[j-6];A[j+2]=A[j-4];A[j+3]=A[j-3];A[j+5]=A[j-1]}else{A[j]=x0-uz*w;A[j+2]=z0+ux*w;A[j+3]=x0+uz*w;A[j+5]=z0-ux*w}
        A[j+6]=x-uz*w;A[j+8]=z+ux*w;A[j+9]=x+uz*w;A[j+11]=z-ux*w;for(let e=0;e<4;e++){K[k+e*2]=e%2?1:-1;K[k+e*2+1]=e<2?u:v}ax=ux;az=uz;n++}x0=x;z0=z}
    if(n<3)continue;m.visible=true;m.geometry.setDrawRange(0,n*6);m.geometry.attributes.position.needsUpdate=m.geometry.attributes.k.needsUpdate=true}}
function majLampes(dt){majRubans();const L=LP.L,t=SIM.T,am=TB.am,cl=G.clock,fete=P.on&&(P.ph==='bravo'||P.ph==='gage'||(P.fete&&P.ph==='jeu')),att=!P.on||P.ph==='annonce',n=LP.sol;for(let i=0;i<n;i++)L[i].c=0;
  if(P.tilt<=0){const pas=.045,N=Math.floor(SIM.av/pas);for(const b of SIM.B){const R=(b.r+.13)**2;for(let s=0;s<=N;s++){const q=t+s*pas;if(cache(b,t,q))break;const p=place(b,q);if(!p)continue;if(p[1]>b.r+.4)continue;const u=1-s/N*.92,x=p[0],z=p[2];for(let i=0;i<n;i++){const l=L[i];if(l.c<u){const dx=l.x-x,dz=l.z-z;if(dx*dx+dz*dz<R)l.c=u}}}}}
  let rt=null;for(const b of SIM.B)if(b.roul&&t>b.lache-b.roul&&t<b.lache){const u=1-(b.lache-t)/b.roul;rt={a:b.angle+(1-lisse(Math.min(1,u*1.28))**.8)*TAU*3.2,u}}
  const tic=rt?Math.floor(rt.a/.5):0;if(rt&&tic!==P.tic&&P.on){P.tic=tic;son(1250,.03,.13,'square')}
  const A=LP.C.array,I=LP.I.array,te=LP.tei;for(let i=0;i<LP.n;i++){const l=L[i];let c=te[l.t],v=0,h=0;
    if(l.rampe!=null){v=(l.rampe+Math.floor(cl*(fete?9:5)))%3===0?1:.22;c=te[1];h=.3}
    else if(l.c>0){h=l.c;v=.42+.58*l.c;_col[0]=1;_col[1]=lerp(.45,.86,l.c);_col[2]=lerp(.05,.42,l.c);c=_col}
    else if(rt){let a=l.a-rt.a;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(a<.3){v=.9;h=.6;c=te[1]}else if(a<.62)v=.3}
    else if(fete){v=Math.sin(l.d*1.5-cl*7+Math.floor(l.a*3/Math.PI)*2)>.1?1:.08;h=.4}
    else if(att)v=.5*Math.max(0,Math.sin(l.d*1.15-cl*3.2))**3;
    if(P.tilt>0&&l.rampe==null)v=0;v*=LUM.f<.5&&P.tilt>0?.1:1;l.k+=(v-l.k)*Math.min(1,dt*(v>l.k?26:9));A[i*3]=c[0];A[i*3+1]=c[1];A[i*3+2]=c[2];if(l.k<.02&&!v){const e=te[l.t];A[i*3]=e[0];A[i*3+1]=e[1];A[i*3+2]=e[2]}I[i*2]=l.k;I[i*2+1]=h}
  LP.C.needsUpdate=LP.I.needsUpdate=true}

/* ---------- textes ---------- */
const fine=t=>String(t||'').replace(/ ([!?:;»…])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.sur=null}
function surTexte(o,dur){if(!P.on||!P.txt)return;const q={bande:1,...o};for(const k of['b','s','bas'])q[k]=fine(q[k]);P.sur={o:q,fin:G.clock+dur,ph:P.ph}}
function texte(){const h=$('haut'),b=$('bas');let o=P.on&&P.txt;if(o&&P.sur){if(P.ph===P.sur.ph&&G.clock<P.sur.fin)o=P.sur.o;else P.sur=null}
  if(!o){h.classList.remove('vu');b.classList.remove('vu');P.vuT=null}
  else{if(o!==P.vuT){P.vuT=o;h.className='panneau'+(o.long?' long':'')+(o.bande?' bande':'')+(o.gage||o.b.length>34?' gage':'')+(o.b.length>62?' fourni':'');for(const e of[h,b]){e.style.setProperty('--c',o.c);e.querySelector('.picto').innerHTML=PICTO[o.p]||o.p}
      h.querySelector('small').textContent=o.s||'';h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t||'';b.querySelector('b').textContent=o.bas}
    h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux)}
  /* compteur à rouleaux */
  P.affS=(P.affS||0)+(P.score-(P.affS||0))*.09;if(P.score-P.affS<1)P.affS=P.score;if(P.on){const e=P.on&&P.ph!=='bravo'&&P.ph!=='gage'?'Bille '+(P.k+1)+'/6':'Total';if($('noB').textContent!==e)$('noB').textContent=e;ROUX.forEach((r,i)=>{const d=10**(ROUX.length-1-i),v=P.affS/d,f=P.affS%d/d;r.style.transform='translateY('+-((Math.floor(v)%10+(f>.88?(f-.88)/.12:0))*1.2).toFixed(3)+'em)'})}}
let ROUX=[];

/* ---------- boucle ---------- */
function pas(dt){G.clock+=dt;const arret=P.tilt>0;if(P.on)deroule(dt);else if(D&&SIM.T>D.fin+1.5)prepare(D.k===1?0:1,1.2);
  if(!arret){SIM.T+=dt;let g=0;while(SIM.tete<SIM.T+SIM.av&&g++<600)pasTete();if(SIM.EV.length){const t=SIM.T,L=SIM.EV.filter(e=>e.t<=t);SIM.EV=SIM.EV.filter(e=>e.t>t);for(const e of L)e.f()}SIM.E=SIM.E.filter(e=>SIM.T<e.fin+.5)}
  dessine(dt);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);G.choc*=Math.exp(-dt*6);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.09;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.09}ZIK.tic()}
let vuMs=0,l0=0,nb0=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vuMs,0,.25);vuMs=t;if(!P.pret||window.__banc)return;l0+=dr;if(++nb0>=90){if(l0/nb0>.024&&ppx>.55){ppx*=.85;cadreF()}l0=nb0=0}
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();R.render(sc,CAM)}

/* ---------- fiche ---------- */
function demo(){P.on=false;P.ph='demo';P.txt=null;P.fete=0;G.ph='demo';purge();prepare(1,.6)}
function monteTable(){mesure();construit();FW=Math.ceil(TB.X*2/CASE);FH=Math.ceil((TB.zp-TB.zh)/CASE);FROID=new Float32Array(FW*FH).fill(-20);SIM.murs=mursDe(0);SIM.geantes=0}
function majFiche(){$('fRegl').innerHTML=REGL.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');REG.lect=CFG.lect;REG.bruit=CFG.bruit}
function refait(){const k=P.k,ph=P.ph;purge();ZV.clear();monteTable();FROID.fill(SIM.T-20);if(P.on){if(ph==='annonce'||ph==='jeu')annonce(k)}else demo()}
function lance(){if(!P.pret||P.on)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}G.ph='jeu';document.body.className='jeu';P.on=true;lancePartie();calme()}
function arret(){if(!P.on)return;document.body.className='fiche';ZIK.on=false;demo();texte();majFiche();if(window.GEOGAME&&GEOGAME.maj)GEOGAME.maj()}
async function demarreFlip(){majFiche();$('rx').innerHTML='<i><u>'+[...'01234567890'].map(c=>'<s>'+c+'</s>').join('')+'</u></i>'.repeat(1);$('rx').innerHTML=Array(6).fill('<i><u>'+[...'01234567890'].map(c=>'<s>'+c+'</s>').join('')+'</u></i>').join('');ROUX=[...document.querySelectorAll('#rx u')];
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];localStorage.setItem('flipper_reg',JSON.stringify(CFG));majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+b.dataset.i+'"]').focus();if(P.pret&&k==='forme')refait();else if(P.pret&&k==='vitesse')demo()};
  $('go').onclick=lance;$('reglages').onclick=arret;addEventListener('mousemove',calme);let tr=0;addEventListener('resize',()=>{if(!P.pret)return;clearTimeout(tr);cadreF();tr=setTimeout(refait,180)});
  addEventListener('keydown',e=>{if(e.key==='Escape')arret();else if(!window.GEOGAME&&P.on&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();e.key==='ArrowRight'?suite():retour()}});
  if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>P.on,suite,retour,nomRetour:()=>'Bille précédente',nom:()=>P.ph==='annonce'?'Lancer la bille':P.ph==='jeu'?'Bille suivante':P.ph==='bravo'&&CFG.gage?'Le gage':'Rejouer'});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  const go=$('go');go.disabled=true;go.textContent='Préparation du flipper…';
  try{if(!rendu())throw new Error('WebGL');G.gerbes=[];J=FLIP;sc=FLIP.scene=new T.Scene();sc.background=new T.Color(0x120a08);sc.add(RACINE);try{await document.fonts.load('400 96px "Lilita One"')}catch(e){}
    await new Promise(r=>setTimeout(r,30));matieresTable();images3D();lumieresTable();monteTable();demo();for(let i=0;i<4;i++)pas(1/60);R.render(sc,CAM);P.pret=true;go.disabled=false;go.textContent='Lancer la partie'}catch(e){console.error(e);$('panne').hidden=false;go.textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
demarreFlip();
