/* Le sol qui lit dans les pensées : déroulement, textes, sons, réglages.
   Le jeu ne voit personne et personne n'est à l'ordinateur : tout avance à l'horloge.
   Une manche : les dalles montent → chacun choisit la sienne → premier compte (pierres ou lettres) → le Sol retire des
   dalles vides, on refait des pas, il en retire d'autres… → dernier pas → tout le monde est sur la même dalle.
   Le tour lui-même est dans tour.js (tiré au hasard et vérifié sur tous les chemins avant d'être joué). */
'use strict';
/* ---------- réglages ---------- */
const CFG={manches:3,dalles:'auto',allure:1.5,lect:1,deux:1,musique:1,bruit:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('pensees_reg')||'{}'))}catch(e){}
const REGL=[
  ['manches','Durée de la partie',[[2,'2 manches (8 min)'],[3,'3 manches (12 min)'],[4,'4 manches (18 min)']]],
  ['dalles','Dalles',[['auto','De plus en plus nombreuses'],['grandes','Toujours grandes']]],
  ['allure','Rythme des pas',[[2,'Tranquille'],[1.5,'Normal'],[1.15,'Vif']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique d’ambiance',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
const OR='#ffcf50',ACT='#4fe6d2',ROUGE='#ff7a52',MAUVE='#c9a6ff';

/* ---------- les manches ---------- */
const MANCHES=[
  {cle:'echauffement',titre:'L’échauffement',pierre:'lapis',mode:'pierres',g:0,tours:3,doubles:[],txt:n=>'Vous choisissez une dalle, vous marchez… et je devine où vous êtes, sans vous voir.'},
  {cle:'secret',titre:'Le nombre secret',pierre:'malachite',mode:'mots',g:1,tours:3,doubles:['secret'],txt:n=>'Cette fois, vous choisirez un nombre que personne ne connaît. Même pas moi. Enfin… presque.'},
  {cle:'prediction',titre:'La prédiction',pierre:'grenat',mode:'mots',g:2,tours:4,doubles:['prenom'],pred:1,txt:n=>n+' dalles, et vos prénoms pour brouiller les pistes. Pourtant je sais déjà où vous finirez.'},
  {cle:'impossible',titre:'L’impossible',pierre:'amethyste',mode:'mots',g:2,tours:4,doubles:['mois','pointure'],pred:1,txt:n=>'Deux nombres que je ne peux pas connaître. Éloignez-vous les uns des autres : ça ne changera rien.'}];
const SECRETS={
  secret:{max:6,a:['Pensez à un nombre de 1 à 6','Chacun le sien, sans le dire à personne. Même moi, je ne peux pas le connaître.','Un nombre secret, de 1 à 6'],b:['Faites ce nombre de pas','Arrêtez-vous à votre nombre secret. Chacun son chemin.'],c:'Refaites exactement le même nombre de pas, par où vous voulez.'},
  prenom:{max:10,a:['Comptez les lettres de votre prénom','Je ne connais pas vos prénoms. Les prénoms à rallonge s’arrêtent à 10 lettres.','Les lettres de votre prénom'],b:['Un pas par lettre de votre prénom','Épelez-le dans votre tête en marchant, et arrêtez-vous à la dernière lettre.'],c:'Épelez votre prénom une deuxième fois : le même nombre de pas.'},
  mois:{max:12,a:['Pensez à votre mois de naissance','Janvier vaut 1, février 2… jusqu’à décembre, 12. Je ne connais pas vos anniversaires.','Votre mois de naissance'],b:['Un pas par mois','Né en mars ? Trois pas. En décembre ? Douze, courage !'],c:'Refaites le même nombre de pas : encore votre mois de naissance.'},
  pointure:{max:9,a:['Le dernier chiffre de votre pointure','Vous chaussez du 38 ? Votre nombre est 8. Du 40 ? Zéro : vous ne bougerez pas.','Le dernier chiffre de votre pointure'],b:['Faites ce nombre de pas','Du 37 : sept pas. Du 40 : restez où vous êtes.'],c:'Refaites le même nombre de pas : toujours le chiffre de votre pointure.'}};
const CONCENTRE=['Je me concentre…','Laissez-moi deviner…','Je sens vos pas…','Ne bougez plus…','Voyons voir…','Silence, je réfléchis…'];
const VIDE=[['Personne sur cette dalle !','Personne sur ces dalles !'],['Cette dalle est vide !','Ces dalles sont vides !'],['Ici, il n’y a personne !','Là, il n’y a personne !']];
const ADIEU=[['Je la sens : elle est froide. Au fond du gouffre !','Je les sens : elles sont froides. Au fond du gouffre !'],['Inutile de vérifier… bon, vérifiez quand même.','Inutile de vérifier… bon, vérifiez quand même.'],['Vos pieds vous trahissent. Je la fais tomber.','Vos pieds vous trahissent. Je les fais tomber.'],['Elle ne servait à rien. Adieu !','Elles ne servaient à rien. Adieu !'],['Rien ne m’échappe. Regardez-la tomber.','Rien ne m’échappe. Regardez-les tomber.']];
const RATTRAPE='Quelqu’un est dessus ? Il a mal compté : qu’il passe sur une dalle voisine.';
const CHEMIN=['Par où vous voulez. Je ferme les yeux.','Dispersez-vous, ça ne changera rien. Jamais en diagonale !','Allez où bon vous semble. Demi-tour permis.','Je ne regarde pas. Une dalle voisine à chaque pas.','Chacun son chemin, sans marcher dans le vide.'];
const TOUS=['Serrez-vous : il n’en reste qu’une, et tout le monde est dessus.','Regardez autour de vous : il ne reste que celle-là. Un pied dessus suffit !','Tous au même endroit, comme prévu. On applaudit le Sol !'];

/* ---------- pictogrammes du panneau ---------- */
const svg=(d,plus='')=>`<svg viewBox="0 0 100 100" fill="none" stroke="#170d2a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${d}${plus}</svg>`;
const ICONES={
  oeil:svg('<path d="M9 52Q50 14 91 52Q50 88 9 52Z" fill="#170d2a22"/><circle cx="50" cy="51" r="15" fill="#170d2a"/><circle cx="44" cy="45" r="4.5" fill="#fff" stroke="none"/><path d="M50 13V5M27 20L22 12M73 20L78 12" stroke-width="5"/>'),
  dort:svg('<path d="M10 46Q50 80 90 46"/><path d="M50 67V79M30 61L25 72M70 61L75 72M14 52L7 60M86 52L93 60" stroke-width="5.5"/>'),
  pas:svg('<path d="M50 34V8M38 19L50 7L62 19M50 66V92M38 81L50 93L62 81M34 50H8M19 38L7 50L19 62M66 50H92M81 38L93 50L81 62"/><rect x="40" y="40" width="20" height="20" rx="4" fill="#170d2a" stroke="none"/>'),
  pierres:svg('<path d="M28 20L44 34L28 56L12 34ZM72 20L88 34L72 56L56 34ZM50 48L66 62L50 86L34 62Z" fill="#170d2a22" stroke-width="5.5"/>'),
  lettres:svg('','<text x="50" y="69" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="900" font-size="46" fill="#170d2a" stroke="none">ABC</text><path d="M14 84H86" stroke-width="5"/>'),
  secret:svg('<circle cx="54" cy="42" r="31"/><circle cx="19" cy="80" r="6" fill="#170d2a"/><circle cx="8" cy="93" r="3.5" fill="#170d2a"/>','<text x="54" y="59" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="900" font-size="48" fill="#170d2a" stroke="none">?</text>'),
  vide:svg('<path d="M14 16H86V64L66 62L58 84L42 66L30 86L26 62L14 66Z" fill="#170d2a22" stroke-width="6"/><path d="M50 16L44 34L56 44L48 60" stroke-width="5"/>'),
  bravo:svg('<path d="M50 14L60.6 38.4L87 41L67 58.6L73 84.5L50 71L27 84.5L33 58.6L13 41L39.4 38.4Z" fill="#170d2a"/><path d="M50 2V7M90 22L86 26M10 22L14 26M96 62L91 61M4 62L9 61" stroke-width="5"/>'),
  carte:svg('<rect x="20" y="10" width="60" height="80" rx="8" fill="#170d2a22"/><circle cx="50" cy="50" r="13" fill="#170d2a"/><path d="M33 24H45M55 76H67" stroke-width="5"/>')};

/* ---------- état ---------- */
const P={on:false,pret:false,D:[],fx:[],ecl:[],file:[],chant:[],cur:null,t:0,txt:null,neuf:0,compte:0,partie:0,km:0,suspense:0,tete:'',etat:'',lay:null,
  oeil:{ouv:0,ouvV:0,rx:0,rz:0,vx:0,vz:0,pup:.34,pupV:.34,suit:null,clin:4,force:1,forceV:1}};
const lire=(t,min=5.5)=>clamp(2.2+String(t).split(/\s+/).length*.5,min,22)*CFG.lect,court=t=>GEOGAME.annonce(t,CFG.lect);
const fine=t=>String(t||'').replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){if(o)for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.neuf=1}

/* ---------- sons ---------- */
const BRUIT={
  tic(i,n){son(i===n?1040:780,.07,.2,'triangle');son(170,.12,.34,'sine',0,80);vent(.03,.12,3000,0,1.5)},
  pose(){son(rnd(150,105),.2,.3,'sine',0,55);vent(.06,.16,1800,0,1)},
  cherche(){son(rnd(2100,1300),.06,.06,'sine')},
  vise(){for(let i=0;i<4;i++)vent(.05,.3,rnd(2600,900),i*rnd(.09,.04),3);son(96,.5,.22,'triangle',0,62)},
  casse(){for(let i=0;i<6;i++)vent(.05,.4,rnd(3200,800),i*rnd(.05,.015),2.5);son(74,1,.55,'sine',0,26);vent(1.3,.3,1100,.06,.7,'lowpass',110,.05);for(let i=0;i<5;i++)son(rnd(900,300),.12,.05,'triangle',.25+i*.13,rnd(200,90))},
  paupiere(o){vent(.45,.09,o?500:1600,0,.8,'lowpass',o?1700:400,.08)},
  roulement(d){const n=Math.floor(d/.085);for(let i=0;i<n;i++)son(i%2?150:132,.07,.08+.16*i/n,'triangle',i*.085);vent(d,.22,500,0,.6,'bandpass',3200,d*.9)},
  revele(){SON.gong();SON.bravo();for(let i=0;i<14;i++)son(rnd(4600,2000),.6,.045,'sine',i*.06);son(62,1.6,.5,'sine',0,30)},
  carte(){vent(.22,.3,2600,0,1.3);son(660,.5,.1,'sine',.12);son(990,.7,.08,'sine',.2)},
  follet(i){son(HZ(74+[0,3,7,12,7][i%5]),.35,.12,'sine')},
  magie(){for(let i=0;i<9;i++)son(HZ(86+[0,4,7,11,14,16,19,23,26][i]),.7,.05,'sine',i*.055)}};
/* musique d'ambiance : un arpège de célesta sur une nappe grave ; le cœur bat quand le Sol cherche */
const ACCORDS=[[50,53,57,64],[46,53,58,62],[43,50,55,58],[45,52,57,61]];
const ZIK={on:false,p:0,q:0,bpm:66,
  tic(){if(!this.on||!sonOn()||!CFG.musique)return;const d=15/this.bpm;if(this.q<ac.currentTime-.3)this.q=ac.currentTime+.05;
    while(this.q<ac.currentTime+.12){const p=this.p%16,m=this.p>>4,a=this.q,A=ACCORDS[m%4];
      if(p===0){INS.nappe(a,A[0],d*16,.032);INS.nappe(a,A[2],d*16,.022)}if(p===0||p===10)INS.basse(a,A[0]-12,d*4,.3);
      if(p%2===0)INS.cloche(a,A[[0,1,2,3,2,1,3,2][p>>1]]+12+(m%2&&p===8?12:0),.042);if(m%4===3&&p===12)INS.cloche(a,A[3]+24,.05);
      if(P.suspense){if(p%8===0)INS.pied(a,.6);if(p%8===3)INS.pied(a,.34);if(p%2)INS.corde(a,A[2]+12,.028,.25)}
      this.p++;this.q+=d}}};

/* ---------- la scène ---------- */
const G_ECLAT=new T.TetrahedronGeometry(1),G_PAILLETTE=new T.OctahedronGeometry(1);
function monteScene(){J={incl:0};sc=J.scene=new T.Scene();sc.fog=new T.Fog(0x04020a,30,60);sc.environment=reflets();
  sc.add(new T.HemisphereLight(0xcfc4ff,0x120a22,.36));const so=new T.DirectionalLight(0xfff1dc,.72);so.position.set(-5,14,-6);sc.add(so);
  P.feux=[new T.PointLight(0xffc880,.95,34,1.5),new T.PointLight(0x9a84ff,.8,34,1.5)];sc.add(...P.feux);
  P.abime=abime();sc.add(P.abime);P.motes=poussieres();sc.add(P.motes);
  P.follet=plat(1.7,1.7,lueurRonde(),{color:0x7dfff0});P.follet.position.y=.5;P.follet.visible=false;sc.add(P.follet);
  P.matPoussiere=new T.MeshBasicMaterial({color:0xcfc6f0,fog:false});P.flancs={};for(const k in PIERRES){const q=PIERRES[k];P.flancs[k]=new T.MeshStandardMaterial({color:new T.Color().setRGB((q.a[0]+q.b[0])/510,(q.a[1]+q.b[1])/510,(q.a[2]+q.b[2])/510,'srgb'),roughness:.55,metalness:0,envMapIntensity:.6})}P.matOr=new T.MeshBasicMaterial({color:0xffd070,toneMapped:false,fog:false})}
/* la zone des dalles : sous le panneau du haut, au-dessus du rappel du bas */
function zone(){const W=V.WH,H=V.zB-V.zH,as=W/H,haut=H*(as>1.3?.25:.32),bas=H*(CFG.deux?.1:.035),mg=Math.min(W,H)*.02;return{x0:-W/2+mg,x1:W/2-mg,z0:V.zH+haut,z1:V.zB-bas}}
function grille(g){const z=zone(),a=(z.x1-z.x0)/(z.z1-z.z0);if(CFG.dalles==='grandes')g=0;const f=a=>{const c=clamp(Math.round(a*3/1.7),3,4);return a>=1.7?[g<2?c:c+1,3]:g===0?[c,3]:g===1?[c+1,3]:[c+1,4]};
  if(a>=1)return f(a);const[c,l]=f(1/a);return[l,c]}
function trace(C,L){const z=zone(),cx=(z.x0+z.x1)/2,cz=(z.z0+z.z1)/2;let px=(z.x1-z.x0)/C,pz=(z.z1-z.z0)/L;px=Math.min(px,pz*2.3);pz=Math.min(pz,px*1.3);const jeu=clamp(Math.min(px,pz)*.1,.2,.34);
  return{C,L,px,pz,w:px-jeu,h:pz-jeu,cx,cz,x0:cx-px*(C-1)/2,z0:cz-pz*(L-1)/2}}
function taille(){if(!R||!J)return;cadre();V.zP=0;const d=V.cam.y;sc.fog.near=d+3.5;sc.fog.far=d+PROF-3;ABIME.u.ech.value=d/(d+PROF);
  if(P.lay){const n=trace(P.lay.C,P.lay.L),l=P.lay;l.ex=n.w/l.w;l.ez=n.h/l.h;Object.assign(l,{x0:n.x0,z0:n.z0,px:n.px,pz:n.pz});for(const d of P.D){if(!d)continue;const x=d.i%l.C,y=(d.i-x)/l.C;d.x=n.x0+x*n.px;d.z=n.z0+y*n.pz;d.g.position.x=d.x;d.g.position.z=d.z;d.g.scale.set(l.ex,1,l.ez)}l.cx=n.cx;l.cz=n.cz;l.lw=n.px*l.C;l.lh=n.pz*l.L}
  const z=zone();ABIME.u.centre.value.set((z.x0+z.x1)/2,(z.z0+z.z1)/2);ABIME.u.demi.value=Math.min((z.x1-z.x0)*.5,(z.z1-z.z0)*1.05)}

/* ---------- dalles ---------- */
function oteDalles(){for(const d of P.D){if(!d)continue;sc.remove(d.g);d.mat.dispose();d.tx.map.dispose();d.tx.normalMap.dispose();d.tx.orm.dispose();for(const m of[d.aura,d.voile,d.fis])if(m){m.material.dispose();if(m===d.fis){m.material.map.dispose();m.geometry.dispose()}}}
  for(const e of P.ecl){sc.remove(e.m);e.m.geometry.dispose()}for(const f of P.fx){sc.remove(f.m);f.m.geometry.dispose();f.m.material.dispose()}P.ecl=[];P.fx=[];P.D=[];P.chant=[];
  const l=P.lay;if(l){l.geo.dispose();l.tAura.dispose();l.tVoile.dispose();l.gAura.dispose();l.gVoile.dispose()}P.lay=null}
/* prépare le chantier d'une manche : les dalles sont fabriquées une par image, puis montent du gouffre */
function chantier(def,plan,syms,vite){oteDalles();const l=P.lay=trace(plan.C,plan.L),mg=.42;l.ex=l.ez=1;l.geo=geoDalle(l.w,l.h);l.tAura=texAura(l.w,l.h,mg);l.tVoile=texVoile(l.w,l.h);l.gAura=new T.PlaneGeometry(l.w+2*mg,l.h+2*mg);l.gVoile=new T.PlaneGeometry(l.w,l.h);
  l.Wp=l.w>=l.h?512:Math.round(256*l.w/l.h)*2;l.Hp=l.w>=l.h?Math.round(256*l.h/l.w)*2:512;l.pierre=def.pierre;const ordre=melange(plan.val.map((_,i)=>i));
  const p=PIERRES[def.pierre];ABIME.u.i1.value.set(p.iris[0]);ABIME.u.i2.value.set(p.iris[1]);ABIME.u.ciel.value.set(p.ciel);
  P.chant=ordre.map((i,k)=>()=>{const x=i%l.C,y=(i-x)/l.C,d={i,val:plan.val[i],sym:syms&&syms[i],teinte:un(JOYAUX),x:l.x0+x*l.px,z:l.z0+y*l.pz,la:true,lum:.3,lumV:.3,pouls:0,auraV:0,voileV:0,tremble:0,arr:vite?9:0,ret:.25+k*.1,rot:[rnd(.5,-.5),rnd(.7,-.7),rnd(.5,-.5)]};
    d.tx=faceDalle(d,l.Wp,l.Hp,def.pierre);d.mat=matDalle(d.tx);d.corps=new T.Mesh(l.geo,d.mat);
    const lum=(g,t,y)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,opacity:0,color:OR}));m.rotation.x=-T2;m.position.y=y;m.renderOrder=3;m.visible=false;return m};
    d.aura=lum(l.gAura,l.tAura,.02);d.voile=lum(l.gVoile,l.tVoile,.015);d.flanc=[d.mat,P.flancs[def.pierre]];d.g=new T.Group;d.g.add(d.corps,d.aura,d.voile);d.g.position.set(d.x,vite?0:-PROF,d.z);d.g.scale.set(l.ex,1,l.ez);d.g.visible=!!vite;if(vite)d.pose=1;sc.add(d.g);P.D[i]=d});
  P.D=[]}
