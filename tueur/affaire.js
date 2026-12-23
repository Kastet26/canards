/* Le tueur de la ville : le tirage d'une affaire (côté écran). La carte est fixe (ville.js), tout le reste change à chaque partie :
   la cachette, les anneaux des antennes, les bruits de fond, le trajet de la camionnette, les façades, les anciens usages, les factures d'eau, les témoins.
   Le tirage est vérifié : tous les indices réunis ne laissent qu'un bâtiment, et on ne peut pas être sûr avant le troisième appel. */
const ARETES=CAMERAS.map(c=>c.q);
function cheminsSimples(de,maxi){/* tous les trajets sans repasser par un quartier, de 1 à maxi passages : [[caméras],[quartiers traversés]] */
  const L=[],va=(q,vus,cams)=>{if(cams.length)L.push([cams.slice(),vus.slice()]);if(cams.length>=maxi)return;ARETES.forEach((a,i)=>{if(!a.includes(q))return;const s=a[0]===q?a[1]:a[0];if(vus.includes(s))return;vus.push(s);cams.push(i);va(s,vus,cams);vus.pop();cams.pop()})};
  va(de,[de],[]);return L}
function nouvelleAffaire(asp,avant={},rnd=Math.random){
  const R=n=>Math.floor(rnd()*n),hasard=a=>a[R(a.length)],mel=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a},tous=[...Array(NB).keys()];
  let mieux=null,h=R(NB);if(h===avant.h)h=(h+1+R(NB-1))%NB;
  for(let essai=0;essai<60;essai++){
    const q=VILLE.qBat[h],A={h,q,asp};
    /* le sosie : un bâtiment du même quartier, qui ressemble à la cachette jusqu'au troisième appel */
    const sosie=hasard(tous.filter(b=>b!==h&&VILLE.qBat[b]===q));A.sosie=sosie;
    /* les anneaux : une antenne par appel, et la cachette entre deux distances */
    const bande=a=>{const d=VILLE.dAnt(h,a,asp),ds=VILLE.dAnt(sosie,a,asp);let m=null;for(let k=0;k<40;k++){const w=20+rnd()*22,lo=Math.max(3,d-w*(.15+rnd()*.7)),hi=lo+w,n=tous.filter(b=>{const x=VILLE.dAnt(b,a,asp);return x>=lo&&x<=hi}).length,av=ds>=lo+1&&ds<=hi-1,note=(n>=5&&n<=8?10:0)+(av?3:0)-Math.abs(n-6.5)*.5-w*.05+rnd();if(d<lo+2.5||d>hi-2.5)continue;if(!m||note>m.note)m={a,lo:Math.round(lo*2)/2,hi:Math.round(hi*2)/2,avec:av,note,n}}return m||{a,lo:Math.max(3,Math.round(d-8)),hi:Math.round(d+8),avec:false,n:0}};
    const B=mel([0,1,2,3]).map(bande);B.sort((x,y)=>(y.avec-x.avec)||rnd()-.5);A.ant=B; /* d'abord les anneaux qui gardent le sosie */
    /* les bruits de fond : ceux qu'on entend depuis la cachette, d'abord ceux que le sosie entend aussi */
    const ent=VILLE.entend(h,asp),entS=VILLE.entend(sosie,asp);A.bruits=mel(ent).sort((x,y)=>entS.includes(y)-entS.includes(x)).slice(0,2);
    /* anciens usages et façades : 4 familles, 4 couleurs de volets, 4 portes, 4 bâtiments chacun */
    const us=mel(tous),vo=mel(tous).map(i=>i%4),po=mel(tous).map(i=>i%4),ech=(T,a,b)=>{[T[a],T[b]]=[T[b],T[a]]};
    const fam=b=>USAGES[us[b]][1];
    if(fam(sosie)!==fam(h))ech(us,sosie,hasard(tous.filter(b=>b!==h&&b!==sosie&&fam(b)===fam(h))));
    if(vo[sosie]!==vo[h])ech(vo,sosie,hasard(tous.filter(b=>b!==h&&b!==sosie&&vo[b]===vo[h])));
    if(po[sosie]===po[h])ech(po,sosie,hasard(tous.filter(b=>b!==h&&b!==sosie&&po[b]!==po[h])));
    for(const b of tous)if(b!==h&&fam(b)===fam(h)&&vo[b]===vo[h]&&po[b]===po[h]){const c=tous.find(x=>x!==h&&x!==sosie&&x!==b&&po[x]!==po[h]&&!(fam(x)===fam(h)&&vo[x]===vo[h]));if(c!==undefined)ech(po,b,c)}
    A.us=us;A.vo=vo;A.po=po;A.an=tous.map(()=>1958+R(52));A.fam=fam(h);
    A.eaux=[h,...mel(tous.filter(b=>b!==h&&b!==sosie)).slice(0,4)].sort((a,b)=>a-b);
    /* la camionnette et son trajet d'avant 21 h */
    A.van=R(4);const autres=Object.keys(QUARTIERS).filter(x=>x!==q),Tr=autres.flatMap(s=>cheminsSimples(s,4)).filter(c=>c[1].at(-1)===q&&c[0].length>=2),lg=[2,3,3,3,4][R(5)],tr=hasard(Tr.filter(c=>c[0].length===lg).length?Tr.filter(c=>c[0].length===lg):Tr);
    A.depart=tr[1][0];A.trajet=tr[0];const P=CAMERAS.map(()=>[]),pose=(v,ch,t)=>{ch[0].forEach((c,i)=>{t+=i?5+R(5):0;while(P[c].some(p=>p.t===t))t++;P[c].push({t,v,vers:ch[1][i+1]})});return t};
    A.fin=pose(A.van,tr,3+R(6));
    /* les leurres : même échelle mais autre phare, même phare mais autre échelle, et la dernière ; ils finissent ailleurs */
    for(const v of[A.van^2,A.van^1,A.van^3]){const s=hasard(Object.keys(QUARTIERS)),L=cheminsSimples(s,3).filter(c=>c[1].at(-1)!==q&&c[0].length>=(v===(A.van^3)?1:2));if(L.length)pose(v,hasard(L),2+R(22))}
    P.forEach((L,c)=>{for(let k=0;k<2+R(2);k++){let t=1+R(57);while(L.some(p=>p.t===t))t++;L.push({t,v:4+R(4),vers:CAMERAS[c].q[R(2)]})}L.sort((a,b)=>a.t-b.t)});A.cams=P;
    /* les témoins : six, qui arrivent au fil des appels */
    const pers=mel([...PERSONNAGES.keys()]),pas=mel(autres.filter(x=>x!==A.depart)).slice(0,2);A.pas=pas;
    A.tem=[['ech',A.van&1,1],['dep',A.depart,1],['pas',pas[0],1],['vol',vo[h],2],['pas',pas[1],2],['por',po[h],3]].map(([s,x,ch],i)=>({p:pers[i],s,x,ch}));
    /* les appels */
    A.ap=[R(APPELS[0].length),R(2),R(APPELS[2].length),R(APPELS[3].length)];A.deb=R(DEBUT_ENIGME.length);
    /* vérification : ce qui reste après chaque appel */
    const r=[1,2,3,4].map(ch=>restants(A,ch).length);A.reste=r;const note=(r[2]===1?100:0)+(r[1]>=2?20:0)+(r[0]>=4?10:0)+(A.bruits.length?3:0)+(restants(A,4)[0]===h?0:-1000);
    if(!mieux||note>mieux.note){mieux=A;A.note=note}if(note>=133)break}
  return mieux}
