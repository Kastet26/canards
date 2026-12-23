// Les règles sans téléphone : points, joker, dernier passage double, secret gardé, retardataire, fuite du suspect, sondage, relance. Site 8800, relais 8899.
import{createRequire}from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const b=await chromium.launch(),p=await b.newPage({viewport:{width:640,height:360}});let ko=0,n=0;p.on('pageerror',e=>{ko++;console.log('ERREUR',e.message)});const ok=(t,v,d='')=>{n++;if(!v){ko++;console.log('RATÉ :',t,d)}else console.log('ok :',t)};
await p.goto('http://127.0.0.1:8800/mensonge/?ecran=mur&relais=ws://127.0.0.1:8899');
await p.evaluate(()=>{__ecran.manuel(true);window.LU=[];const c=mqtt.connect('ws://127.0.0.1:8899');c.on('connect',()=>c.subscribe(SUJET+__ecran.code+'/#'));c.on('message',(t,m)=>{const q=JSON.parse(m);if(t.endsWith('/e')||t.includes('/r/'))LU.push([t.slice(SUJET.length+4),q])});
  let k=0;window.va=(i,m={},c='a')=>{const q=__ecran.J.get('faux'+i);__ecran.recoit('x/'+c+'/x',{id:'faux'+i,n:'Joueur'+i,c:i,s:q?q.du:'',k:'k'+(k++),...m})};window.tous=(N)=>{for(let i=0;i<N;i++)va(i,{},'j')};window.no=id=>+id.slice(4)});