const presentes=()=>P.D.filter(d=>d&&d.la&&d.pose);
function majDalles(dt){if(P.chant.length)P.chant.shift()();const t=G.clock;
  for(const d of P.D){if(!d)continue;
    if(!d.pose){d.arr+=dt;const u=clamp((d.arr-d.ret)/1.15),e=1-Math.pow(1-u,3);d.g.visible=u>0;d.g.position.y=-PROF*.85*(1-e);d.g.rotation.set(d.rot[0]*(1-e),d.rot[1]*(1-e),d.rot[2]*(1-e));if(u>=1){d.pose=1;d.pouls=1.2;BRUIT.pose()}}
    if(d.part!=null){d.part+=dt;d.g.position.y=-d.part*d.part*22;d.g.rotation.x=d.part*.5;if(d.part>1.3){d.g.visible=false;d.part=null;d.la=false}}
    if(!d.g.visible)continue;
    d.lum+=(d.lumV-d.lum)*Math.min(1,dt*7);d.pouls*=Math.exp(-dt*3.6);d.mat.emissiveIntensity=d.lum+d.pouls+(d.final?.35*Math.sin(t*5):0);
    for(const[m,v]of[[d.aura,d.auraV],[d.voile,d.voileV]]){const o=m.material;o.opacity+=((v+(d.vise?.25*Math.sin(t*22):0))-o.opacity)*Math.min(1,dt*8);m.visible=o.opacity>.01}
    if(d.tremble>0&&d.la){d.g.position.x=d.x+rnd(-1,1)*.03*d.tremble;d.g.position.z=d.z+rnd(-1,1)*.03*d.tremble;d.g.rotation.y=rnd(-1,1)*.012*d.tremble}
    if(d.fis){const o=d.fis.material;o.opacity=Math.min(1,o.opacity+dt*1.6)}}
  for(const e of P.ecl){e.t+=dt;e.vy-=30*dt;const m=e.m;m.position.x+=e.vx*dt;m.position.y+=e.vy*dt;m.position.z+=e.vz*dt;m.rotation.x+=e.w[0]*dt;m.rotation.y+=e.w[1]*dt;m.rotation.z+=e.w[2]*dt;const k=clamp(1.15-e.t*.72);m.scale.set(P.lay?P.lay.ex*k:k,k,P.lay?P.lay.ez*k:k);if(m.position.y<-PROF+1||k<=0){sc.remove(m);m.geometry.dispose();e.fini=1}}
  P.ecl=P.ecl.filter(e=>!e.fini);
  for(const f of P.fx){f.t+=dt;f.f(f.d?clamp(f.t/f.d):f.t,f.m,dt);if(f.d&&f.t>=f.d){sc.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();f.fini=1}}P.fx=P.fx.filter(f=>!f.fini);
  P.feux.forEach((f,i)=>f.position.set(Math.cos(t*.23+i*3.1)*V.WH*.36,5.5,Math.sin(t*.31+i*2.2)*4+(P.lay?P.lay.cz:0)))}
