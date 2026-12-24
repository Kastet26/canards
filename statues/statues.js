/* Statues néon 3D, version autonome avec Spotify.
   On danse sur une piste de dalles de verre vue de dessus ; le jeu coupe la musique Spotify (« STATUE ! »), un rayon scanner
   balaie la piste, puis la musique repart toute seule. Sans Spotify, le jeu siffle les statues. Le micro (facultatif) fait
   battre les néons au rythme de la musique entendue dans la pièce. Aucun arbitre : tout s'enchaîne et recommence seul. */
{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),
  pick=a=>a[Math.random()*a.length|0],shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},
  hs=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},LS=localStorage;

/* ---------- Spotify : connexion PKCE (sans secret), pause et reprise sur le lecteur actif ---------- */
const SP={cid:new URLSearchParams(location.search).get('cid')||LS.getItem('st_cid')||'',redir:location.origin+location.pathname.replace(/index\.html$/,''),
  tok:JSON.parse(LS.getItem('st_tok')||'null'),etat:'',titre:'',
  get on(){return !!(this.tok&&this.tok.refresh)},
  b64(buf){return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  async connecte(cid){cid=cid.trim();if(!/^[0-9a-f]{32}$/i.test(cid)){alert('Le Client ID doit faire 32 caractères (chiffres et lettres a à f).');return}
    this.cid=cid;LS.setItem('st_cid',cid);const v=this.b64(crypto.getRandomValues(new Uint8Array(48))),ch=this.b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
    sessionStorage.setItem('st_ver',v);location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({response_type:'code',client_id:cid,
      scope:'user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-modify-private playlist-modify-public',code_challenge_method:'S256',code_challenge:ch,redirect_uri:this.redir})},
  garde(j){this.tok={access:j.access_token,refresh:j.refresh_token||this.tok?.refresh,exp:Date.now()+j.expires_in*1000,droits:j.scope||this.tok?.droits||''};LS.setItem('st_tok',JSON.stringify(this.tok))},
  async jetonVers(body){const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});
    if(!r.ok)throw new Error('jeton '+r.status);this.garde(await r.json())},
  /* l'accord de Spotify revient toujours ici ; « state » dit vers quelle page du site repartir ensuite */
  async retour(){const q=new URLSearchParams(location.search);if(!q.get('code')&&!q.get('error'))return;history.replaceState(null,'',this.redir);
    const vers=/^(musique|blindtest|soiree|chaises|jukebox)$/.test(q.get('state')||'')?'../'+q.get('state')+'/?spotify=':'';
    if(q.get('error')){this.etat='refus';if(vers)location.replace(vers+'refus');return}
    try{await this.jetonVers({grant_type:'authorization_code',code:q.get('code'),redirect_uri:this.redir,client_id:this.cid,code_verifier:sessionStorage.getItem('st_ver')||LS.getItem('st_ver')||''});this.etat='ok';if(vers){location.replace(vers+'ok');return}this.morceau()}
    catch(e){console.warn(e);this.etat='refus';if(vers)location.replace(vers+'refus')}},
  async jeton(){if(!this.on)return null;if(Date.now()>this.tok.exp-60000){if(!this.rafr)this.rafr=this.jetonVers({grant_type:'refresh_token',refresh_token:this.tok.refresh,client_id:this.cid})
      .catch(e=>{console.warn(e);this.etat='perdu';this.tok=null;LS.removeItem('st_tok')}).finally(()=>this.rafr=null);await this.rafr}return this.tok?.access||null},
  async api(m,chemin){if(m!=='GET'&&window.PRISE)PRISE.note(chemin);try{for(let essai=0;essai<2;essai++){const t=await this.jeton();if(!t)return null;
      const r=await fetch('https://api.spotify.com/v1'+chemin,{method:m,headers:{Authorization:'Bearer '+t}});
      if(r.status===401){this.tok.exp=0;continue}
      if(r.status===404){this.etat='aucun';return r}
      if(r.ok&&this.etat!=='ok'&&m!=='GET')this.etat='ok';return r}}catch(e){console.warn(e);this.etat='reseau'}return null},
  pause(){if(this.on)this.api('PUT','/me/player/pause')},
  /* aucun appareil actif : on prend l'application Spotify ouverte (ordinateur d'abord) et on la réveille */
  async appareil(){const r=await this.api('GET','/me/player/devices');if(!r||r.status!==200)return null;const j=await r.json().catch(()=>null),L=(j&&j.devices||[]).filter(d=>d.id&&!d.is_restricted);
    const d=L.find(d=>d.is_active)||L.find(d=>d.type==='Computer')||L[0];if(!d)this.etat='aucun';return d?d.id:null},
  async joue(){if(!this.on)return;let r=await this.api('PUT','/me/player/play');
    if(r&&r.status===404){const id=await this.appareil();if(id)r=await this.api('PUT','/me/player/play?device_id='+encodeURIComponent(id))}},
  async morceau(){const r=await this.api('GET','/me/player/currently-playing');if(!r)return;if(r.status===204){this.titre='';return}
    if(r.status===200){const j=await r.json().catch(()=>null);if(j&&j.item){this.titre=j.item.name+'  ·  '+(j.item.artists||j.item.show&&[j.item.show]||[]).map(a=>a.name).join(', ');this.etat='ok'}else this.titre=''}},
  deco(){this.tok=null;LS.removeItem('st_tok');this.etat='';this.titre=''}};

