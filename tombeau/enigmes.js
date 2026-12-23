/* Le tombeau du pharaon : les six énigmes, tirées au sort à chaque partie. Aucun affichage ici, seulement les règles.
   Chaque salle distribue des « objets » aux joueurs : E.I = [{ty, o, …}] où o est l'identifiant du téléphone qui le détient.
     ty 'k' : un savoir (indice à raconter)      ty 'b' : un pouvoir (bouton)
     ty 'p' : un piège vu par un seul joueur     ty 'f' : une flèche       ty 's' : un sceau
   Si quelqu'un s'en va, ses objets passent aux autres (partage) ; un retardataire en reçoit : la salle reste toujours faisable.
   Une salle appelle env.bien(), env.faute(secondes, texte), env.gagne() ; l'écran s'occupe du reste. */
'use strict';
const TOMBEAU=(()=>{
const rnd=(a,b)=>a+Math.random()*(b-a),ent=(a,b)=>Math.floor(rnd(a,b+1)),un=L=>L[Math.floor(Math.random()*L.length)];
const melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}return L};
const maj=s=>s[0].toUpperCase()+s.slice(1),G=h=>String.fromCodePoint(h);
/* répartit L entre les joueurs, à tour de rôle, en commençant au décalage d */
const donne=(L,ids,d=0)=>{L.forEach((x,i)=>{x.o=ids[(i+d)%ids.length]});return L};

const SIGNES=[[0x132F9,'la croix de vie'],[0x13080,'l’œil d’Horus'],[0x131A3,'le scarabée'],[0x131F3,'le soleil'],[0x13197,'le cobra'],[0x13153,'la chouette'],[0x130E0,'le chat'],[0x1318A,'le crocodile'],
  [0x130F0,'l’éléphant'],[0x132BD,'le pilier'],[0x1339F,'la coupe'],[0x13274,'la pyramide'],[0x1319F,'le poisson'],[0x131A4,'l’abeille'],[0x130ED,'le lion'],[0x130F1,'la girafe'],[0x130FB,'le babouin'],[0x1315F,'l’ibis']].map(([h,n])=>({g:G(h),n}));