const teinte=(d,c)=>{d.aura.material.color.set(c);d.voile.material.color.set(c)};
function effet(m,d,f){sc.add(m);const e={m,t:0,d,f};P.fx.push(e);f(0,m,0);return e}
function onde(x,z,c,r,d=.8,q=0){const m=plat(1,1,anneauTex(),{color:c});m.position.set(x,.06,z);m.renderOrder=4;effet(m,d+q,u=>{const v=clamp((u*(d+q)-q)/d),s=r*(.5+v*1.9);m.scale.set(s,s,1);m.material.opacity=v<=0?0:(1-v)*.9})}
/* le Sol a repéré une dalle vide : elle rougeoie, se fissure, tremble… */
function vise(d){if(!d.la||d.vise)return;d.vise=1;teinte(d,'#ff2a12');d.auraV=1;d.voileV=.5;d.tremble=1;d.lumV=1.3;d.mat.emissive.set('#ff6a30');const l=P.lay,M=d.morc=morceaux(l.w,l.h,7),k=110;
  const tr=M.C.map(([a,b])=>{const n=6,L=[a];for(let i=1;i<n;i++){const t=i/n;L.push([a[0]+(b[0]-a[0])*t+rnd(-.05,.05),a[1]+(b[1]-a[1])*t+rnd(-.05,.05)])}L.push(b);return L});
  const tex=peinte(Math.round(l.w*k),Math.round(l.h*k),(c,W,H)=>{c.translate(W/2,H/2);c.lineCap=c.lineJoin='round';for(const[ep,col,fl]of[[.1,'rgba(255,80,20,.6)',.1],[.035,'#fff0c8',0]]){c.strokeStyle=col;c.lineWidth=ep*k;c.shadowColor='#ff4a10';c.shadowBlur=fl*k;for(const L of tr){c.beginPath();L.forEach((p,i)=>i?c.lineTo(p[0]*k,p[1]*k):c.moveTo(p[0]*k,p[1]*k));c.stroke()}}});
  d.fis=plat(l.w,l.h,tex);d.fis.position.y=.03;d.fis.renderOrder=4;d.g.add(d.fis);BRUIT.vise()}