/* ---------- son : effets, sifflet, voix ---------- */
let ac=null;const sonOn=()=>ac&&ac.state==='running';
function audio(){if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume();return ac}
function tone(type,f,a,d,v,f2){if(!sonOn())return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.exponentialRampToValueAtTime(f2,a+d);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.01);g.gain.exponentialRampToValueAtTime(.0005,a+d);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+d+.05)}
let bruitB=null;function hiss(a,d,v,f){if(!sonOn())return;if(!bruitB){bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const x=bruitB.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruitB;b.type='bandpass';b.frequency.value=f;b.Q.value=.8;g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0005,a+d);s.connect(b).connect(g).connect(ac.destination);s.start(a);s.stop(a+d+.05)}
function sifflet(a,long){if(!sonOn())return;const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.type='sine';o.frequency.value=2550;l.frequency.value=28;lg.gain.value=170;l.connect(lg).connect(o.frequency);
  const d=long?.9:.35;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.32,a+.02);g.gain.setValueAtTime(.32,a+d-.05);g.gain.linearRampToValueAtTime(0,a+d);o.connect(g).connect(ac.destination);o.start(a);l.start(a);o.stop(a+d+.05);l.stop(a+d+.05)}
/* la voix la plus naturelle du navigateur (lib/voix.js) ; s'il n'y a que des voix robot, le jeu se tait */
function say(s){if(J.vrai)VOIX.dit(s)}

/* ---------- micro : énergie des basses -> pulsation des néons ---------- */
const MIC={on:false,env:0,moy:.02,niv:0,
  async active(){audio();const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const src=ac.createMediaStreamSource(s);this.an=ac.createAnalyser();this.an.fftSize=1024;this.an.smoothingTimeConstant=0;src.connect(this.an);this.buf=new Uint8Array(this.an.frequencyBinCount);this.on=true;LS.setItem('st_mic','1')},
  maj(dt){if(!this.on)return;this.an.getByteFrequencyData(this.buf);const hz=ac.sampleRate/this.an.fftSize,b1=Math.max(1,Math.round(40/hz)),b2=Math.max(b1+1,Math.round(170/hz));
    let b=0;for(let i=b1;i<=b2;i++)b+=this.buf[i];b/=(b2-b1+1)*255;let t=0;for(let i=1;i<160;i++)t+=this.buf[i];t/=159*255;
    this.niv=mix(this.niv,t,Math.min(1,dt*3));this.moy=mix(this.moy,b,Math.min(1,dt*.7))+1e-4;const x=clamp((b/this.moy-1.04)*2.6,0,1);this.env=x>this.env?x:Math.max(0,this.env-dt*3.2)}};

/* ---------- contenu du jeu ---------- */
const DEC={disco:{nom:'Disco',pal:[0xff2bd6,0x18e6ff,0xffd02e,0x8a5cff],fond:0x0b0514},espace:{nom:'Piste galactique',pal:[0x3ff0ff,0x4a6dff,0xc05cff,0xbfe8ff],fond:0x030614},
  carnaval:{nom:'Carnaval',pal:[0xff7a1a,0x3dff8a,0xffd02e,0xff2b6a],fond:0x120803}},ORDRE=['disco','espace','carnaval'];
const POSES=[['Flamant rose','sur un pied'],['Super-héros','poings sur les hanches'],['Gorille','bras ballants'],['Danseuse étoile','sur la pointe des pieds'],['Robot en panne','bras tendus'],['Photo de vacances','grand sourire'],
  ['Bodybuilder','montre tes muscles'],['Pirate','un œil fermé'],['Arbre','bras en branches'],['Champion','bras en l’air'],['Grosse surprise','bouche grande ouverte'],['Penseur','menton sur la main'],
  ['Avion','bras écartés'],['Grenouille','accroupi'],['Momie','bras devant'],['Rock star','guitare en l’air'],['Épouvantail','bras en croix'],['Tour Eiffel','mains jointes au-dessus de la tête']];
const DANSES=['Danse comme un robot !','Bras en l’air !','Tournez sur vous-mêmes !','Danse au ralenti !','Sautez sur place !','Danse du poulet !','Guitare imaginaire !','Danse en canard !','Tapez dans les mains !','Danse comme un zombie !','Ondulez comme une vague !','Un pas à gauche, un pas à droite !'];
const NIVS=['','','Filez sur les cases vertes !','Le rayon tourne !','La case d’or arrive !','Les statues durent plus longtemps !'],NBNIV=5,PAR_NIV=4;

/* ---------- rendu 3D ---------- */
const T3=THREE,R=new T3.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});R.setPixelRatio(1);
const sc=new T3.Scene(),Lw=10,H=13,cam=new T3.PerspectiveCamera(40,1,.1,100);cam.up.set(0,0,-1);let Ww=10;sc.background=new T3.Color(0x050308);
sc.add(new T3.HemisphereLight(0xffffff,0x202030,.35));{const l=new T3.DirectionalLight(0xffffff,.5);l.position.set(-3,10,5);sc.add(l)}
{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#5a4a8a');g.addColorStop(.5,'#ff8ae8');g.addColorStop(.55,'#201030');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,256,128);
  const t=new T3.CanvasTexture(cv);t.mapping=T3.EquirectangularReflectionMapping;const pm=new T3.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
const comp=new T3.EffectComposer(R),bloom=new T3.UnrealBloomPass(new T3.Vector2(256,256),.85,.5,.3);comp.addPass(new T3.RenderPass(sc,cam));comp.addPass(bloom);
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return new T3.CanvasTexture(cv)};
const bordure=c=>{c.strokeStyle='#fff';c.lineWidth=10;c.beginPath();c.roundRect(14,14,228,228,24);c.stroke()},
  fondT=(c,a)=>{c.fillStyle='#000';c.fillRect(0,0,256,256);const g=c.createRadialGradient(128,128,10,128,128,180);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(1,`rgba(255,255,255,${a*.25})`);c.fillStyle=g;c.beginPath();c.roundRect(14,14,228,228,24);c.fill()};