const ev=(f,a)=>p.evaluate(f,a),ph=()=>ev(()=>__ecran.ph),att=ms=>p.waitForTimeout(ms),avance=async s=>{await ev(s=>{__ecran.avance(s);const L=[...__ecran.J.keys()];for(const id of L)__ecran.recoit('x/j/x',{id,n:__ecran.J.get(id).brut,s:__ecran.J.get(id).du})},s);await att(260)};
await att(500);
await ev(()=>{va(0,{},'j');va(0,{t:'go'})});await att(200);ok('seul, la partie ne démarre pas',await ph()==='attente');
await ev(()=>{tous(5);va(1,{t:'go'})});await avance(3.1);ok('départ 3 s après « On commence »',await ph()==='dossier');
ok('trois sujets différents par joueur',await ev(()=>[...__ecran.J.values()].every(q=>new Set(q.opts).size===3&&q.opts.every(i=>!SUJETS[i].a))));
const o=await ev(()=>{const q=__ecran.J.get('faux0'),a=[...q.opts];va(0,{t:'sujets'});const b=[...q.opts];va(0,{t:'sujets'});va(0,{t:'sujets'});return[a.join()!==b.join(),q.tir]});ok('d’autres sujets, deux fois au plus',o[0]&&o[1]===2,JSON.stringify(o));
ok('on ne scelle pas un sujet qu’on n’a pas reçu',await ev(()=>{const q=__ecran.J.get('faux0'),i=SUJETS.findIndex((s,i)=>!q.opts.includes(i));va(0,{t:'scelle',i,v:1});return q.dos===null}));
await ev(()=>{for(let i=0;i<5;i++)va(i,{t:'scelle',i:__ecran.J.get('faux'+i).opts[0],v:i%2})});await avance(2.2);await att(1600);ok('tout le monde a scellé : on enchaîne tout de suite',await ph()==='appel');
// secret
await att(200);ok('le message commun ne dit jamais qui ment',await ev(()=>{const id=__ecran.ma.id;return LU.filter(l=>l[0]==='/e').every(l=>!('v'in l[1])&&l[1].ver==null&&l[1].jo.every(j=>j.length===8&&(j[6]===0||j[6]===1)))}));
ok('chacun ne reçoit que son dossier',await ev(()=>LU.filter(l=>l[1].sec).every(l=>l[0].startsWith('/r/faux'))));
await ev(()=>__ecran.recoit('x/d/x',{id:__ecran.ma.id,p:1,h:.2,s:[1,2]}));await avance(3.4);ok('le pouce posé lance le récit',await ph()==='recit');
const s=await ev(()=>{const a=__ecran.salle,L=[0,1,2,3,4].filter(i=>'faux'+i!==__ecran.ma.id);for(const i of L)va(i,{r:1},'d');const x=__ecran.salle;for(const i of L)va(i,{r:1},'d');return[a,x,__ecran.salle]});ok('la salle pousse l’aiguille, sans mitraillage',s[1]>s[0]&&Math.abs(s[2]-s[1])<.05,s.join());
ok('un autre que le suspect ne peut pas finir le récit',await ev(()=>{const i=[0,1,2,3,4].find(i=>'faux'+i!==__ecran.ma.id);va(i,{t:'fini'});return __ecran.ph==='recit'}));
await avance(5);await ev(()=>va(no(__ecran.ma.id),{t:'fini'}));ok('« J’ai fini » passe aux questions',await ph()==='choixq');
await ev(()=>va(no(__ecran.ma.inter),{t:'demande',i:__ecran.ma.props[1]}));ok('la question choisie s’affiche',await ev(()=>__ecran.ph==='reponse'&&__ecran.ma.q===__ecran.ma.props[1]));
await avance(14.2);ok('réponse minutée, deuxième question',await ph()==='choixq');const i1=await ev(()=>__ecran.ma.qi);await avance(8.2);ok('sans choix, la machine pose la question',await ev(()=>__ecran.ph==='reponse'&&__ecran.ma.q!==null)&&i1===1);await avance(14.2);ok('puis le vote',await ph()==='vote');
// vote : deux justes (dont un sûr), deux faux (dont un sûr)
const r=await ev(()=>{const m=__ecran.ma,L=[0,1,2,3,4].filter(i=>'faux'+i!==m.id);va(no(m.id),{t:'vote',v:1});const refus=!m.votes.has(m.id);va(L[0],{t:'vote',v:1-m.v});va(L[0],{t:'vote',v:m.v});va(L[1],{t:'vote',v:m.v,sur:1});va(L[2],{t:'vote',v:1-m.v});va(L[3],{t:'vote',v:1-m.v,sur:1});window.G=[m.id,...L.map(i=>'faux'+i)];return refus});ok('le suspect ne vote pas',r);
await avance(2.1);await att(900);ok('tous ont voté : verdict',await ph()==='verdict');ok('la réponse n’est pas encore partie',await ev(()=>LU.filter(l=>l[0]==='/e'&&l[1].ph==='verdict').every(l=>l[1].ver===null)));
await avance(9.6);await att(200);const g=await ev(()=>G.map(id=>__ecran.J.get(id).gain));ok('points : suspect 3, juste 1, juste sûr 2, faux 0 et 0',g.join()==='3,1,2,0,0',g.join());ok('joker consommé',await ev(()=>!__ecran.J.get(G[2]).joker&&__ecran.J.get(G[1]).joker));
await avance(2.7);await ev(()=>{for(let i=0;i<5;i++)va(i,{t:'suite'})});await att(300);ok('« Suivant » de tous : on n’attend pas',await ph()==='appel',await ph());
// retardataire
await ev(()=>va(7,{},'j'));await att(150);ok('le retardataire reçoit un dossier et passe à la fin',await ev(()=>__ecran.J.get('faux7').opts.length===3&&__ecran.ordre.at(-1)==='faux7'));
// fuite du suspect
const f=await ev(()=>{const id=__ecran.ma.id;__ecran.J.delete(id);return id});await avance(4);ok('suspect parti : on passe au suivant',await ev(f=>__ecran.ma?.id!==f,f)&&['appel','sond1'].includes(await ph()),await ph());
// jusqu'à la fin en passant tout
const vu=new Set();let dbl=null;for(let i=0;i<120;i++){const q=await ph();vu.add(q);if(q==='podium')break;if(q==='sond1')await ev(()=>{for(const id of __ecran.J.keys())va(no(id),{t:'oui',v:1})});if(q==='sond2')await ev(()=>{for(const id of __ecran.J.keys())va(no(id),{t:'combien',nb:__ecran.so.n})});if(q==='vote')dbl=await ev(()=>__ecran.ma.dbl);if(q==='sond3'){await avance(3.3);ok('sondage exact : 2 points chacun',await ev(()=>[...__ecran.J.values()].every(q=>q.gain===2)))}await ev(()=>__ecran.passe());await att(30)}
ok('un sondage a eu lieu',vu.has('sond3'));ok('le dernier suspect compte double',dbl===true);ok('la partie finit par le rapport',await ph()==='podium');ok('chacun est passé une fois',await ev(()=>__ecran.classe.every(q=>q.passes===1)),await ev(()=>__ecran.classe.map(q=>q.n+q.passes).join()));
await avance(3.2);await ev(()=>va(no([...__ecran.J.keys()][0]),{t:'rejoue'}));await att(150);ok('on rejoue aussitôt, points remis à zéro',await ev(()=>__ecran.ph==='dossier'&&[...__ecran.J.values()].every(q=>q.pts===0)));
// dossiers non scellés : la machine choisit
await avance(61);await att(200);ok('dossier oublié : la machine choisit',await ph()==='appel');
await ev(()=>{for(const id of[...__ecran.J.keys()].slice(1))__ecran.J.delete(id)});await avance(4);for(let i=0;i<12&&await ph()!=='attente';i++){await ev(()=>__ecran.passe());await att(40)}ok('tout le monde parti : retour à l’accueil',await ph()==='attente');
// relevé des textes
const L=await ev(()=>{const c=document.createElement('canvas').getContext('2d');c.font='38px "Special Elite"';return{t:SUJETS.filter(s=>s.t.length>58).map(s=>s.t),m:SUJETS.filter(s=>s.m.length>165).map(s=>s.m),d:SUJETS.length-new Set(SUJETS.map(s=>s.t)).size,n:SUJETS.length,q:QUESTIONS.length,s:SONDAGES.length}});ok(`textes : ${L.n} sujets, ${L.q} questions, ${L.s} sondages, sans doublon ni sujet trop long`,!L.t.length&&!L.m.length&&!L.d,JSON.stringify(L));
console.log(`${n-ko} contrôles réussis sur ${n}`);await b.close();process.exit(ko?1:0);