/* … puis se brise et tombe dans le gouffre */
function casse(d,doux){if(!d.la)return;d.la=false;const l=P.lay,M=d.morc||morceaux(l.w,l.h,7);d.g.visible=false;d.mat.emissiveIntensity=Math.min(d.mat.emissiveIntensity,.9);
  for(const Q of M.L){const{g,cx,cz}=geoMorceau(Q,l.w,l.h),m=new T.Mesh(g,d.flanc);m.scale.set(l.ex,1,l.ez);m.position.set(d.x+cx*l.ex,0,d.z+cz*l.ez);sc.add(m);const n=Math.hypot(cx,cz)||1;P.ecl.push({m,t:0,vx:cx/n*rnd(1.7,.5),vz:cz/n*rnd(1.7,.5),vy:rnd(3,.4),w:[rnd(3.4,-3.4),rnd(1.6,-1.6),rnd(3.4,-3.4)]})}
  gerbe({geo:G_ECLAT,mat:P.matPoussiere,n:24,x:d.x,ray:1,lx:l.w*.5,lz:l.h*.5,v:[.5,2.8],vy:[.5,4.5],t:[.04,.13],g:26,y0:-300,vie:1.5,ombre:false,init(p){p.z+=d.z}});
  onde(d.x,d.z,doux?'#ffd27a':'#ff8a50',Math.max(l.w,l.h));G.choc=Math.min(.8,G.choc+(doux?.25:.5));BRUIT.casse()}