const TX={
  cadre:toile(256,256,c=>{fondT(c,.5);bordure(c);c.globalAlpha=.35;c.lineWidth=4;c.beginPath();c.moveTo(40,78);c.lineTo(78,40);c.moveTo(40,104);c.lineTo(104,40);c.stroke();c.globalAlpha=1}),
  raye:toile(256,256,c=>{c.fillStyle='#000';c.fillRect(0,0,256,256);c.save();c.beginPath();c.roundRect(14,14,228,228,24);c.clip();c.fillStyle='rgba(255,255,255,.62)';for(let k=-256;k<512;k+=52){c.beginPath();c.moveTo(k,0);c.lineTo(k+26,0);c.lineTo(k+26-256,256);c.lineTo(k-256,256);c.fill()}c.restore();c.lineWidth=12;bordure(c)}),
  sur:toile(256,256,c=>{fondT(c,.35);bordure(c);c.lineWidth=14;c.beginPath();c.arc(128,128,74,0,TAU);c.stroke();c.lineWidth=16;c.lineCap='round';c.beginPath();c.moveTo(94,130);c.lineTo(120,156);c.lineTo(166,104);c.stroke()}),
  or:toile(256,256,c=>{fondT(c,.6);bordure(c);c.fillStyle='#fff';c.beginPath();for(let k=0;k<10;k++){const r=k%2?34:80,a=-Math.PI/2+k*Math.PI/5;c.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}c.closePath();c.fill()}),
  point:toile(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}),
  spot:toile(256,256,c=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}),
  lueur:toile(4,128,c=>{const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,4,128)}),
  trace:toile(4,128,c=>{const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,4,128)})};