/* les bâtiments encore possibles avec tous les indices donnés jusqu'à l'appel ch (1 à 4) */
function restants(A,ch){const dans=(b,i)=>{const d=VILLE.dAnt(b,A.ant[i].a,A.asp);return d>=A.ant[i].lo&&d<=A.ant[i].hi};
  return[...Array(NB).keys()].filter(b=>{const q=VILLE.qBat[b];for(let i=0;i<ch;i++)if(!dans(b,i))return false;
    for(let i=0;i<Math.min(ch,A.bruits.length);i++)if(!VILLE.entend(b,A.asp).includes(A.bruits[i]))return false;
    if(q===A.pas[0])return false;if(ch<2)return true;
    if(q===A.pas[1]||q!==A.q||USAGES[A.us[b]][1]!==A.fam||A.vo[b]!==A.vo[A.h])return false;if(ch<3)return true;
    return A.po[b]===A.po[A.h]&&A.eaux.includes(b)})}
/* le texte d'un appel : k de 0 à 3, ou 'rate', 'minuit' ; P est remplacé par un prénom */
function texteAppel(A,k,prenom){const nom=prenom||'votre adjoint';let L;
  if(k==='rate')L=APPEL_RATE[Math.floor(Math.random()*APPEL_RATE.length)];else if(k==='minuit')L=APPEL_MINUIT[0];
  else if(k===1)L=[DEBUT_ENIGME[A.deb],...ENIGMES[A.fam][A.ap[1]]];else L=APPELS[k][A.ap[k]];
  return L.map(l=>l.replace(/\bP\b/g,nom))}
/* ce qu'un téléphone doit savoir : selon ses pistes (L), son rang parmi les porteurs de chaque piste, et l'appel où on en est (ch) */
function dossier(A,L,rangs,ch){const D={};
  if(L.includes('T'))D.T=A.tem.map((t,i)=>[i,t.p,t.s,t.x,t.ch]).filter(t=>t[4]<=ch&&maPart(t[0],rangs.T[0],rangs.T[1])).map(t=>t.slice(0,4));
  if(L.includes('C'))D.C=A.cams.map((P,c)=>[c,P.map(p=>[p.t,p.v,p.vers])]).filter(x=>maPart(x[0],rangs.C[0],rangs.C[1]));
  if(L.includes('A')){const[r,n]=rangs.A;D.A={f:A.us.map((u,b)=>[b,u,A.vo[b],A.po[b],A.an[b]]).filter(f=>maPart(f[0],r,n)),vol:ch>=2&&maPart(0,r,n)?[A.van>>1&1]:null,eaux:ch>=3&&maPart(n>1?1:0,r,n)?A.eaux:null}}
  return D}
if(typeof module!=='undefined')module.exports={nouvelleAffaire,restants,texteAppel,dossier,cheminsSimples};