/* la dernière dalle s'embrase */
function embrase(d){d.final=1;teinte(d,'#ffd27a');d.mat.emissive.set('#ffcf70');d.lumV=1;d.auraV=1.5;d.voileV=.1;d.pouls=1.6;const l=P.lay,r=Math.max(l.w,l.h);
  const m=plat(1,1,rayonsTex(),{color:0xffd27a});m.position.set(d.x,-.7,d.z);m.renderOrder=1;d.rayons=effet(m,0,(t,m)=>{const s=r*3.6*lisse(t/1.2);m.scale.set(s,s,1);m.rotation.z=t*.16;m.material.opacity=.62+.14*Math.sin(t*3)});
  for(let i=0;i<4;i++)onde(d.x,d.z,'#ffd27a',r*1.5,1.3,i*.45);
  for(let i=0;i<3;i++)setTimeout(()=>{if(P.on&&d.final)gerbe({geo:G_PAILLETTE,mat:P.matOr,n:60,x:d.x,ray:1,lx:l.w*.55,lz:l.h*.55,v:[1,6.5],vy:[2,9],t:[.03,.08],g:13,y0:-300,vie:2.4,ombre:false,init(p){p.z+=d.z}})},i*650)}
const quitte=d=>{if(d&&d.la&&d.part==null){d.part=0;d.auraV=d.voileV=0;if(d.rayons){d.rayons.d=.01;d.rayons=null}d.final=0}};

/* ---------- l'œil ---------- */
const ouvre=(v=1,pup=.34)=>{const o=P.oeil;if(o.ouvV<.1&&v>.1)BRUIT.paupiere(1);o.ouvV=v;o.pupV=pup},ferme=()=>{const o=P.oeil;if(o.ouvV>.1)BRUIT.paupiere(0);o.ouvV=0;o.suit=null},regarde=d=>{P.oeil.suit=d};
function majOeil(dt){const o=P.oeil,u=ABIME.u,t=G.clock;let ouv=o.ouvV;
  if(o.ouvV>.5){o.clin-=dt;if(o.clin<0)o.clin=rnd(7,3.5);if(o.clin<.16)ouv*=.05}
  o.ouv+=(ouv-o.ouv)*Math.min(1,dt*(ouv<o.ouv?16:5));o.pup+=(o.pupV-o.pup)*Math.min(1,dt*4);o.force+=(o.forceV-o.force)*Math.min(1,dt*3);
  let vx=Math.sin(t*.37)*.55+Math.sin(t*.9)*.2,vz=Math.sin(t*.29+1)*.5;if(o.suit&&P.lay){vx=clamp((o.suit.x-P.lay.cx)/(u.demi.value*.5),-1,1);vz=clamp((o.suit.z-P.lay.cz)/(u.demi.value*.3),-1,1)}
  o.rx+=(vx-o.rx)*Math.min(1,dt*6);o.rz+=(vz-o.rz)*Math.min(1,dt*6);u.t.value=t;u.ouv.value=o.ouv;u.pup.value=o.pup;u.reg.value.set(o.rx,o.rz);u.force.value=o.force}

/* ---------- la carte de la prédiction ---------- */
const CARTE={
  dos(a){const H=300,W=Math.round(H*a),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),g=x.createRadialGradient(W/2,H/2,10,W/2,H/2,W*.7);g.addColorStop(0,'#3b1d6e');g.addColorStop(1,'#12072a');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.strokeStyle='#ffcf50';x.lineWidth=7;x.strokeRect(13,13,W-26,H-26);x.lineWidth=2;x.strokeRect(25,25,W-50,H-50);x.fillStyle='#ffcf50';for(let i=0;i<26;i++){branches(x,rnd(W-70,35)+0,rnd(H-70,35),rnd(7,3),1.6,4);x.globalAlpha=rnd(.8,.25);x.fill()}x.globalAlpha=1;
    x.save();x.translate(W/2,H/2);x.lineWidth=7;x.beginPath();x.moveTo(-92,0);x.quadraticCurveTo(0,-84,92,0);x.quadraticCurveTo(0,84,-92,0);x.closePath();x.fillStyle='#12072a';x.fill();x.stroke();rond(x,0,0,30);x.fillStyle='#ffcf50';x.fill();rond(x,0,0,13);x.fillStyle='#12072a';x.fill();x.restore();
    /* sceau de cire */x.save();x.translate(W*.8,H*.74);for(let i=0;i<14;i++){rond(x,Math.cos(i*TAU/14)*30,Math.sin(i*TAU/14)*30,9);x.fillStyle='#b0121e';x.fill()}rond(x,0,0,32);x.fillStyle='#d21d2b';x.fill();rond(x,0,0,22);x.strokeStyle='#8a0c16';x.lineWidth=3;x.stroke();x.fillStyle='#8a0c16';x.font='900 30px '+POLICE;x.textAlign='center';x.textBaseline='middle';x.fillText('S',0,2);x.restore();return c.toDataURL('image/jpeg',.9)},
  /* petite et rangée dans un coin, grande au centre (au moment de la sceller), ou grande à côté de la dernière dalle */
  place(mode){const e=$('carte'),a=this.a,vm=Math.min(innerWidth,innerHeight)/100,z=zone(),W=V.WH,H=V.zB-V.zH,l=P.lay,g=P.D[P.plan.g];let h=(mode?30:8.4)*vm,w=h*a,x=2.2*vm,y=innerHeight-h-1.8*vm;
    if(mode){const cy=((z.z0+z.z1)/2-V.zH)/H*innerHeight;let cx=innerWidth/2;
      if(mode===2&&g){const g0=(g.x-l.w*l.ex/2+W/2)/W*innerWidth,g1=(g.x+l.w*l.ex/2+W/2)/W*innerWidth,gauche=g0>innerWidth-g1,libre=(gauche?g0:innerWidth-g1)-7*vm;if(w>libre){w=libre;h=w/a}cx=gauche?g0/2:(g1+innerWidth)/2}
      x=cx-w/2;y=cy-h/2}
    Object.assign(e.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})},
  scelle(){const e=$('carte'),l=P.lay;this.a=clamp(l.w/l.h,.8,2.4);e.querySelector('.dos').style.backgroundImage='url('+this.dos(this.a)+')';e.querySelector('.face').style.backgroundImage='url('+P.D[P.plan.g].tx.image.toDataURL('image/jpeg',.9)+')';e.className='grande';this.mode=1;this.place(1);e.classList.add('vue')},
  range(){$('carte').classList.remove('grande');this.mode=0;this.place(0)},
  sort(){$('carte').classList.add('grande');this.mode=2;this.place(2)},
  tourne(){$('carte').classList.add('retournee')},
  ote(){$('carte').className=''}};