const plM=new T3.MeshBasicMaterial({color:0});{const p=new T3.Mesh(new T3.PlaneGeometry(80,80),plM);p.rotation.x=-Math.PI/2;p.position.y=-.2;sc.add(p)}
const add=(map,col)=>{const m=new T3.Mesh(new T3.PlaneGeometry(1,1),new T3.MeshBasicMaterial({map,color:col,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};
const spots=[0,1,2].map(()=>{const m=add(TX.spot,0xffffff);m.position.y=.05;m.scale.setScalar(6.5);sc.add(m);return m});
/* boule à facettes : points de lumière qui tournent sur la piste */
const NM=160,miroirM=new T3.PointsMaterial({size:.36,map:TX.point,vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}),miroir=(()=>{const g=new T3.BufferGeometry(),pos=new Float32Array(NM*3),col=new Float32Array(NM*3);
  for(let i=0;i<NM;i++)col.set([[1.5,1.5,1.6],[1.7,.8,1.5],[.8,1.5,1.7],[1.6,1.4,.7]][i%4],i*3);g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('color',new T3.BufferAttribute(col,3));const p=new T3.Points(g,miroirM);p.frustumCulled=false;sc.add(p);return p})();
/* rayon scanner : lueur large, trait de lumière, traîne derrière */
const rayons=[0,1].map(()=>{const g=new T3.Group();for(const[w,map,col,z]of[[1.6,TX.lueur,new T3.Color(.1,.45,.6),0],[.12,null,new T3.Color(1.1,2.3,2.4),0],[2.4,TX.trace,new T3.Color(.04,.22,.3),1.3]]){const m=add(map,col);m.geometry=new T3.PlaneGeometry(60,w);m.position.set(0,.02*g.children.length,z);g.add(m)}g.visible=false;sc.add(g);return g});
/* étincelles à ras du sol (vues du dessus, elles ne montent pas vers la caméra) */
const PA=(()=>{const P=1500,g=new T3.BufferGeometry(),pos=new Float32Array(P*3).fill(-50),col=new Float32Array(P*3);g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('color',new T3.BufferAttribute(col,3));
  const m=new T3.Points(g,new T3.PointsMaterial({size:.17,map:TX.point,vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));m.frustumCulled=false;sc.add(m);
  return{P,g,pos,col,base:new Float32Array(P*3),vel:new Float32Array(P*3),age:new Float32Array(P).fill(9),vie:new Float32Array(P).fill(1),i:0}})();
const COUL={rouge:[1.9,.25,.35],blanc:[1.6,1.6,1.6],vert:[.4,1.9,.8],or:[1.9,1.35,.3],glace:[.6,1.5,1.9],rose:[1.9,.4,1.6]};
function eclat(x,z,coul,N,v){const c=COUL[coul]||COUL.blanc;for(let j=0;j<N;j++){const k=PA.i;PA.i=(PA.i+1)%PA.P;const a=Math.random()*TAU,s=rnd(.3,1)*v;
  PA.pos.set([x,.12,z],k*3);PA.vel.set([Math.cos(a)*s,rnd(.05,.3),Math.sin(a)*s],k*3);PA.base.set(c,k*3);PA.age[k]=0;PA.vie[k]=rnd(.5,1.2)}}
function majEtincelles(dt){const{pos,vel,col,base,age,vie}=PA,fr=Math.pow(.12,dt);for(let k=0;k<PA.P;k++){if(age[k]>=vie[k]){if(col[k*3]||col[k*3+1]){col[k*3]=col[k*3+1]=col[k*3+2]=0}continue}
    age[k]+=dt;const f=Math.pow(Math.max(0,1-age[k]/vie[k]),1.4);for(let q=0;q<3;q++){pos[k*3+q]+=vel[k*3+q]*dt;vel[k*3+q]*=fr;col[k*3+q]=base[k*3+q]*f}}
  PA.g.attributes.position.needsUpdate=PA.g.attributes.color.needsUpdate=true}

/* dalles de verre : grille de cases d'environ 60 cm */
let dalles=[],C=4,Rr=4,tw=2.5,gd=null;
function grille(){if(gd){sc.remove(gd);gd.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}gd=new T3.Group();C=Math.max(3,Math.round(Ww/2.5));Rr=Math.max(3,Math.round(Lw/2.5));tw=Ww/C;const tl=Lw/Rr,geo=new T3.BoxGeometry(tw*.93,.14,tl*.93);dalles=[];
  for(let j=0;j<Rr;j++)for(let i=0;i<C;i++){const m=new T3.MeshStandardMaterial({color:0x06060c,roughness:.18,metalness:.5,envMapIntensity:.35,emissive:0xffffff,emissiveMap:TX.cadre,emissiveIntensity:.5}),o=new T3.Mesh(geo,m),x=-Ww/2+tw*(i+.5),z=-Lw/2+tl*(j+.5);
    o.position.set(x,-.07,z);gd.add(o);dalles.push({i,j,x,z,m,etat:'danse',zap:0,zz:0})}sc.add(gd)}
let q=1,dm=.016,qt0=0,cle='';
function cadre(){const w=Math.max(16,Math.round(innerWidth*q)),h=Math.max(16,Math.round(innerHeight*q)),a=innerWidth/innerHeight,k=a.toFixed(3)+'_'+w;
  if(k===cle)return;cle=k;R.setSize(w,h,false);comp.setSize(w,h);bloom.resolution.set(w,h);const ancien=Ww;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  if(ancien!==Ww||!dalles.length){const gel=J.R&&J.R.ph!=='danse';grille();if(gel)for(const t of dalles)t.etat='gele'}
  const hc=$('hud');hc.width=innerWidth;hc.height=innerHeight}

/* ---------- déroulé de la partie (en secondes) ---------- */
const J={vrai:false,t:0,B:0,lv:1,nr:0,sc:0,vs:0,R:null,prochaine:0,dk:'disco',vol:[],trans:null,fin:null,flash:0,fx:1,stats:{statues:0,vert:0},rec:+(LS.getItem('st_rec')||0)};
function partie(vrai){J.vrai=vrai;J.t=0;J.lv=1;J.nr=vrai?(GEOGAME.dep.n-1)*PAR_NIV:0;J.sc=0;J.vs=0;J.R=null;J.trans=null;J.fin=null;J.vol=[];J.stats={statues:0,vert:0};J.debut=vrai?4.5:0;J.prochaine=J.debut+(vrai?1:3);
  J.dk='disco';decor('disco');for(const t of dalles){t.etat='danse';t.zap=0;t.zz=0}if(vrai){say('Tous sur la piste !');SP.joue()}}
function decor(k){J.dk=k;plM.color.setHex(DEC[k].fond);spots.forEach((m,i)=>m.material.color.setHex(DEC[k].pal[i]).multiplyScalar(.5))}
function nouvelle(t){J.nr++;const demo=!J.vrai;
  if(!demo){const nl=1+Math.floor((J.nr-1)/PAR_NIV);if(nl>NBNIV){finPartie(t);return}
    if(nl!==J.lv){J.lv=nl;const nd=ORDRE[(nl-1)%3],sub=nd!==J.dk?'Nouvelle piste : '+DEC[nd].nom+' !':NIVS[nl];J.trans={t:t+.6,titre:'Niveau '+nl,sub,nd};say('Niveau '+nl+'. '+sub)}}
  const lv=demo?2:J.lv,r=Math.random,D=demo?6:J.nr===1?12:Math.round(lv<2?rnd(14,26):rnd(10,24)),zones=demo?J.nr%2===0:lv>=3||(lv===2&&J.nr%2===0),or=zones&&lv>=4&&r()<.35,reach=zones?3.2:1.3,
    SD=demo?3:Math.min(7,3.5+.5*lv),types=['balai'].concat(lv>=2?['retour']:[],lv>=3?['radar','croix']:[]);
  const Rd=J.R={ph:'danse',d0:t,stop:t+D,zones,or,SD,reach,type:demo?['balai','radar'][J.nr%2]:J.nr<=2?'balai':pick(types),pose:pick(POSES),dir:r()*4|0,phi:r()*Math.PI};
  Rd.fige=Rd.stop+reach;Rd.s0=Rd.fige+.6;Rd.s1=Rd.s0+SD;Rd.fin=Rd.s1+2.2;
  if(!demo&&D>=13){const m=t+(J.trans?7:3);if(m+4<Rd.stop)Rd.mv={t:m,e:m+4,s:pick(DANSES)}}
  for(const d of dalles){d.etat='danse';d.zap=0}}
function coupe(Rd){Rd.ph='stop';J.flash=1;J.stats.statues++;const p=Rd.pose;
  Rd.ban={s:'STATUE !',sub:Rd.or?'Tous sur la case d’or !':Rd.zones?'Sur le vert : '+p[0].toLowerCase()+' !':p[0]+' : '+p[1]};
  if(Rd.zones)zones(Rd);else for(const d of dalles)d.etat='gele';
  if(!J.vrai)return;say(Rd.or?'Statue ! Tous sur la case d’or !':Rd.zones?'Statue sur le vert ! '+p[0]+' !':'Statue ! '+p[0]+' !');
  if(sonOn()){const a=ac.currentTime;if(!SP.on)sifflet(a,true);tone('sawtooth',260,a,.5,.09,35);tone('sine',130,a,.5,.12,20);hiss(a,.25,.18,700)}}
function zones(Rd){for(const d of dalles){d.etat='rouge';d.zap=0}const N=dalles.length;
  if(Rd.or){const i0=Math.random()*(C-1)|0,j0=Math.random()*(Rr-1)|0;for(const d of dalles)if(d.i>=i0&&d.i<=i0+1&&d.j>=j0&&d.j<=j0+1)d.etat='or'}
  else{const f=J.lv>=4?.3:J.lv>=3?.4:.5;shuffle(dalles).slice(0,clamp(Math.round(N*f),2,N-2)).forEach(d=>d.etat='sur')}}
function fige(Rd){Rd.ph='fige';J.flash=.5;if(J.vrai&&sonOn()){const a=ac.currentTime;tone('sine',1568,a,.7,.08);tone('triangle',2093,a+.02,.5,.05);tone('sine',3136,a+.04,.4,.02);tone('sawtooth',82,a+.6,Rd.SD,.03);tone('sine',520,a+.6,Rd.SD,.02,1040)}}
function bravo(Rd){Rd.ph='bravo';const v=(Rd.zones?150:100)*(J.vrai?J.lv:1);if(J.vrai){J.sc+=v;if(Rd.zones)J.stats.vert++}
  J.vol.push({s:pick(['Statues parfaites !','Magnifique !','Personne n’a bougé ?','Bravo les statues !']),s2:J.vrai?'+'+v:'',t:J.t,d:1.8});
  for(const d of shuffle(dalles).slice(0,8))eclat(d.x,d.z,'or',6,3);for(const d of dalles)d.etat='danse';
  if(!J.vrai)return;say(pick(['Bravo !','Magnifique !','Parfait !'])+' Et on danse !');if(sonOn()){const a=ac.currentTime;[784,988,1175,1568].forEach((f,i)=>tone('triangle',f,a+i*.07,.3,.14))}}
function finPartie(t){J.R=null;const rec=J.sc>J.rec;if(rec){J.rec=J.sc;LS.setItem('st_rec',J.sc)}J.fin={t,rec};say('Fin de la partie ! Bravo à tous les danseurs. Nouvelle partie dans quelques secondes !');
  if(sonOn()){const a=ac.currentTime;[523,659,784,1047,1319,1568].forEach((f,i)=>tone('triangle',f,a+i*.09,.5,.16))}}
function avance(dt){const t=J.t+=dt;J.B+=dt*2;
  if(J.fin){if(t-J.fin.t>12){partie(true);return}if(Math.random()<dt*7){const x=rnd(-Ww/2+1,Ww/2-1),z=rnd(-Lw/2+1,Lw/2-1);eclat(x,z,pick(['or','rose','glace','vert']),40,4)}return}
  if(!J.R&&t>=J.prochaine)nouvelle(t);const Rd=J.R;if(!Rd)return;
  if(Rd.ph==='danse'){if(Rd.mv&&!Rd.mv.dit&&t>=Rd.mv.t){Rd.mv.dit=1;say(Rd.mv.s)}if(J.vrai&&!Rd.pz&&t>=Rd.stop-.25){Rd.pz=1;SP.pause()}if(t>=Rd.stop)coupe(Rd)}
  else if(Rd.ph==='stop'){if(Rd.zones&&J.vrai&&sonOn()){const k=Math.ceil(Rd.fige-t);if(k!==Rd.bip&&k>0){Rd.bip=k;tone('square',k===1?1760:1320,ac.currentTime,.06,.06)}}if(t>=Rd.fige)fige(Rd)}
  else if(Rd.ph==='fige'&&t>=Rd.s0)Rd.ph='scan';
  else if(Rd.ph==='scan'&&t>=Rd.s1)bravo(Rd);
  else if(Rd.ph==='bravo'){if(J.vrai&&!Rd.jz&&t>=Rd.s1+.9){Rd.jz=1;SP.joue()}if(t>=Rd.fin){J.R=null;J.prochaine=t}}
  J.vs+=(J.sc-J.vs)*Math.min(1,dt*6)}

/* ---------- animation de la piste ---------- */
const cC=new T3.Color(),cB=new T3.Color();
function ou(Rd,t){const out=[];if(Rd&&Rd.ph==='scan'){const u=clamp((t-Rd.s0)/Rd.SD,0,1);
    const lin=(d,v)=>{const dx=[1,-1,0,0][d],dz=[0,0,1,-1][d],ext=(dx?Ww:Lw)+3;return{x:dx*(-ext/2+ext*v),z:dz*(-ext/2+ext*v),dx,dz}};
    if(Rd.type==='balai')out.push(lin(Rd.dir,u));else if(Rd.type==='retour')out.push(u<.5?lin(Rd.dir,u*2):lin(Rd.dir^1,u*2-1));
    else if(Rd.type==='croix')out.push(lin(Rd.dir,u),lin(Rd.dir^1,u));else{const a=Rd.phi+Math.PI*u;out.push({x:0,z:0,dx:Math.cos(a),dz:Math.sin(a),radar:1})}}
  rayons.forEach((g,k)=>{const b=out[k];g.visible=!!b;if(b){g.position.set(b.x,.1,b.z);g.rotation.y=Math.atan2(-b.dx,-b.dz);g.children[2].visible=!b.radar}});return out}
function motif(d,B,mot){const i=d.i,j=d.j,fb=Math.floor(B);
  if(mot===0)return[(i+j+fb)%2?1:.1,(i+j+(fb>>1))%2?0:1];
  if(mot===1){const r=Math.hypot(d.x,d.z)/2.5,v=.5+.5*Math.cos(r*1.6-B*Math.PI);return[v*v*v,((Math.floor(r+B/2)%4)+4)%4]}
  if(mot===2){const u=((i-B*1.5)%C+C)%C;return[Math.max(.1,1-u/1.6),(j+fb)%4]}
  return[hs(i*17+j*5,fb*2+(B%1>.5?1:0),3)>.55?1:.1,Math.floor(hs(i+j*9,fb,1)*4)]}
function maj(dt){const t=J.t,B=J.B,Rd=J.R,ph=Rd?Rd.ph:'danse',D=DEC[J.dk],dans=ph==='danse'||ph==='bravo'&&t>Rd.s1+.6,fin=!!J.fin;
  J.fx+=((dans?1:0)-J.fx)*Math.min(1,dt*(dans?2.5:14));J.flash=Math.max(0,J.flash-dt*2.2);
  const out=ou(Rd,t),mot=Math.floor(B/8)%4,ecoute=MIC.on&&MIC.niv>.04,pulse=ecoute?1+.75*MIC.env:1+.45*Math.exp(-(B%1)*5),bl=ph==='stop'&&(t*4)%1<.5;
  for(const d of dalles){let k,map=TX.cadre;
    if(d.etat==='danse'){const v=motif(d,B,mot);cC.setHex(D.pal[v[1]]);k=(.22+1.2*v[0])*pulse*(.35+.65*J.fx)}
    else if(d.etat==='gele'){cC.setHex(0x6fb8ff);k=.55+.12*Math.sin(t*TAU*.5)}
    else if(d.etat==='sur'){cC.setHex(0x3dff8a);k=ph==='stop'?.95+.25*Math.sin(t*TAU*2):1;map=TX.sur}
    else if(d.etat==='or'){cC.setHex(0xffc43a);k=1.05+.2*Math.sin(t*TAU*2);map=TX.or}
    else{cC.setHex(0xff1f3c);k=bl?1:ph==='stop'?.5:.85;map=TX.raye}
    let h=0;for(const b of out){const e=(d.x-b.x)*b.dx+(d.z-b.z)*b.dz,a=Math.abs(e);h=Math.max(h,clamp(1-a/(tw*.6),0,1));
      if(a<.4&&!d.zap&&ph==='scan'){d.zap=1;if(d.etat==='rouge'){d.zz=1;eclat(d.x,d.z,'rouge',10,3.5);eclat(d.x,d.z,'blanc',4,2.5);if(J.vrai&&sonOn()){const a0=ac.currentTime;tone('square',880,a0,.14,.05,180);hiss(a0,.12,.14,3000)}}
        else eclat(d.x,d.z,d.etat==='sur'?'vert':d.etat==='or'?'or':'glace',3,2)}}
    d.zz=Math.max(0,d.zz-dt*2);if(h)cC.lerp(cB.setHex(0xaef8ff),h*.75);if(d.zz)cC.lerp(cB.setHex(0xffffff),d.zz*.6);if(J.flash)cC.lerp(cB.setHex(0xffffff),J.flash*.7);
    k+=h*.9+d.zz*1.6+J.flash*1.1;if(fin)k*=.6+.4*Math.sin(t*3+d.i+d.j);if(d.m.emissiveMap!==map)d.m.emissiveMap=map;d.m.emissive.copy(cC);d.m.emissiveIntensity=k}
  const f=J.fx;miroirM.opacity=f*(ecoute?.75+.35*MIC.env:1);miroir.visible=f>.02;
  if(f>.02){const P=miroir.geometry.attributes.position,a=P.array,r0=Math.hypot(Ww,Lw)*.55;for(let i=0;i<NM;i++){const r=Math.sqrt(hs(i,1,7))*r0,w=hs(i,2,7)*TAU+B*.12;a[i*3]=Math.cos(w)*r;a[i*3+1]=.12;a[i*3+2]=Math.sin(w)*r*.9}P.needsUpdate=true}
  spots.forEach((m,k)=>{m.visible=f>.02;m.material.opacity=f*(ecoute?.7+.5*MIC.env:1);m.position.x=Math.sin(B*.21*Math.PI+k*2.1)*Ww*.33;m.position.z=Math.cos(B*.17*Math.PI+k*1.3)*Lw*.3});
  majEtincelles(dt)}

/* ---------- textes au sol ---------- */
const hc=$('hud'),h=hc.getContext('2d'),STY={or:['#ff9d00','#fff3c4'],rouge:['#ff1f4a','#ffe0e6'],glace:['#19c8ff','#e6fbff'],vert:['#17e070','#e0ffe9'],rose:['#ff2bd6','#ffe0f8']};
function titre(s,x,y,z,maxW,st){const c=STY[st]||STY.or,police=z=>`900 ${z}px "Arial Black","Segoe UI Black",system-ui,sans-serif`;h.font=police(z);const w=h.measureText(s).width;if(w>maxW){z*=maxW/w;h.font=police(z)}
  h.textAlign='center';h.textBaseline='middle';h.lineJoin='round';h.shadowColor=c[0];h.shadowBlur=z*.5;h.lineWidth=Math.max(2,z*.13);h.strokeStyle=c[0];h.strokeText(s,x,y);h.shadowBlur=z*.18;h.fillStyle=c[1];h.fillText(s,x,y);h.shadowBlur=0}
function petit(s,x,y,z,coul,al='center'){h.font=`700 ${z}px system-ui,"Segoe UI",sans-serif`;h.textAlign=al;h.textBaseline='middle';h.fillStyle=coul;h.shadowColor='#000';h.shadowBlur=6;h.fillText(s,x,y);h.shadowBlur=0}
const mille=n=>Math.round(n).toLocaleString('fr-FR');
function hud(){const W=hc.width,L=hc.height,z0=Math.min(L,W)*.075,t=J.t,Rd=J.R;h.clearRect(0,0,W,L);
  for(const f of J.vol){const a=(t-f.t)/f.d,z=z0*(a<.15?.6+a*2.7:1);h.globalAlpha=clamp((1-a)*3,0,1);titre(f.s,W/2,L*.42-a*L*.05,z,W*.86,'vert');if(f.s2)titre(f.s2,W/2,L*.42-a*L*.05+z*1.1,z*.75,W*.5,'or');h.globalAlpha=1}
  J.vol=J.vol.filter(f=>t-f.t<f.d);
  if(!$('panneau').classList.contains('cache')&&!J.vrai)return;
  if(J.fin){const a=t-J.fin.t;titre('Fin de la partie !',W/2,L*.3,z0*1.3,W*.9,'rose');titre(mille(J.sc)+' points',W/2,L*.45,z0*1.1,W*.8,'or');
    petit(J.stats.statues+' statues tenues  ·  '+J.stats.vert+' sur le vert',W/2,L*.56,z0*.42,'#e9dcff');if(J.fin.rec)titre('Nouveau record !',W/2,L*.66,z0*.75,W*.8,'vert');
    petit('Nouvelle partie dans '+Math.max(0,Math.ceil(12-a))+' s',W/2,L*.8,z0*.38,'#bfb2d6');return}
  const tr=J.trans&&t>J.trans.t-.4&&t<J.trans.t+3;
  if(J.vrai&&t<J.debut){const k=Math.floor(t);titre(k<4?'Tous sur la piste !':String(Math.max(1,J.debut-k)),W/2,L*.5,z0*(k<4?1.1:2.6)*(1.2-.2*Math.min(1,(t%1)*4)),W*.9,'glace')}
  else if(J.vrai&&t<J.debut+1.6)titre('Dansez !',W/2,L*.48,z0*1.6,W*.8,'or');
  if(Rd&&!tr){if(Rd.ph==='danse'){if(Rd.mv&&t>=Rd.mv.t&&t<Rd.mv.e){h.globalAlpha=clamp((Rd.mv.e-t)*2,0,1);titre(Rd.mv.s,W/2,L*.5,z0*.9,W*.9,'glace');h.globalAlpha=1}}
    else if(Rd.ph==='stop'||Rd.ph==='fige'&&t<Rd.fige+.6){const a=t-Rd.stop,k=a<.25?.6+a*1.6:1;titre(Rd.ban.s,W/2,L*.38,z0*1.7*k,W*.9,'rouge');titre(Rd.ban.sub,W/2,L*.38+z0*1.6,z0*.72,W*.92,'or');
      if(Rd.zones&&Rd.ph==='stop')titre(String(Math.max(1,Math.ceil(Rd.fige-t))),W/2,L*.72,z0*1.7,W*.3,'glace')}
    else if(Rd.ph==='fige'||Rd.ph==='scan'){h.globalAlpha=.65+.35*Math.sin(t*6);titre('Ne bougez plus…',W/2,L*.13,z0*.62,W*.7,'glace');h.globalAlpha=1}}
  if(tr){const T=J.trans,a=t-T.t,k=a<0?0:a<.3?a/.3:a>2.6?(3-a)/.4:1;h.globalAlpha=clamp(k,0,1);titre(T.titre,W/2,L*.42,z0*1.6,W*.8,'rose');titre(T.sub,W/2,L*.42+z0*1.5,z0*.7,W*.9,'or');h.globalAlpha=1;if(a>.3&&T.nd&&T.nd!==J.dk)decor(T.nd)}
  else if(J.trans&&t>=J.trans.t+3)J.trans=null;
  if(!J.vrai)return;const top=L*.045;titre(mille(J.vs),W/2,top,z0*.62,W*.3,'or');petit('Niveau '+J.lv,W*.03,top,z0*.34,'#f0e0ff','left');if(J.rec)petit('Record '+mille(J.rec),W*.97,top,z0*.3,'#bfb2d6','right');
  const bas=L-z0*.45,dansant=!Rd||Rd.ph==='danse'||Rd.ph==='bravo';
  if(SP.on&&SP.etat==='aucun')petit('Spotify n’est ouvert nulle part : ouvre l’application et lance ta playlist.',W/2,bas,z0*.32,'#ff8aa0');
  else if(SP.etat==='perdu')petit('Spotify déconnecté : ouvre les réglages pour le reconnecter.',W/2,bas,z0*.32,'#ff8aa0');
  else if(SP.on&&SP.titre&&dansant){h.globalAlpha=.85;petit('♪  '+SP.titre,W/2,bas,z0*.32,'#bdf3ff');h.globalAlpha=1}}

/* ---------- boucle ---------- */
let tp=null,tTitre=0;
function boucle(now){requestAnimationFrame(boucle);const ts=now/1000,dt=Math.min(.05,Math.max(0,ts-(tp??ts)));tp=ts;
  if(dt>0){dm=dm*.97+dt*.03;if(dm>.027&&q>.55&&ts-qt0>3){q-=.15;qt0=ts;dm=.016;cle=''}}
  cadre();MIC.maj(dt);avance(dt);maj(dt);comp.render();hud();
  if(SP.on&&J.vrai&&ts-tTitre>12&&(!J.R||J.R.ph==='danse')){tTitre=ts;SP.morceau()}}

/* ---------- panneau de réglages ---------- */
function majPanneau(){const e=$('spEtat');$('uri').textContent=SP.redir;$('cid').value=SP.cid;
  const txt={ok:['connecté','ok'],aucun:['connecté, mais l’application Spotify n’est ouverte nulle part : ouvre-la sur cet ordinateur ou sur ton téléphone et lance une playlist','ko'],refus:['connexion refusée, réessaie','ko'],perdu:['déconnecté, reconnecte-le','ko'],reseau:['connecté (réseau instable)','ok']}[SP.etat]||(SP.on?['connecté','ok']:['non connecté','']);
  e.textContent=txt[0];e.className='etat '+txt[1];$('spMorceau').textContent=SP.on&&SP.titre?'En cours : '+SP.titre:'';
  $('spCle').hidden=SP.on;$('spBtn').textContent=SP.on?'Reconnecter Spotify':'Connecter Spotify';$('spDeco').hidden=!SP.on;$('spAutre').hidden=!SP.cid;
  $('micEtat').textContent=MIC.on?'micro actif':'';$('micEtat').className='etat ok';$('micBtn').hidden=MIC.on}
$('copier').onclick=()=>{navigator.clipboard?.writeText(SP.redir);$('copier').textContent='Copié !'};
$('spBtn').onclick=()=>SP.connecte(SP.on&&SP.cid?SP.cid:$('cid').value||SP.cid);
$('spDeco').onclick=()=>{SP.deco();majPanneau()};
$('spOubli').onclick=()=>{SP.deco();SP.cid='';LS.removeItem('st_cid');majPanneau()};
$('micBtn').onclick=async()=>{try{await MIC.active()}catch(e){$('micEtat').textContent='micro refusé';$('micEtat').className='etat ko';return}majPanneau()};
$('go').onclick=async()=>{audio();if(!MIC.on&&LS.getItem('st_mic')==='1')MIC.active().catch(()=>{});document.documentElement.requestFullscreen?.().catch(()=>{});$('panneau').classList.add('cache');$('reglages').hidden=false;
  if(!J.vrai)partie(true);if(window.speechSynthesis)speechSynthesis.getVoices()};
$('reglages').onclick=()=>{$('panneau').classList.remove('cache');majPanneau()};
let tCalme=0;addEventListener('mousemove',()=>{document.body.classList.remove('calme');clearTimeout(tCalme);tCalme=setTimeout(()=>document.body.classList.add('calme'),3500)});
addEventListener('resize',()=>{cle=''});

grille();partie(false);majPanneau();SP.retour().then(majPanneau);if(SP.on&&!new URLSearchParams(location.search).get('code'))SP.morceau().then(majPanneau);
requestAnimationFrame(boucle);
GEOGAME.depart(Array.from({length:NBNIV},(_,i)=>i?NIVS[i+1].replace(/ !$/,''):'Dansez, puis statue'),$('go'),1);
/* touches communes : → coupe la musique tout de suite, ou relance une partie depuis l'écran de fin */
GEOGAME.commandes({actif:()=>J.vrai&&(!!J.fin||!J.R||J.R.ph==='danse'),nom:()=>J.fin?'Rejouer':J.R?'Statue !':'Passer',
  suite(){if(J.fin)return partie(true);const R=J.R;J.vol=[];if(!R){J.prochaine=J.t;return}const d=R.stop-J.t-.3;if(d>0)for(const k of['stop','fige','s0','s1','fin'])R[k]-=d}});
addEventListener('keydown',e=>{if(e.key==='Escape')$('reglages').click()});
window.__st={J,SP,MIC,partie,dalles:()=>dalles};
}
