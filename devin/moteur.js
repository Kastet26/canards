/* Le moteur du devin. Il garde, pour chaque personnage, la probabilité que ce soit lui, la corrige à chaque réponse,
   et choisit la question qui l'éclairera le plus. Une mauvaise réponse abîme la probabilité du bon personnage sans l'éliminer :
   c'est ce qui permet de le retrouver malgré une erreur, puis de dire laquelle.
   Aucun réseau, aucune dépendance : marche dans la page et dans les bancs d'essai. */
(function(g){'use strict';
/* chances de chaque réponse quand la vérité est « oui » : oui, plutôt oui, aucune idée, plutôt non, non */
const R3=opt=>{const w=opt.w||.03;return[[.80-w,.10,.065,w*1.0,w],[w,w*1.0,.065,.10,.80-w]]};const MOTS=["Oui","Plutôt oui","Aucune idée","Plutôt non","Non"];
function Devin(B,opt){opt=opt||{};const[OUI,NON]=R3(opt);const nb=B.noms.length,extra=opt.extra||[],N=nb+extra.length,rnd=opt.rnd||Math.random,Q=B.q.length+(opt.questions||[]).length;
  const noms=B.noms.concat(extra.map(e=>e.nom)),sig=B.sig.concat(extra.map(e=>e.sig||'')),genre=i=>i<nb?B.genre[i]:extra[i-nb].genre||'n';
  const q=B.q.map(a=>({id:a[0],w:a[1],t:a.slice(2)})).concat((opt.questions||[]).map(x=>({id:x.id,w:x.w||1,t:x.t,sup:1})));
  for(const x of q)x.date=/^(av|moins|plus|mort|jeune|recent|vivant)/.test(x.id);
  /* table des probabilités de « oui » : une rangée par question */
  const M=opt.table||(()=>{const T=new Float32Array(Q*N),v=B.niv;for(let k=0;k<Q;k++){const s=k<B.m.length?B.m[k]:null,o=k*N;for(let i=0;i<nb;i++)T[o+i]=s?v[s.charCodeAt(i)-65]:.5;for(let j=0;j<extra.length;j++){const r=extra[j].r[q[k].id];T[o+nb+j]=r===undefined?.5:r}}
    /* ce que les parties précédentes ont appris : {numéro de question : {personnage : [oui, non]}} */
    const A=opt.ajuste||{};const rang={};noms.forEach((n,i)=>{if(!(n in rang)||i>=nb)rang[n]=i});for(const id in A){const k=q.findIndex(x=>x.id===id);if(k<0)continue;for(const n in A[id]){const i=rang[n];if(i===undefined)continue;const[a,b]=A[id][n],p=T[k*N+i];T[k*N+i]=Math.min(.985,Math.max(.004,(p*4+a)/(4+a+b)))}}
    return T})();
  const prior=new Float64Array(N);let S=0;const J=opt.joues||{};for(let i=0;i<N;i++){let w=i<nb?[1,6,15][+B.pop[i]]:(extra[i-nb].poids||10);if(J[noms[i]])w*=1.5;prior[i]=w;S+=w}for(let i=0;i<N;i++)prior[i]/=S;
  let p,faites,sigs,rep,refus;
  const zero=()=>{p=Float64Array.from(prior);faites=new Set();sigs=new Set();rep=[];refus=new Set()};zero();
  const norme=()=>{let s=0;for(let i=0;i<N;i++)s+=p[i];if(s>0)for(let i=0;i<N;i++)p[i]/=s;else p=Float64Array.from(prior)};
  const tete=(n)=>{const t=[];for(let i=0;i<N;i++){const x=p[i];if(t.length<n||x>t[t.length-1][1]){let j=t.length;while(j>0&&t[j-1][1]<x)j--;t.splice(j,0,[i,x]);if(t.length>n)t.pop()}}return t.map(([i,x])=>({i,p:x,nom:noms[i]}))};
  const hb=x=>x<=0||x>=1?0:-(x*Math.log2(x)+(1-x)*Math.log2(1-x));
  /* gain attendu d'une question, en bits, une fois retiré le flou propre à la question */
  const L2=new Float64Array(1025);for(let i=1;i<1024;i++)L2[i]=hb(i/1024);
  const bruit=x=>.03+.94*x;
  function gains(){const dx=rep[rep.length-1],dern=dx&&dx.type==='question'?q[dx.k]:null,vifs=[];for(let i=0;i<N;i++)if(p[i]>2e-6)vifs.push(i);const r=[];for(let k=0;k<Q;k++){if(faites.has(k))continue;let m=0,h=0;const o=k*N;for(const i of vifs){const x=bruit(M[o+i]);m+=p[i]*x;h+=p[i]*L2[(x*1024)|0]}r.push({k,g:(hb(m)-h)*q[k].w*(q[k].date&&dern&&dern.date?.78:1),m})}return r.sort((a,b)=>b.g-a.g)}
  /* la prochaine chose à faire : une question ordinaire, « la question qui tue », ou un nom */
  function suite(){const T=tete(6),n=rep.length,a=T[0];const max=opt.max||29;
    const posee=sigs.has(a.i)||!sig[a.i];
    if(posee&&(a.p>.86||(n>=max-2&&a.p>.45)||n>=max))return{type:'nom',i:a.i,nom:a.nom,p:a.p};
    const G=gains(),b=G[0];
    /* la question qui tue */
    let s=null;for(const t of T){if(sigs.has(t.i)||!sig[t.i]||refus.has(t.i))continue;const x=t.p*.95+(1-t.p)*.02,g=hb(x)-(t.p*hb(.94)+(1-t.p)*hb(.03));if(!s||g>s.g)s={i:t.i,g,p:t.p}}
    if(s&&(s.p>.34||n>=14&&s.p>.16||n>=max-4)&&(s.p>.5||!b||s.g>b.g*.85||n>=max-4))return{type:'tue',i:s.i,texte:sig[s.i],p:s.p};
    if(!b||b.g<.012){if(s)return{type:'tue',i:s.i,texte:sig[s.i],p:s.p};return{type:'nom',i:a.i,nom:a.nom,p:a.p}}
    /* un peu de hasard entre les meilleures, pour que deux parties ne se ressemblent pas */
    const seuil=n<1?.55:n<3?.75:n<8?.86:.92,C=G.filter(x=>x.g>=b.g*seuil).slice(0,n<3?9:6),c=C[(rnd()*C.length)|0],t=q[c.k].t;
    return{type:'question',k:c.k,id:q[c.k].id,texte:t[(rnd()*t.length)|0],g:c.g}}
  function repond(e,r){const a=OUI[r],b=NON[r];if(e.type==='question'){faites.add(e.k);const o=e.k*N;for(let i=0;i<N;i++){const x=M[o+i];p[i]*=x*a+(1-x)*b}}
    else if(e.type==='tue'){sigs.add(e.i);for(let i=0;i<N;i++){const x=i===e.i?.95:.03;p[i]*=x*a+(1-x)*b}}
    rep.push({type:e.type,k:e.k,i:e.i,texte:e.texte,r});norme();return rep.length}
  /* un nom refusé : on l'écarte pour de bon */
  function refuse(i){refus.add(i);p[i]=0;norme()}
  /* une réponse contredit-elle ce que l'on sait du personnage ? */
  function contre(i){const l=[];rep.forEach((x,n)=>{const v=x.type==='question'?M[x.k*N+i]:x.i===i?.95:.03;if(x.type==='tue'&&x.i!==i&&x.r>1)return;const d=x.r===2?0:x.r<2?1-v:v;if(d>.86&&(x.r===0||x.r===4||d>.93))l.push({n:n+1,texte:x.texte,r:x.r,attendu:v>.5?0:4,d,type:x.type,id:x.type==='question'?q[x.k].id:null})});return l.sort((a,b)=>b.d-a.d)}
  function annule(){const a=rep.slice(0,-1),R=new Set(refus);zero();for(const x of a)repond(x,x.r);for(const i of R)refuse(i);return rep.length}
  function poids(sortie){let m=0;for(let i=0;i<N;i++)if(p[i]>m)m=p[i];for(let i=0;i<N;i++)sortie[i]=p[i]/m;return sortie}
  const doute=()=>{let h=0;for(let i=0;i<N;i++)if(p[i]>1e-9)h-=p[i]*Math.log2(p[i]);return h};
  return{N,noms,sig,genre,q,M,suite,repond,refuse,contre,annule,poids,doute,tete,zero,reponses:()=>rep,trouve:s=>{const c=cle(s);return c?noms.findIndex(n=>cle(n)===c):-1}}}
const cle=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(.*?\)/g,'').replace(/^(le|la|les|l'|l’|un|une)\s*/,'').replace(/[^a-z0-9]+/g,'');
g.Devin=Devin;g.Devin.MOTS=MOTS;g.Devin.cle=cle;
})(typeof window!=='undefined'?window:globalThis);