/* ---------- déroulement : une file d'étapes {d durée, deb, maj, fin, ev [[t, f]…]} ---------- */
function deroule(dt){if(!P.cur){P.cur=P.file.shift();if(!P.cur)return;P.t=0;P.ie=0;if(P.cur.deb)P.cur.deb()}const c=P.cur;P.t+=dt;P.dur=c.d;
  while(c.ev&&P.ie<c.ev.length&&P.t>=c.ev[P.ie][0])c.ev[P.ie++][1]();if(c.maj)c.maj(P.t,dt);if(P.t>=c.d){if(c.fin)c.fin();P.cur=null}}
const parle=(o,plus=0,min)=>({d:lire(o.b+' '+(o.t||''),min)+plus,deb(){dit(o)}});
/* le compte des pas : un chiffre et un coup de tambour par pas */
function compteur(n,o){const pas=n>=9?Math.min(CFG.allure,1.3):CFG.allure;return{pas:1,d:1+n*pas+1.2,deb(){if(P.txt!==o)dit(o);P.compte=0;ferme()},maj(t){const i=Math.min(n,Math.floor((t-1)/pas)+1);if(t>=1&&i>P.compte){P.compte=i;BRUIT.tic(i,n);for(const d of presentes())d.pouls=Math.max(d.pouls,.55)}},fin(){P.compte=0}}}
/* le Sol cherche, puis fait tomber des dalles vides */
function retrait(cases,nr){const n=cases.length>1?1:0,v=un(VIDE)[n],t=(nr<2?RATTRAPE:un(ADIEU)[n]),D=()=>cases.map(i=>P.D[i]);let dernier=0,pasT=.36;
  return[{d:2.9,deb(){ouvre(1,.3);P.suspense=1;dernier=0;pasT=.36;dit({ic:'oeil',c:OR,b:un(CONCENTRE),t:'',bas:'Le Sol cherche…'})},maj(t){if(t-dernier>pasT){dernier=t;pasT=Math.max(.12,pasT*.86);const d=un(presentes());if(d){d.pouls=1.5;regarde(d);BRUIT.cherche()}}}},
    {d:Math.max(lire(v+' '+t,7),3.2+cases.length*.5+3.5),deb(){dit({ic:'vide',c:ROUGE,b:v,t,bas:v})},ev:[...cases.map((i,k)=>[.15+k*.4,()=>{vise(P.D[i]);regarde(P.D[i])}]),...cases.map((i,k)=>[2.1+k*.5,()=>{casse(P.D[i]);regarde(P.D[i])}])].sort((a,b)=>a[0]-b[0]),fin(){P.suspense=0}}]}
/* la petite flamme montre comment on se déplace */
function demo(){let chemin=[];const f=P.follet;return{d:8.6,deb(){ouvre(.9);const l=P.lay,dep=Math.floor(l.L/2)*l.C+Math.floor((l.C-1)/2),v=TOUR.vois;let c=dep;chemin=[c];for(let i=0;i<4;i++){const N=v(c,l.C,l.L).filter(q=>i!==2||q!==chemin[i-1]);c=i===3?chemin[2]:un(N.filter(q=>!chemin.includes(q)).length?N.filter(q=>!chemin.includes(q)):N);chemin.push(c)}
      dit({ic:'pas',c:ACT,b:'Un pas = une dalle voisine',t:'Comme la petite flamme : tout droit ou sur le côté, jamais en diagonale. On peut revenir sur ses pas.',bas:'Jamais en diagonale'});f.visible=true;f.material.opacity=0},
    maj(t){const k=clamp((t-1.2)/1.4,0,4),i=Math.min(3,Math.floor(k)),u=lisse(clamp((k-i)*1.6)),a=P.D[chemin[i]],b=P.D[chemin[i+1]];if(!a||!b)return;f.position.set(lerp(a.x,b.x,u),.5+Math.sin(u*Math.PI)*1.6,lerp(a.z,b.z,u));const s=1.7+Math.sin(u*Math.PI)*.5+.12*Math.sin(t*9);f.scale.set(s,s,1);f.material.opacity=clamp(t*2)*clamp((8.4-t)*2);
      const n=t<1.2?0:Math.min(4,Math.floor(k+.38)+ (k>=4?0:0));if(n!==this.n){this.n=n;const d=P.D[chemin[n]];if(d&&t>.3){d.pouls=1.6;onde(d.x,d.z,'#7dfff0',Math.min(P.lay.w,P.lay.h)*.8,.7);BRUIT.follet(n)}}},
    fin(){f.visible=false;this.n=-1},n:-1}}