/* ---------- salle 1 : l'ordre des dalles ---------- */
const permutations=n=>{const R=[],f=(a,r)=>{if(!r.length)R.push(a);r.forEach((x,i)=>f([...a,x],[...r.slice(0,i),...r.slice(i+1)]))};f([],[...Array(n).keys()]);return R};
function indicesOrdre(S,ordre,n,dif){const N=S.length,pos=[];ordre.forEach((s,i)=>pos[s]=i);const L=[],nom=i=>S[i].n+' '+S[i].g,add=(w,t,f)=>L.push({w,t,f});
  for(let a=0;a<N;a++){const p=pos[a];
    if(p>0&&p<N-1)add(1,maj(nom(a))+' n’est ni en premier ni en dernier.',q=>q[a]>0&&q[a]<N-1);
    if(p===0||p===N-1)add(dif?1:2,maj(nom(a))+' est tout au bout : en premier ou en dernier.',q=>q[a]===0||q[a]===N-1);
    if(p===N-1&&dif<2)add(1,maj(nom(a))+' se touche en dernier.',q=>q[a]===N-1);
    for(let b=0;b<N;b++){if(a===b)continue;const e=pos[b]-p;
      if(e===1)add(dif===2?1:3,maj(nom(b))+' vient juste après '+nom(a)+'.',q=>q[b]-q[a]===1);
      if(e>1)add(1.2,maj(nom(a))+' passe avant '+nom(b)+'.',q=>q[a]<q[b]);
      if(a<b&&Math.abs(e)===2)add(1.6,'Il y a une seule dalle entre '+nom(a)+' et '+nom(b)+'.',q=>Math.abs(q[a]-q[b])===2);
      if(a<b&&Math.abs(e)>1)add(.5,maj(nom(a))+' et '+nom(b)+' ne se suivent pas.',q=>Math.abs(q[a]-q[b])!==1);
      if(a<b&&Math.abs(e)===1&&dif)add(1.6,maj(nom(a))+' et '+nom(b)+' se suivent, mais dans quel sens ?',q=>Math.abs(q[a]-q[b])===1)}}
  const M=L.map(x=>[Math.random()**(1/x.w),x]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  let R=permutations(N),pris=[];for(const x of M){const r=R.filter(x.f);if(r.length<R.length){pris.push(x);R=r}if(R.length===1)break}
  /* on retire les indices inutiles, puis on en rajoute pour que chacun ait quelque chose à dire */
  const T=permutations(N);for(const x of melange(pris)){const P=pris.filter(y=>y!==x);if(T.filter(q=>P.every(y=>y.f(q))).length===1)pris=P}
  for(const x of M){if(pris.length>=n)break;if(!pris.includes(x))pris.push(x)}
  return melange(pris)}
const ORDRE={cle:'ordre',nom:'La porte aux signes',but:'Touchez les dalles dans le bon ordre',regle:'Racontez-vous vos indices, puis touchez vos dalles dans le bon ordre.',
  prep(ids,dif){const N=5+dif,S=melange(SIGNES).slice(0,N),ordre=melange([...Array(N).keys()]);
    const k=indicesOrdre(S,ordre,ids.length,dif).map(x=>({ty:'k',t:x.t}));
    return{S,ordre,fait:0,aide:-1,I:[...donne(melange(S.map((s,i)=>({ty:'b',i}))),ids),...donne(k,ids,S.length)]}},
  vue(E,L){return[['Ce que tu sais',L.k.map(x=>({k:'t',t:x.t}))],['Tes dalles',L.b.map(x=>({k:'b',v:x.i,g:E.S[x.i].g,l:maj(E.S[x.i].n),s:E.ordre.indexOf(x.i)<E.fait?2:0}))]]},
  action(E,p,t,v,env){if(t!=='b'||!E.S[v])return;const r=E.ordre.indexOf(v);if(r<E.fait)return;
    if(r===E.fait){E.fait++;E.aide=-1;env.bien();if(E.fait===E.S.length)env.gagne()}else{E.fait=0;E.aide=-1;env.faute(15,'Mauvaise dalle : '+E.S[v].n+' ! Tout l’ordre est à refaire.')}},
  aider(E){E.aide=E.ordre[E.fait];return'Le Sphinx éclaire la prochaine dalle : '+E.S[E.aide].n+'.'}};

/* ---------- salle 2 : le couloir des dalles piégées ---------- */
/* directions : 0 soleil (haut de l'image), 1 œil (droite), 2 lune (bas), 3 crocodile (gauche) */
const MURS=[[0x131F3,'le Soleil'],[0x13080,'l’Œil'],[0x131F9,'la Lune'],[0x1318A,'le Crocodile']].map(([h,n])=>({g:G(h),n})),DX=[0,1,0,-1],DY=[-1,0,1,0];
function couloir(N,dens){for(;;){const dep=[ent(0,N-1),N-1],arr=[ent(0,N-1),0],sur=new Set(),K=(x,y)=>y*N+x;
    let[x,y]=dep,d=0,n=0;sur.add(K(x,y));while((x!==arr[0]||y!==arr[1])&&n++<200){if(Math.random()<.45)d=un([0,1,1,3,3,2]);const X=x+DX[d],Y=y+DY[d];if(X<0||Y<0||X>=N||Y>=N){d=un([0,1,3]);continue}x=X;y=Y;sur.add(K(x,y))}
    if(x!==arr[0]||y!==arr[1]||sur.size>N*N*.6)continue;
    const P=new Set();for(let i=0;i<N*N;i++)if(!sur.has(i)&&Math.random()<dens)P.add(i);
    const l=chemin(N,P,K(...dep),K(...arr));if(!l||l.length<N+3||P.size<N*N*.3)continue;return{dep:K(...dep),arr:K(...arr),P}}}
function chemin(N,P,a,b){const V=new Map([[a,-1]]),F=[a];while(F.length){const c=F.shift();if(c===b){const L=[];for(let q=b;q!==-1;q=V.get(q))L.unshift(q);return L}
    for(let d=0;d<4;d++){const x=c%N+DX[d],y=(c/N|0)+DY[d],k=y*N+x;if(x<0||y<0||x>=N||y>=N||P.has(k)||V.has(k))continue;V.set(k,c);F.push(k)}}return null}
const PIEGES={cle:'pieges',nom:'Le couloir des pièges',but:'Guidez le scarabée d’or jusqu’à la lumière',regle:'Chacun ne voit que quelques pièges et n’a que ses flèches. Prévenez les autres !',
  prep(ids,dif){const N=5+dif,c=couloir(N,.72);return{N,...c,pos:c.dep,trous:[],vus:[],t:-9,de:c.dep,I:[...donne(melange([...c.P].map(i=>({ty:'p',i}))),ids),...donne(melange([0,1,2,3].map(d=>({ty:'f',d}))),ids)]}},
  vue(E,L){return[['Les pièges que tu es seul à voir',[{k:'g',n:E.N,p:[...new Set([...L.p.map(x=>x.i),...E.vus])],o:E.trous,s:E.pos,e:E.arr,m:MURS.map(m=>m.g)}]],['Tes flèches',L.f.map(x=>({k:'b',v:x.d,g:MURS[x.d].g,l:'Vers '+MURS[x.d].n,s:0}))]]},
  action(E,p,t,v,env){if(t!=='b'||!(v>=0&&v<4)||env.T-E.t<.45)return;const x=E.pos%E.N+DX[v],y=(E.pos/E.N|0)+DY[v];if(x<0||y<0||x>=E.N||y>=E.N)return;const k=y*E.N+x;if(E.trous.includes(k))return;
    E.de=E.pos;E.t=env.T;if(E.P.has(k)){E.trous.push(k);E.pos=E.dep;E.chute=k;env.faute(15,'Une dalle piégée ! Le scarabée repart et les flèches changent de main.');
      const F=E.I.filter(i=>i.ty==='f'),ids=env.ids;F.forEach(f=>{f.o=ids[(ids.indexOf(f.o)+1)%ids.length]})}
    else{E.pos=k;env.pas();if(k===E.arr)env.gagne()}},
  aider(E){const l=chemin(E.N,E.P,E.pos,E.arr)||[],pr=new Set();for(const c of l.slice(0,5))for(let d=0;d<4;d++){const x=c%E.N+DX[d],y=(c/E.N|0)+DY[d],k=y*E.N+x;if(x>=0&&y>=0&&x<E.N&&y<E.N&&E.P.has(k)&&!E.vus.includes(k)&&!E.trous.includes(k))pr.add(k)}
    const n=[...pr].slice(0,3);E.vus.push(...n);return n.length?'Le Sphinx marque '+(n.length>1?n.length+' pièges':'un piège')+' au sol.':'Le Sphinx dit : la voie est libre tout près.'}};

/* ---------- salle 3 : la balance d'Anubis ---------- */
const nombre=n=>G(0x13386).repeat(n/10|0)+' '+G(0x133FA).repeat(n%10);
const BALANCE={cle:'balance',nom:'La balance d’Anubis',but:'Le plateau doit peser autant que le cœur',regle:'Chacun connaît le poids d’amulettes que d’autres peuvent poser. Égalez le cœur !',
  prep(ids,dif){const N=Math.max(6,Math.min(12,ids.length)),S=melange(SIGNES).slice(0,N),max=[9,14,19][dif];let w,c;
    do{w=S.map(()=>ent(1,max));c=melange([...Array(N).keys()]).slice(0,Math.round(N/2)).reduce((s,i)=>s+w[i],0)}while(new Set(w).size<Math.min(5,N-1)||c>79||c<8);
    const b=donne(melange(S.map((s,i)=>({ty:'b',i}))),ids);return{S,w,cible:c,mis:[],tEg:0,I:[...b,...donne(b.map(x=>({ty:'k',i:x.i})),ids,1)]}},
  somme:E=>E.mis.reduce((s,i)=>s+E.w[i],0),
  vue(E,L){return[['Ce que tu sais',L.k.map(x=>({k:'n',g:E.S[x.i].g,l:maj(E.S[x.i].n)+' pèse',v:nombre(E.w[x.i])}))],['Tes amulettes',L.b.map(x=>({k:'b',v:x.i,g:E.S[x.i].g,l:maj(E.S[x.i].n),s:E.mis.includes(x.i)?1:0,q:E.mis.includes(x.i)?'Sur le plateau':'Poser'}))]]},
  action(E,p,t,v,env){if(t!=='b'||!E.S[v])return;const i=E.mis.indexOf(v);if(i<0)E.mis.push(v);else E.mis.splice(i,1);E.tEg=0;env.pose()},
  tic(E,dt,env){if(E.mis.length&&this.somme(E)===E.cible){E.tEg+=dt;if(E.tEg>2.4)env.gagne()}else E.tEg=0},
  aider(E){/* une combinaison juste, la plus proche de ce qui est posé */let m=null,md=99;for(let b=1;b<1<<E.S.length;b++){let s=0,d=0;for(let i=0;i<E.S.length;i++){const q=b>>i&1;if(q)s+=E.w[i];if(q!==+E.mis.includes(i))d++}if(s===E.cible&&d<md){md=d;m=b}}
    for(let i=0;i<E.S.length;i++)if((m>>i&1)!==+E.mis.includes(i)){E.aide=i;return'Le Sphinx souffle : '+E.S[i].n+(m>>i&1?' doit aller sur le plateau.':' est de trop.')}return'Le Sphinx se tait : c’est presque ouvert.'}};

/* ---------- salle 4 : les miroirs de Râ ---------- */
const JOYAUX=[['le rubis',0xff2038],['l’émeraude',0x18e070],['le saphir',0x2a6cff],['l’ambre',0xffa012]].map(([n,c])=>({n,c}));
/* état d'un miroir : 0 = « / », 1 = « \ » ; la lumière va de d à d' */
const reflet=(d,e)=>e?[3,2,1,0][d]:[1,0,3,2][d];
function trace(N,ent,mir,etat){let[x,y,d]=ent,P=[[x,y]],n=0;x+=DX[d];y+=DY[d];while(x>=0&&y>=0&&x<N&&y<N&&n++<200){const m=mir.get(y*N+x);if(m!==undefined){P.push([x,y]);d=reflet(d,etat[m])}x+=DX[d];y+=DY[d]}P.push([x,y]);return{P,fin:[x,y]}}
function sorties(N,ent,mir){const R=new Map(),f=(x,y,d,e,n)=>{for(;;){x+=DX[d];y+=DY[d];if(x<0||y<0||x>=N||y>=N){const k=x+','+y;if(!R.has(k)||R.get(k).n>n)R.set(k,{x,y,n});return}
      const m=mir.get(y*N+x);if(m===undefined)continue;if(e[m]!==undefined){d=reflet(d,e[m]);n++;if(n>40)return;continue}for(const s of[0,1])f(x,y,reflet(d,s),{...e,[m]:s},n+1);return}};f(ent[0],ent[1],ent[2],{},0);return[...R.values()]}
const MIROIRS={cle:'miroirs',nom:'Les miroirs de Râ',but:'Envoyez le rayon sur le bon joyau',regle:'Trois joyaux sont maudits. Tournez vos miroirs pour éclairer le quatrième.',
  prep(ids,dif){const N=5+(dif>1?1:0),M=Math.max(7+dif,Math.min(9,ids.length));for(;;){const q=ent(0,N-1),w=ent(0,3),e=w===0?[q,-1,2]:w===1?[N,q,3]:w===2?[q,N,0]:[-1,q,1];
      const mir=new Map(melange([...Array(N*N).keys()]).slice(0,M).map((k,i)=>[k,i])),T=sorties(N,e,mir).filter(s=>!(s.x===e[0]&&s.y===e[1])),bons=T.filter(s=>s.n>=3+(dif>0?1:0));if(!bons.length||T.length<5)continue;
      const v=un(bons),J=[v];for(const s of melange(T))if(J.length<4&&J.every(j=>Math.hypot(j.x-s.x,j.y-s.y)>1.5))J.push(s);if(J.length<4)continue;
      let etat,n=0;do{etat=[...Array(M)].map(()=>ent(0,1))}while(++n<50&&J.some(j=>{const f=trace(N,e,mir,etat).fin;return f[0]===j.x&&f[1]===j.y}));if(n>=50)continue;
      const c=melange([0,1,2,3]),S=melange(SIGNES.filter(s=>!['le soleil','le crocodile'].includes(s.n))).slice(0,M);
      const mm=donne(melange([...mir.values()].map(i=>({ty:'b',i}))),ids),k=donne(melange([1,2,3].map(i=>({ty:'k',i}))),ids,M);
      return{N,ent:e,mir,etat,S,J:J.map((s,i)=>({x:s.x,y:s.y,c:c[i],vrai:!i,mort:false})),sur:-1,tSur:0,aide:false,I:[...mm,...k]}}},
  rayon:E=>trace(E.N,E.ent,E.mir,E.etat),
  vue(E,L){return[['Ce que tu sais',L.k.map(x=>({k:'j',c:JOYAUX[E.J[x.i].c].c,t:'Joyau maudit : '+JOYAUX[E.J[x.i].c].n+'. La lumière ne doit surtout pas le toucher !'}))],['Tes miroirs',L.b.map(x=>({k:'b',v:x.i,g:E.S[x.i].g,l:maj(E.S[x.i].n),q:'Tourner',s:0}))]]},
  action(E,p,t,v,env){if(t!=='b'||E.etat[v]===undefined)return;E.etat[v]^=1;E.tSur=0;env.pose()},
  tic(E,dt,env){const f=this.rayon(E).fin,i=E.J.findIndex(j=>!j.mort&&j.x===f[0]&&j.y===f[1]);if(i!==E.sur){E.sur=i;E.tSur=0}if(i<0)return;E.tSur+=dt;
    if(E.J[i].vrai){if(E.tSur>1.8)env.gagne()}else if(E.tSur>1.5){E.J[i].mort=true;env.faute(20,'Joyau maudit : '+JOYAUX[E.J[i].c].n+' explose !')}},
  aider(E){E.aide=true;const v=E.J[0];return'Le Sphinx désigne le bon joyau : '+JOYAUX[v.c].n+'.'}};

/* ---------- salle 5 : le mur des sceaux ---------- */
const FAMILLES=[[0x1313F,0x13143,0x13146,0x1314C,0x13150,0x13153,0x13156,0x1315D,0x1315F,0x13160,0x13163,0x13166,0x1316C,0x1316D,0x13170,0x13171,0x13172,0x13177,0x1317A,0x1317B,0x13159],
  [0x13001,0x13002,0x13006,0x13008,0x1300A,0x1300D,0x13010,0x13014,0x13017,0x13019,0x1301C,0x1301E,0x13021,0x13025,0x1302B,0x13031,0x13036,0x13040,0x13047,0x1304C],
  [0x130D2,0x130D8,0x130DD,0x130E0,0x130E5,0x130E7,0x130E9,0x130EC,0x130ED,0x130F0,0x130F1,0x130F2,0x130F7,0x130FA,0x130FB,0x130FC,0x13103,0x13106],
  [0x13188,0x1318A,0x13190,0x13191,0x13192,0x13193,0x13194,0x13195,0x13197,0x13199,0x1319B,0x1319E,0x1319F,0x131A2,0x131A3,0x131A4],
  [0x1304E,0x1304F,0x13050,0x13051,0x13052,0x13054,0x13055,0x13056,0x13057,0x13058,0x13059,0x1305A,0x1305B,0x1305C]].map(L=>L.map(G));
const SCEAUX={cle:'sceaux',nom:'Le mur des sceaux',but:'Trouvez chaque sceau demandé',regle:'Décrivez votre sceau sans montrer l’écran : un autre joueur doit le toucher.',
  prep(ids,dif){const n=ids.length,par=n>=9?5:n>=5?6:n>1?8:9,T=par*n,F=melange(FAMILLES),L=[];/* on remplit famille par famille : les sceaux qui se ressemblent sont en jeu en même temps */
    for(const f of F)for(const g of melange(f))if(L.length<T)L.push(g);
    const E={total:Math.max(6,Math.min(14,n+4))+(dif-1)*(n>2?2:1),trouve:[],w:{},I:donne(melange(L).map(g=>({ty:'s',g})),ids)};this.demande(E,ids);return E},
  /* chaque joueur présent cherche un sceau détenu par un autre */
  demande(E,ids){for(const i of Object.keys(E.w))if(!ids.includes(i))delete E.w[i];
    for(const i of melange(ids)){const x=E.w[i];if(x&&(ids.length<2||!E.I.some(s=>s.g===x&&s.o===i)||E.I.some(s=>s.g===x&&s.o!==i)))continue;delete E.w[i];const act=Object.values(E.w);if(E.trouve.length+act.length>=E.total)continue;
      const L=E.I.filter(s=>(ids.length<2||s.o!==i)&&!E.trouve.some(t=>t.g===s.g)&&!act.includes(s.g));if(L.length){/* de préférence chez quelqu'un qui n'est pas déjà sollicité */const nb=o=>act.filter(g=>E.I.some(s=>s.g===g&&s.o===o)).length,min=Math.min(...L.map(s=>nb(s.o)));E.w[i]=un(L.filter(s=>nb(s.o)===min)).g}}},
  vue(E,L,id){const w=E.w[id];return[[w?'Décris ce sceau aux autres':'Écoute les autres',[w?{k:'w',g:w}:{k:'t',t:'Tu n’as plus rien à demander : aide à trouver les derniers sceaux.'}]],['Tes sceaux',[{k:'s',L:L.s.map(s=>s.g),f:L.s.filter(s=>E.trouve.some(t=>t.g===s.g)).map(s=>s.g)}]]]},
  action(E,p,t,v,env){if(t!=='s'||typeof v!=='string'||E.trouve.some(x=>x.g===v)||!E.I.some(s=>s.g===v))return;const d=Object.keys(E.w).find(i=>E.w[i]===v);
    if(d===undefined)return env.faute(8,'Personne ne cherche ce sceau-là !');E.trouve.push({g:v,o:p.id,d});delete E.w[d];env.bien();if(E.trouve.length>=E.total)return env.gagne();this.demande(E,env.ids)},
  tic(E,dt,env){this.demande(E,env.ids)},
  aider(E){const g=un(Object.values(E.w));E.aide=g;return g?'Le Sphinx grave dans la pierre un des sceaux demandés : qui l’a ?':''}};

/* ---------- salle 6 : le nom du pharaon, puis l'ouverture ---------- */
const ALPHABET={A:0x1313F,B:0x130C0,D:0x130A7,E:0x1309D,F:0x13191,G:0x133BC,H:0x13254,I:0x131CB,K:0x133A1,L:0x130ED,M:0x13153,N:0x13216,O:0x1336F,P:0x132AA,R:0x1308B,S:0x132F4,T:0x133CF,U:0x13171,Y:0x131CC};
const NOMS=[['RAMSES','RAMOLI','KHEOPS','MOMIDOU','KHEFREN','RAPLAPLA'],['RATATOUS','SETOUBON','KHEPASMAL','HORUSTINE','MOMIFLOR','THOUTANBUS'],['OSIRIGOLO','KLEOPATRA','THOUTAFON','ANUBISTRO','NEFERTITOU','SPHINGTIE']];
const NOM={cle:'nom',nom:'Le nom du pharaon',but:'Écrivez le nom gravé dans le cartouche',regle:'Chacun lit quelques signes, mais les lettres sont chez les autres. Écrivez le nom !',
  prep(ids,dif){const nom=un(NOMS[dif]),D=[...new Set(nom)],plus=melange(Object.keys(ALPHABET).filter(l=>!D.includes(l))).slice(0,Math.max(2,ids.length-D.length)),L=melange([...D,...plus]).slice(0);
    const b=donne(L.map(l=>({ty:'b',l})),ids);return{nom,G:[...nom].map(l=>G(ALPHABET[l])),fait:0,souffle:false,tient:{},lache:{},t1:0,ecart:0,I:[...b,...donne(b.map(x=>({ty:'k',l:x.l})),ids,1)]}},
  vue(E,L,id){if(E.souffle)return[['Tous ensemble',[{k:'h',s:E.pret?2:E.tient[id]?1:0}]]];
    return[['Les signes que tu sais lire',[{k:'a',L:L.k.map(x=>[G(ALPHABET[x.l]),x.l])}]],['Tes lettres',[{k:'l',L:L.b.map(x=>x.l)}]]]},
  action(E,p,t,v,env,quand){if(!E.souffle){if(t!=='l'||!ALPHABET[v])return;if(E.nom[E.fait]===v){E.fait++;E.aide=null;env.bien();if(E.fait===E.nom.length){E.souffle=true;env.souffle()}}else env.faute(8,'« '+v+' » n’est pas la bonne lettre.');return}
    if(t==='h1'){E.tient[p.id]=true;delete E.lache[p.id];env.pose()}
    else if(t==='h0'&&E.tient[p.id]){delete E.tient[p.id];if(E.pret){E.lache[p.id]=quand;if(!E.t1)E.t1=env.T}}},
  tic(E,dt,env){if(!E.souffle)return;const ids=env.ids;for(const i of Object.keys(E.tient))if(!ids.includes(i))delete E.tient[i];
    if(!E.pret){if(ids.length&&ids.every(i=>E.tient[i])){E.pret=true;E.lache={};E.t1=0;env.pret()}return}
    if(!E.t1)return;const L=ids.filter(i=>E.lache[i]!==undefined).map(i=>E.lache[i]),fini=ids.every(i=>E.lache[i]!==undefined);
    if(fini){const e=Math.max(...L)-Math.min(...L);E.pret=false;E.t1=0;E.lache={};if(e<=[1.1,.8,.6][env.dif])env.gagne();else env.rate('Pas ensemble : '+e.toFixed(1).replace('.',',')+' s d’écart. Reposez tous le doigt et comptez à voix haute !')}
    else if(env.T-E.t1>2.5){E.pret=false;E.t1=0;E.lache={};env.rate('Quelqu’un n’a pas lâché. Reposez tous le doigt et recommencez !')}},
  aider(E){if(E.souffle)return'Le Sphinx dit : choisissez un chef qui compte « trois, deux, un, lâchez ! »';E.aide=E.nom[E.fait];return'Le Sphinx lit le prochain signe : c’est « '+E.aide+' ».'}};

const SALLES=[ORDRE,PIEGES,BALANCE,MIROIRS,SCEAUX,NOM];

/* les objets du joueur id, rangés par sorte */
function possede(E,id){const L={k:[],b:[],p:[],f:[],s:[]};for(const x of E.I)if(x.o===id)L[x.ty].push(x);return L}
/* remet les objets des absents aux présents, et donne quelque chose à qui n'a rien */
function partage(E,ids){if(!ids.length)return false;let ch=false;const nb=(ty,o)=>E.I.reduce((n,x)=>n+(x.ty===ty&&x.o===o),0);
  for(const x of E.I)if(!ids.includes(x.o)){x.o=[...ids].sort((a,b)=>nb(x.ty,a)-nb(x.ty,b))[0];ch=true}
  for(const id of ids)for(const ty of['k','b','p','f','s']){const T=E.I.filter(x=>x.ty===ty);if(!T.length||T.some(x=>x.o===id))continue;
    const riche=[...ids].sort((a,b)=>nb(ty,b)-nb(ty,a))[0];if(nb(ty,riche)>1){T.find(x=>x.o===riche).o=id;ch=true}else if(!E.I.some(x=>x.o===id)){E.I.push({...un(T),o:id});ch=true}}
  return ch}
return{SALLES,SIGNES,MURS,JOYAUX,ALPHABET,G,nombre,possede,partage,chemin,trace,melange,maj}})();
if(typeof module!=='undefined')module.exports=TOMBEAU;
