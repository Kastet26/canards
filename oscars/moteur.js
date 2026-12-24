/* Les Oscars de la soirée : les règles, sans affichage ni réseau (se teste avec Node : outils/regles.mjs).

   La soirée : des catégories s'ouvrent l'une après l'autre, chaque téléphone donne une voix par catégorie (jamais à soi-même) et peut en changer.
   Personne ne voit les scores : le mur ne dit que le nombre de voix et si c'est serré.
   La cérémonie : pour chaque catégorie, les nommés (les trois premiers), l'enveloppe, le lauréat, son discours imposé.
   Égalité en tête : la salle départage en quinze secondes sur les téléphones ; encore égalité, la statuette est partagée.
   Pour finir, le Grand Prix : le plus de voix reçues, toutes catégories confondues.

   OSCARS.cree({now, alea, lis, ecris}) rend le moteur. L'état S est gardé par ecris() à chaque changement et relu au démarrage. */
(function(){
const TXT=typeof module!=='undefined'?require('./categories.js'):window.OSCARS_TEXTES;
const DUREE_ETAT=20*3600e3,MAX_GENS=60,MAX_CATS=20,MAX_PROP=2,MAX_AJOUTS=8;
/* durées des étapes de la cérémonie, en secondes ; celles marquées « lecture » s'allongent avec le réglage « Temps de lecture » */
const DUR={ouverture:[10,1],titre:[7,1],nommes:[3,1],parNom:[2.6,1],egalite:[6,1],depart:[15,0],enveloppe:[6.2,0],gagnant:[9,1],discours:[24,0],final:[16,1]};
const propre=(n,l)=>String(n==null?'':n).replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,l);
const cle=n=>propre(n,60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

function cree(o){
  const now=o.now||(()=>Date.now()),alea=o.alea||Math.random,ecoute=[];
  const REG=Object.assign({nb:9,heure:'',prop:1,disc:1,lect:1,pause:1,appel:120},o.reglages||{});
  const dit=(e,d)=>{for(const f of ecoute)f(e,d)};
  const melange=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=alea()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  let S=null;
  const garde=()=>{if(o.ecris)o.ecris(S)};
  const change=(liste)=>{garde();dit(liste?'liste':'etat')};

  /* ---------- une édition ---------- */
  function nouvelle(){const gens=S?S.gens:[],avant=new Set(S?S.cats.map(c=>c.id):[]);
    /* les catégories de la veille reviennent en dernier */
    const pack=melange(TXT.CATEGORIES).sort((a,b)=>avant.has(a.id)-avant.has(b.id)).slice(0,REG.nb),t=now();
    S={ed:t,gens,cats:pack.map((c,i)=>({k:i+1,id:c.id,ti:c.ti,de:c.de,ic:c.ic,par:'',parN:'',o:i<3?t:0})),suiv:pack.length+1,votes:{},ph:'votes',tAppel:0,cer:null,pal:[],proch:0,ajouts:{}};
    planifie();change(true)}
  function charge(){let s=null;try{s=o.lis&&o.lis()}catch(e){}
    if(s&&s.ed&&Array.isArray(s.cats)&&Array.isArray(s.gens)&&now()-s.ed<DUREE_ETAT){S=s;S.votes=S.votes||{};S.ajouts=S.ajouts||{};S.pal=S.pal||[]}else{S=s&&Array.isArray(s.gens)?{gens:s.gens.slice(0,MAX_GENS),cats:[]}:null;nouvelle()}}
  /* l'heure de la cérémonie, si elle est fixée : la prochaine fois que l'horloge affiche cette heure après le début de l'édition */
  function heureCeremonie(){const m=/^(\d{1,2}):(\d{2})$/.exec(REG.heure||'');if(!m||!S)return 0;const d=new Date(S.ed);d.setHours(+m[1],+m[2],0,0);let t=d.getTime();if(t<S.ed+60e3)t+=24*3600e3;return t}
  /* quand s'ouvre la prochaine catégorie : toutes doivent l'être vingt minutes avant la cérémonie, sinon une toutes les huit minutes */
  function planifie(){const reste=S.cats.filter(c=>!c.o).length;if(!reste||S.ph!=='votes'){S.proch=0;return}const tc=heureCeremonie(),t=now();
    const pas=tc?Math.max(2*60e3,Math.min(15*60e3,(tc-20*60e3-t)/reste)):8*60e3;S.proch=t+pas}
  function ouvreSuivante(){const c=S.cats.find(c=>!c.o);if(!c)return null;c.o=now();planifie();change(true);dit('ouvre',c);return c}

  /* ---------- les gens ---------- */
  const gens=id=>S.gens.find(g=>g.id===id);
  /* un téléphone se présente. S'il porte le prénom de quelqu'un qu'on avait inscrit à la main, il prend sa place (et ses voix reçues). */
  function bonjour(p){if(!p||typeof p.id!=='string')return null;const n=propre(p.n,12)||'Invité',c=Math.max(0,Math.min(11,p.c|0));let g=gens(p.id);
    if(g){if(g.n!==n||g.c!==c){g.n=n;g.c=c;change(true)}return g}
    const m=S.gens.find(x=>x.m&&cle(x.n)===cle(n));
    if(m){const vieux=m.id;m.id=p.id;m.c=c;m.n=n;delete m.m;for(const v of Object.values(S.votes))for(const k in v)if(v[k]===vieux)v[k]=p.id;renomme(vieux,p.id);change(true);return m}
    if(S.gens.length>=MAX_GENS)return null;g={id:p.id,n,c};S.gens.push(g);change(true);dit('arrive',g);return g}
  function renomme(a,b){if(S.cer)for(const x of S.cer.prix)for(const k of['nom','tete','g'])if(x[k])x[k]=x[k].map(i=>i===a?b:i);for(const x of S.pal)x.g=x.g.map(i=>i===a?b:i)}
  /* quelqu'un qui n'a pas de téléphone : on peut voter pour lui */
  function ajoute(n,par){n=propre(n,12);if(!n)return{err:'vide'};if(S.gens.some(g=>cle(g.n)===cle(n)))return{err:'double'};if(S.gens.length>=MAX_GENS)return{err:'plein'};
    if(par){if((S.ajouts[par]|0)>=MAX_AJOUTS)return{err:'trop'};S.ajouts[par]=(S.ajouts[par]|0)+1}
    const g={id:'x'+Math.floor(alea()*36**8).toString(36).padStart(8,'0'),n,c:Math.floor(alea()*12),m:1};S.gens.push(g);change(true);return{ok:1,id:g.id}}
  function retireGens(id){const i=S.gens.findIndex(g=>g.id===id);if(i<0||S.ph==='ceremonie')return{err:'non'};S.gens.splice(i,1);delete S.votes[id];for(const v of Object.values(S.votes))for(const k in v)if(v[k]===id)delete v[k];change(true);return{ok:1}}

  /* ---------- les voix ---------- */
  const ouverte=k=>S.cats.find(c=>c.k===k&&c.o);
  function compte(k){const m=new Map();for(const v of Object.values(S.votes)){const p=v[k];if(p&&gens(p))m.set(p,(m.get(p)||0)+1)}return m}
  const tete=m=>{let x=0;for(const n of m.values())x=Math.max(x,n);return[...m].filter(([,n])=>n===x&&x>0).map(([p])=>p).sort()};
  function vote(vid,k,pid){if(S.ph!=='votes'&&S.ph!=='appel')return{err:'ferme'};const moi=gens(vid);if(!moi||moi.m)return{err:'inconnu'};k=+k;if(!ouverte(k))return{err:'ferme'};
    const v=S.votes[vid]||(S.votes[vid]={});
    const avant=tete(compte(k));
    if(!pid||v[k]===pid)delete v[k];else{if(pid===vid)return{err:'soi'};if(!gens(pid))return{err:'inconnu'};v[k]=pid}
    const m=compte(k),apres=tete(m),tot=[...m.values()].reduce((a,b)=>a+b,0);change();dit('vote',{p:moi,k});
    if(tot>=3&&apres.join()!==avant.join())dit('rebond',{k,t:apres.length>1?'egal':'tete'});
    return{ok:1,b:{...v}}}
  const bulletin=vid=>({...(S.votes[vid]||{})});
  function tension(k){const m=compte(k),n=[...m.values()].sort((a,b)=>b-a),tot=n.reduce((a,b)=>a+b,0);
    return!tot?'vide':n.length===1?(tot>=3?'favori':'un'):n[0]===n[1]?'egal':n[0]-n[1]===1?'serre':n[0]>=2*n[1]&&tot>=4?'favori':'ouvert'}

  /* ---------- catégories proposées par les invités ---------- */
  function propose(p,ti,de){if(!REG.prop)return{err:'non'};if(S.ph!=='votes')return{err:'ferme'};const moi=gens(p&&p.id);if(!moi)return{err:'inconnu'};ti=propre(ti,44);de=propre(de,80);if(ti.length<3)return{err:'vide'};
    if(S.cats.some(c=>cle(c.ti)===cle(ti)))return{err:'double'};if(S.cats.length>=MAX_CATS)return{err:'plein'};if(S.cats.filter(c=>c.par===moi.id).length>=MAX_PROP)return{err:'trop'};
    const c={k:S.suiv++,id:'',ti:ti[0].toUpperCase()+ti.slice(1),de,ic:TXT.IC_LIBRES[S.cats.filter(c=>c.par).length%TXT.IC_LIBRES.length],par:moi.id,parN:moi.n,o:now()};S.cats.push(c);change(true);dit('propose',c);return{ok:1,k:c.k}}
  function retireCat(k){const i=S.cats.findIndex(c=>c.k===+k);if(i<0||S.ph==='ceremonie')return{err:'non'};S.cats.splice(i,1);for(const v of Object.values(S.votes))delete v[k];planifie();change(true);return{ok:1}}

  /* ---------- la cérémonie ---------- */
  const dur=(e,n=0)=>{const d=(a)=>a[0]*(a[1]?REG.lect:1);return(d(DUR[e])+(e==='nommes'?n*d(DUR.parNom):0))*1000};
  function classe(m){const L=[...m].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));if(!L.length)return null;
    /* les nommés : les trois premiers, plus ceux qui sont à égalité avec le troisième, six au plus */
    let n=Math.min(3,L.length);while(n<L.length&&n<6&&L[n][1]===L[n-1][1])n++;const t=L.filter(x=>x[1]===L[0][1]).map(x=>x[0]);
    return{nom:melange(L.slice(0,Math.max(n,Math.min(6,t.length))).map(x=>x[0])),tete:t.slice(0,6),tot:L.reduce((a,x)=>a+x[1],0)}}
  function prepare(){const P=[];let disc=melange(TXT.DISCOURS);
    for(const c of S.cats){if(!c.o)continue;const r=classe(compte(c.k));if(r)P.push({k:c.k,ti:c.ti,de:c.de,ic:c.ic,parN:c.parN,...r,g:null})}
    P.sort((a,b)=>a.tot-b.tot);
    if(P.length>=3){const tous=new Map();for(const c of S.cats)if(c.o)for(const[p,n]of compte(c.k))tous.set(p,(tous.get(p)||0)+n);const r=classe(tous);if(r)P.push({k:0,ti:TXT.GRAND_PRIX.ti,de:TXT.GRAND_PRIX.de,ic:TXT.GRAND_PRIX.ic,parN:'',...r,g:null,gp:1})}
    P.forEach((p,i)=>p.dis=disc[i%disc.length]);return P}
  function appel(s){if(S.ph!=='votes')return{err:'non'};if(!prepare().length)return{err:'vide'};S.ph='appel';S.tAppel=now()+(s==null?REG.appel:s)*1000;S.proch=0;change();dit('appel');return{ok:1}}
  function annule(){if(S.ph!=='appel')return{err:'non'};S.ph='votes';S.tAppel=0;if(heureCeremonie()&&heureCeremonie()<now()+REG.appel*1000+5e3)REG.heure='';planifie();change();return{ok:1}}
  function lance(){if(S.ph!=='votes'&&S.ph!=='appel')return{err:'non'};const P=prepare();if(!P.length){if(S.ph==='appel'){S.ph='votes';S.tAppel=0;change()}return{err:'vide'}}
    S.ph='ceremonie';S.tAppel=0;S.proch=0;S.cer={prix:P,i:0,e:'ouverture',t:now(),d:dur('ouverture'),dep:{}};change();dit('etape',S.cer);return{ok:1}}
  function etape(e,i){const C=S.cer;if(i!==undefined)C.i=i;const x=C.prix[C.i];C.e=e;C.t=now();C.d=dur(e,x?x.nom.length:0);
    if(e==='depart')C.dep={};
    if(e==='enveloppe'&&!x.g)tranche(x);
    change();dit('etape',C)}
  /* à l'ouverture de l'enveloppe : la tête seule gagne ; sinon les voix de la salle départagent ; sinon statuette partagée (trois au plus) */
  function tranche(x){if(x.tete.length===1){x.g=x.tete;return}const m=new Map(x.tete.map(p=>[p,0]));for(const p of Object.values(S.cer.dep))if(m.has(p))m.set(p,m.get(p)+1);
    const t=tete(m);if(t.length===1){x.g=t;x.dp=1}else{const r=t.length?t:x.tete;if(r.length<=3)x.g=r;else{x.g=[r[alea()*r.length|0]];x.sort=1}x.ex=x.g.length>1?1:0}}
  function avance(){const C=S.cer,x=C.prix[C.i];
    switch(C.e){
      case'ouverture':return etape('titre',0);
      case'titre':return etape('nommes');
      case'nommes':return etape(!x.g&&x.tete.length>1?'egalite':'enveloppe');
      case'egalite':return etape('depart');
      case'depart':return etape('enveloppe');
      case'enveloppe':return etape('gagnant');
      case'gagnant':if(REG.disc)return etape('discours');
      case'discours':return C.i+1<C.prix.length?etape('titre',C.i+1):etape('final');
      case'final':return termine()}}
  function termine(){S.pal=S.cer.prix.map(x=>({ti:x.ti,ic:x.ic,g:x.g||[],gp:x.gp?1:0}));S.ph='palmares';S.cer=null;change();dit('fin')}
  function suite(){if(S.ph==='ceremonie'){avance();return true}return false}
  /* un retour pendant l'ouverture : la cérémonie était partie trop tôt, on rouvre les urnes et aucune voix n'est perdue */
  function retour(){if(S.ph!=='ceremonie')return false;const C=S.cer;if(C.e==='ouverture'){S.ph='votes';S.cer=null;planifie();change();return true}if(C.e==='final')etape('titre',C.prix.length-1);else if(C.e==='titre')C.i?etape('titre',C.i-1):etape('ouverture');else etape('titre');return true}
  /* la salle départage : chaque téléphone une voix, pour un des ex æquo, pas pour soi */
  function departage(vid,pid){const C=S.cer;if(S.ph!=='ceremonie'||C.e!=='depart')return{err:'ferme'};const x=C.prix[C.i];if(!gens(vid)||!x.tete.includes(pid))return{err:'inconnu'};if(pid===vid)return{err:'soi'};C.dep[vid]=pid;change();return{ok:1}}

  /* ---------- l'horloge ---------- */
  function tick(){if(!S)return;const t=now();
    if(S.ph==='votes'){if(S.proch&&t>=S.proch)ouvreSuivante();const tc=heureCeremonie();if(tc&&t>=tc-REG.appel*1000&&t<tc+3*3600e3){if(appel(Math.max(20,(tc-t)/1000)).err)REG.heure=''}}
    else if(S.ph==='appel'){if(t>=S.tAppel)lance()}
    else if(S.ph==='ceremonie'){if(t-S.cer.t>=S.cer.d)avance()}
    if(S.ph!=='ceremonie'&&t-S.ed>DUREE_ETAT)nouvelle()}

  /* ---------- ce que voient les téléphones et les écrans qui recopient (jamais les scores) ---------- */
  const trio=id=>{const g=gens(id);return g?[g.id,g.n,g.c]:[id,'?',0]};
  function vue(){const t=now(),o={ph:S.ph,ed:S.ed,n:S.gens.length,nv:Object.values(S.votes).reduce((a,v)=>a+Object.keys(v).length,0),nvo:Object.values(S.votes).filter(v=>Object.keys(v).length).length,
      c:S.cats.filter(c=>c.o).map(c=>{const m=compte(c.k);return[c.k,[...m.values()].reduce((a,b)=>a+b,0),m.size,tension(c.k)]}),reste:S.cats.filter(c=>!c.o).length,
      pr:S.proch?Math.max(0,Math.round((S.proch-t)/1000)):0,hc:heureCeremonie(),prop:REG.prop?1:0};
    if(S.ph==='appel')o.ta=Math.max(0,Math.round((S.tAppel-t)/1000));
    if(S.ph==='ceremonie'){const C=S.cer,x=C.prix[C.i],e=C.e,apres=e=>['ouverture','titre','nommes','egalite','depart','enveloppe','gagnant','discours','final'].indexOf(C.e)>=e;
      o.cer={i:C.i,np:C.prix.length,e,r:t-C.t,d:C.d};
      if(e!=='ouverture'&&e!=='final'){const p={k:x.k,ti:x.ti,de:x.de,ic:x.ic,parN:x.parN,gp:x.gp?1:0,nn:x.nom.length};
        if(apres(2))p.nom=x.nom.map(trio);if(e==='egalite'||e==='depart'){p.tete=x.tete;p.nd=Object.keys(C.dep).length}
        if(apres(6)){p.g=x.g.map(trio);p.dp=x.dp?1:0;p.sort=x.sort?1:0}if(e==='discours')p.dis=x.dis;o.cer.p=p}
      if(e==='final')o.cer.pal=S.cer.prix.map(x=>[x.ti,x.ic,(x.g||[]).map(trio),x.gp?1:0])}
    if(S.ph==='palmares')o.pal=S.pal.map(x=>[x.ti,x.ic,x.g.map(trio),x.gp])
    return o}
  const listes=()=>({c:S.cats.filter(c=>c.o).map(c=>[c.k,c.ti,c.de,c.ic,c.parN]),g:S.gens.map(g=>[g.id,g.n,g.c])});

  charge();
  return{REG,get S(){return S},sur(f){ecoute.push(f)},nouvelle,bonjour,ajoute,retireGens,vote,bulletin,propose,retireCat,appel,annule,lance,suite,retour,departage,tick,vue,listes,compte,tension,ouvreSuivante,heureCeremonie,planifie(){planifie();change()},garde};
}
const O={cree,propre,cle,DUR};
if(typeof module!=='undefined')module.exports=O;else window.OSCARS=O;
})();