/* toutes les étapes d'une manche, d'après le tour tiré */
function sequence(def,plan){const S=[],n=plan.C*plan.L,der=plan.g;let nr=0,np=0;
  S.push({d:court(def.titre+' '+def.txt(n)),deb(){ouvre(1);BRUIT.magie();dit({ic:'oeil',c:OR,b:def.titre,t:def.txt(n),bas:def.titre})}});
  if(def.pred)S.push({d:lire('Ma prédiction est scellée Je viens d’écrire sur cette carte la dalle où vous finirez tous. Elle reste retournée jusqu’à la fin.',7)+1,deb(){CARTE.scelle();BRUIT.carte();dit({ic:'carte',c:MAUVE,b:'Ma prédiction est scellée',t:'Je viens d’écrire sur cette carte la dalle où vous finirez tous. Elle reste retournée jusqu’à la fin.',bas:'Prédiction scellée'})},ev:[[5,()=>CARTE.range()]],fin(){CARTE.range()}});
  S.push({d:lire('Choisissez chacun une dalle Montez dessus, où vous voulez. On peut être plusieurs sur la même. Je ferme les yeux !')+7,deb(){ferme();dit({ic:'dort',c:ACT,b:'Choisissez chacun une dalle',t:'Montez dessus, où vous voulez. On peut être plusieurs sur la même. Je ferme les yeux !',bas:'Choisissez une dalle',k:1})}});
  for(const e of plan.etapes){
    if(e.t==='compte'){const mx=Math.max(...plan.val);
      if(def.mode==='pierres'){S.push(parle({ic:'pierres',c:ACT,b:'Comptez les pierres de votre dalle',t:'Vous ferez autant de pas. Un pas, c’est passer sur une dalle voisine : jamais en diagonale.',bas:'Comptez vos pierres'},1));if(!P.partie&&!P.km)S.push(demo());
        S.push(compteur(mx,{ic:'pas',c:ACT,b:'Autant de pas que de pierres',t:'Suivez le compte et arrêtez-vous à votre nombre. Demi-tour permis, jamais dans le vide.',bas:'Autant de pas que de pierres'}))}
      else{S.push(parle({ic:'lettres',c:ACT,b:'Épelez le nom de votre dalle',t:'Vous ferez un pas par lettre, vers une dalle voisine : jamais en diagonale, jamais dans le vide.',bas:'Épelez votre dalle'},1));
        S.push(compteur(mx,{ic:'pas',c:ACT,b:'Un pas par lettre',t:'Suivez le compte et arrêtez-vous à la dernière lettre de votre dalle. Demi-tour permis.',bas:'Un pas par lettre'}))}}
    else if(e.t==='retire')S.push(...retrait(e.c,nr++));
    else if(e.t==='pas'){const b=e.dernier?(e.n>1?'Encore '+e.n+' pas, les derniers':'Un dernier pas'):e.n>1?'Faites '+e.n+' pas':'Faites un seul pas',t=e.dernier?'Après ça, je vous dirai exactement où vous êtes. Tous.':np++?un(CHEMIN):'Chacun son chemin : une dalle voisine à chaque pas, jamais en diagonale ni dans le vide.',o={ic:'pas',c:ACT,b,t,bas:e.n>1?e.n+' pas':'Un pas'};
      S.push({d:lire(b+' '+t,4.5)*.7,deb(){ferme();dit(o)}},compteur(e.n,o))}
    else if(e.t==='double'){const s=SECRETS[e.th];S.push({d:lire(s.a[0]+' '+s.a[1],7)+1.5,deb(){ferme();BRUIT.magie();dit({ic:'secret',c:MAUVE,b:s.a[0],t:s.a[1],bas:s.a[2]})}},
        compteur(s.max,{ic:'pas',c:ACT,b:s.b[0],t:s.b[1],bas:s.b[0]}),{d:lire('Encore une fois ! '+s.c,5)*.8,deb(){dit({ic:'secret',c:MAUVE,b:'Encore une fois !',t:s.c,bas:'Encore une fois !'})}},compteur(s.max,{ic:'pas',c:ACT,b:'Encore une fois !',t:s.c,bas:'Le même nombre de pas'}))}
    else if(e.t==='revele'){const F=()=>P.D[der],tx=un(TOUS);
      S.push({d:4.2,deb(){ouvre(1.12,.44);P.suspense=1;P.oeil.forceV=1.3;BRUIT.roulement(4.1);dit({ic:'oeil',c:OR,b:'Vous êtes…',t:'',bas:'Vous êtes…'});for(const d of presentes())d.tremble=.5},maj(t){for(const d of presentes()){d.tremble=.4+t*.25;d.pouls=Math.max(d.pouls,.3+.3*Math.sin(t*14))}regarde(t%1<.5?P.D[e.c[Math.floor(t)%e.c.length]]:F())}},
        {d:Math.max(lire('Tous sur la même dalle ! '+tx,7),7.5),deb(){P.suspense=0;for(const d of presentes())d.tremble=0;regarde(F())},ev:[...e.c.map((i,k)=>[.05+k*.22,()=>casse(P.D[i],1)]),[.3+e.c.length*.22,()=>{embrase(F());BRUIT.revele();dit({ic:'bravo',c:OR,b:'Tous sur la même dalle !',t:tx,bas:'Tous sur la même dalle !'})}]]});
      if(def.pred){const s=SYMB[F0(plan)],nom=s.le[0].toUpperCase()+s.le.slice(1);S.push({d:lire('Et ma prédiction ? Je l’avais écrite avant même que vous choisissiez votre dalle…',6),deb(){CARTE.sort();BRUIT.carte();dit({ic:'carte',c:MAUVE,b:'Et ma prédiction ?',t:'Je l’avais écrite avant même que vous choisissiez votre dalle…',bas:'Et ma prédiction ?'})}},
          {d:8.5*CFG.lect,deb(){P.suspense=1;BRUIT.roulement(1.3)},ev:[[1.3,()=>{P.suspense=0;CARTE.tourne();BRUIT.revele();dit({ic:'carte',c:OR,b:nom+' !',t:'Votre dalle. Je le savais avant même que vous bougiez.',bas:nom+' !'})}]],fin(){CARTE.ote()}})}}}
  return S}
const F0=plan=>P.syms[plan.g];

/* ---------- parties et manches ---------- */
function tire(def){const[C,L]=grille(def.g),N=C*L,tours=N<=9?3:N<=12?def.tours:4;let syms=null;
  const valeurs=def.mode==='mots'?Q=>{const a=melange(S_PAIRS),b=melange(S_IMPAIRS);syms=Q.map(q=>q?a.pop():b.pop());return syms.map(k=>lettres(SYMB[k].nom))}:null;
  const plan=TOUR.genere({C,L,tours,doubles:def.doubles.length,valeurs});let k=0;for(const e of plan.etapes)if(e.t==='double'){e.th=def.doubles[k++];e.max=SECRETS[e.th].max}
  TOUR.verifie(plan);return{plan,syms}}
function manche(k){P.km=k;const def=P.def=P.ordre[k],{plan,syms}=tire(def);P.plan=plan;P.syms=syms;P.tete='Manche '+(k+1)+' sur '+P.ordre.length+' · '+def.titre;chantier(def,plan,syms);P.file.push(...sequence(def,plan),{d:2.5,deb(){P.oeil.forceV=1}},{d:0,deb(){suite()}})}
function suite(){const k=P.km+1;if(k<P.ordre.length){P.file.push({d:2.6,deb(){dit(null);P.D.forEach(quitte);ouvre(1)},fin(){manche(k)}});return}
  P.file.push({d:12*CFG.lect,deb(){ouvre(1,.3);P.tete='Fin de la partie';dit({ic:'bravo',c:OR,b:'Le Sol vous salue',t:'Une nouvelle partie commence dans quelques instants, avec d’autres dalles et d’autres surprises.',bas:'Le Sol vous salue'})},ev:[[7,()=>P.D.forEach(quitte)]],fin(){partie(P.partie+1)}})}
function partie(n){P.partie=n;const L=CFG.manches===2?[0,2]:CFG.manches===3?[0,1,2]:[0,1,2,3];P.ordre=L.map(i=>({...MANCHES[i]}));
  /* dès la deuxième partie : d'autres pierres et d'autres nombres secrets */
  if(n>0){const pi=melange(Object.keys(PIERRES)),th=melange(Object.keys(SECRETS));P.ordre.forEach((d,i)=>{d.pierre=pi[i%pi.length];d.doubles=d.doubles.map((_,j)=>th[(i+j)%th.length])})}
  P.file=[];P.cur=null;P.txt=null;P.compte=0;P.suspense=0;P.km=0;CARTE.ote();oteDalles();P.tete='Le sol qui lit dans les pensées';P.etat='';
  P.file.push({d:court('Je suis le Sol On me marche dessus toute la journée… alors vos pensées, je les connais par cœur.'),deb(){ouvre(1);SON.gong();dit({ic:'oeil',c:OR,b:'Je suis le Sol',t:'On me marche dessus toute la journée… alors vos pensées, je les connais par cœur.',bas:'Je suis le Sol'})},fin(){manche(clamp(GEOGAME.dep.n,1,P.ordre.length)-1)}})}
/* → : l'étape en cours se termine tout de suite. Le compte des pas ne se saute pas : le tour de magie en dépend */
const passable=()=>P.on&&!!P.cur&&!P.cur.pas&&P.cur.d>0;
function saute(){if(!passable())return;const c=P.cur;while(c.ev&&P.ie<c.ev.length)c.ev[P.ie++][1]();P.t=c.d}

/* ---------- textes ---------- */
function texte(){const h=$('haut'),b=$('bas'),o=P.on&&P.txt,c=$('chrono');if(!o){h.classList.remove('vu');b.classList.remove('vu');c.classList.remove('vu')}
  else{if(P.neuf){P.neuf=0;for(const e of[h,b]){e.style.setProperty('--c',o.c||OR);e.querySelector('.picto').innerHTML=ICONES[o.ic]}h.querySelector('small').textContent=o.s||P.tete;h.querySelector('b').textContent=o.b;h.classList.toggle('serre',o.b.length>26);h.querySelector('span').textContent=o.t||'';b.querySelector('b').textContent=o.bas||o.b;
      h.classList.remove('neuf');void h.offsetWidth;h.classList.add('neuf')}
    h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux);const s=P.compte?String(P.compte):'',e=h.querySelector('.sec');if(e.textContent!==s){e.textContent=s;e.classList.remove('bat');void e.offsetWidth;if(s)e.classList.add('bat')}
    c.classList.toggle('vu',!!o.k);if(o.k){c.querySelector('.p').style.strokeDashoffset=clamp(P.t/P.dur);c.style.setProperty('--c',o.c||OR)}}
  if($('etat').textContent!==(P.on?P.etat:''))$('etat').textContent=P.on?P.etat:''}

/* ---------- boucle ---------- */
function pas(dt){G.clock+=dt;if(P.on)deroule(dt);majDalles(dt);majOeil(dt);P.motes.maj(dt,G.clock);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);G.choc*=Math.exp(-dt*6);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.1;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.1}ZIK.tic()}
let vu=0,l0=0,nb0=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vu,0,.25);vu=t;if(!P.pret||window.__banc)return;l0+=dr;if(++nb0>=90){if(l0/nb0>.024&&ppx>.55){ppx*=.85;taille()}l0=nb0=0}
  /* onglet ralenti : on rattrape le temps par petits pas, pour que le jeu reste à l'heure */
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();R.render(sc,CAM)}

/* ---------- fiche et réglages ---------- */
function vitrine(){P.on=false;P.file=[];P.cur=null;P.txt=null;P.compte=0;P.suspense=0;CARTE.ote();G.gerbes=G.gerbes||[];const def=MANCHES[1];P.def=def;try{const{plan,syms}=tire({...def,g:0});P.plan=plan;P.syms=syms;chantier({...def,pierre:'lapis'},plan,syms,1)}catch(e){console.error(e)}P.oeil.ouvV=.85;P.oeil.pupV=.34;P.oeil.suit=null;P.oeil.forceV=1}
function majFiche(){$('fRegl').innerHTML=REGL.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');REG.bruit=CFG.bruit;REG.lect=CFG.lect;GEOGAME.depart((CFG.manches===2?[0,2]:CFG.manches===3?[0,1,2]:[0,1,2,3]).map(i=>MANCHES[i].titre),$('fRegl'))}
function lance(){if(!P.pret)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}G.ph='jeu';document.body.className='jeu';P.on=true;ZIK.on=true;ferme();P.oeil.ouv=0;partie(0);calme()}
function arret(){if(!P.on)return;ZIK.on=false;G.ph='demo';document.body.className='fiche';document.body.classList.remove('calme');vitrine();texte()}
async function demarrePensees(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('pensees_reg',JSON.stringify(CFG))}catch(e){}majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+b.dataset.i+'"]').focus();if(P.pret&&['dalles','deux'].includes(k)){taille();vitrine()}};
  $('go').onclick=lance;$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:passable,suite:saute,nom:()=>'Passer'});addEventListener('mousemove',calme);addEventListener('resize',()=>{if(P.pret){taille();if($('carte').classList.contains('vue'))CARTE.place(CARTE.mode)}});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  const go=$('go');go.disabled=true;go.textContent='Préparation des pierres…';G.ph='demo';G.gerbes=[];
  try{if(!rendu())throw new Error('WebGL');try{await document.fonts.load('900 40px Cinzel')}catch(e){}monteScene();taille();const L=Object.keys(PIERRES);
    for(let i=0;i<L.length;i++){go.textContent='Préparation des pierres… '+(i+1)+' sur '+L.length;await new Promise(r=>setTimeout(r,30));champ(L[i])}
    vitrine();while(P.chant.length)majDalles(0);P.pret=true;pas(.016);R.render(sc,CAM);go.disabled=false;go.textContent='Plein écran et son'}catch(e){console.error(e);$('panne').hidden=false;go.textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
demarrePensees();
