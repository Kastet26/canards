/* Les règles seules, sans navigateur : une soirée de quatre heures jouée en accéléré par des agents robots. node tmoteur.mjs */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const LISTES=require('../listes.js'),creeAgence=require('../moteur.js');
let T=Date.UTC(2026,11,24,19,0,0),graine=7,rates=0;const rnd=()=>{graine=(graine*1103515245+12345)&0x7fffffff;return graine/0x7fffffff},ok=(n,v,d)=>{console.log(v?'OK  ':'RATE',n,v?'':d??'');if(!v)rates++};
const mem={},A=creeAgence({listes:LISTES,now:()=>T,rand:rnd,lit:k=>mem[k]??null,ecrit:(k,v)=>{mem[k]=v}}),ann=[];A.sur((e,d)=>{if(e==='annonce')ann.push(d)});
const N=+process.env.N||8,noms=['Léa','Tom','Inès','Hugo','Mamie Jo','Paul','Zoé','Marie-Hélène','Sam','Lou','Noé','Jade'],ids=noms.slice(0,N).map((n,i)=>'tel'+i);let k=0;const act=(id,m)=>A.agit(id,{...m,k:'k'+(k++)},{np:N});
ids.forEach((id,i)=>A.voit(id,noms[i],i));
ok('chacun a un nom de code différent',new Set(A.agents.map(a=>a.nom)).size===N);ok('une première mission facile pour tous',A.agents.every(a=>a.m&&a.m.e===1),A.agents.map(a=>a.m&&a.m.e).join());
const a0=A.S.A.tel0;ok('trop tôt pour réussir',act('tel0',{t:'reussi',mn:a0.m.n,v:'*'}).err==='tot');
/* la même demande répétée ne compte qu'une fois */
T+=100e3;const m0=a0.m,c0=LISTES.cat.get(m0.k),dem={t:'reussi',mn:m0.n,v:c0.cb?A.S.A.tel1.p:undefined,k:'meme'};const r1=A.agit('tel0',dem),r2=A.agit('tel0',dem);ok('demande répétée : une seule réussite',r1.ok&&r2===r1&&a0.ok===1&&a0.e===m0.e,JSON.stringify([r1,a0.ok,a0.e]));
ok('la victime est prévenue',!c0.cb||A.S.A.tel1.av.length===1);ok('pas de mission pendant le repos',!a0.m&&A.prive(a0).att>0);T+=121e3;A.tic();ok('la suivante arrive après le repos',!!a0.m&&a0.m.n!==m0.n);
ok('on ne peut pas se désigner soi-même',act('tel2',{t:'reussi',mn:A.S.A.tel2.m.n,v:A.S.A.tel2.p}).err===(LISTES.cat.get(A.S.A.tel2.m.k).cb?'qui':undefined)||!LISTES.cat.get(A.S.A.tel2.m.k).cb);
/* joker */
const a3=A.S.A.tel3,av=a3.m.k;ok('une autre mission',act('tel3',{t:'autre',mn:a3.m.n}).ok&&a3.m.k!==av);ok('pas deux jokers de suite',act('tel3',{t:'autre',mn:a3.m.n}).err==='joker');
/* démasqué */
const a4=A.S.A.tel2,a5=A.S.A.tel1,e5=a5.e;ok('démasqué : une étoile pour celui qui a deviné',act('tel2',{t:'grille',mn:a4.m.n,v:a5.p}).ok&&a5.e===e5+1&&!a4.m&&a4.gr===1);
/* la page du mur est rechargée */
A.garde();const B=creeAgence({listes:LISTES,now:()=>T,rand:rnd,lit:k=>mem[k]??null,ecrit:()=>{}});ok('mur rechargé : tout est là',B.agents.length===N&&B.S.A.tel0.nom===a0.nom&&B.S.A.tel0.m.k===a0.m.k&&B.S.tot===A.S.tot);
ok('la demande déjà traitée n’est pas rejouée après rechargement',B.agit('tel0',dem).ok&&B.S.A.tel0.ok===1);
/* quatre heures de soirée : chaque robot tente sa mission toutes les 4 à 15 minutes, se fait parfois démasquer, lit les ordres une fois sur deux */
let ops=0,sig=0,contacts=0,vus=new Set(),doubles=0;A.sur((e,d)=>{if(e==='op'&&d&&d.ph==='annonce')ops++;if(e==='op'&&d&&d.ph==='signal')sig++});const pro={};
for(let s=0;s<4*3600;s++){T+=1000;A.tic();const tenues=A.agents.map(a=>a.m&&a.m.k).filter(Boolean);if(new Set(tenues).size!==tenues.length)doubles++;
  for(const id of ids){const a=A.S.A[id];if(s%4===0)A.voit(id,a.n,a.c);
    if(A.S.op&&A.S.op.ph==='annonce'&&a.op!==A.S.op.n&&rnd()<.01)act(id,{t:'recu',o:A.S.op.n});
    if(a.cons&&rnd()<.002){const r=act(id,{t:'contact',v:a.cons.avec});if(r.ok)contacts++}
    if(!a.m)continue;if(!pro[a.m.n])pro[a.m.n]=T+(240+rnd()*660)*1000;if(T<pro[a.m.n])continue;vus.add(a.m.k);const u=rnd(),autres=A.agents.filter(b=>b!==a);
    if(a.m.ty==='contact'){const r=act(id,{t:'reussi',mn:a.m.n,v:u<.7?a.m.avec:tire(autres).p});if(r.ok)contacts++;else pro[a.m.n]=T+60e3}
    else if(u<.15)act(id,{t:'grille',mn:a.m.n,v:u<.1?tire(autres).p:'*'});else act(id,{t:'reussi',mn:a.m.n,v:u<.8?tire(autres).p:'*'})}}
function tire(L){return L[rnd()*L.length|0]}
const P=A.publique(),Li=A.liste();console.log('  étoiles',P.tot,'| grade',P.niv,P.nn,'| missions différentes',vus.size,'| opérations',ops,'| contacts',contacts,'| annonces',ann.length,'| par agent',A.agents.map(a=>a.ok+'/'+a.e).join(' '));
ok('jamais la même mission à deux agents',doubles===0,doubles);ok('des opérations générales parties toutes seules',ops>=3&&ops<=7&&sig===ops,ops+' '+sig);ok('des contacts établis',contacts>=1,contacts);
ok('l’agence est montée en grade',P.niv>=2&&P.niv<=6,P.niv);ok('le total est la somme des étoiles',A.agents.reduce((s,a)=>s+a.e,0)===P.tot);
ok('rien de secret dans ce qui part à tous',!/tel\d|"m":|"k":"[dfs]:/.test(JSON.stringify([P,Li])),JSON.stringify(Li).slice(0,200));
ok('les deux listes ne donnent pas qui est qui',Li.ag.length===N&&Li.cl.every(c=>c.length===2));
ok('état gardé : moins de 200 ko',JSON.stringify(A.S).length<200e3,JSON.stringify(A.S).length);
/* le vote du dévoilement */
act('tel0',{t:'devoile',o:1});ok('un seul vote ne suffit pas',!A.S.fin);for(const id of ids.slice(1,Math.ceil(N/2)))act(id,{t:'devoile',o:1});ok('la moitié des présents : dévoilement',!!A.S.fin&&!A.S.fin.fait);
const et=[];A.sur((e,d)=>{if(e==='fin')et.push(d?d.ph:'fini')});for(let s=0;s<400&&!A.S.fin.fait;s++){T+=1000;A.tic()}
ok('du dernier au premier, puis les prix',et.filter(x=>x==='r').length===Math.min(12,N)&&et.includes('meilleur')&&et.at(-1)==='fini',et.join());ok('après, le classement donne les prénoms',A.liste().cl[0].length===3&&A.prive(a0).su===1);
/* nouvelle soirée */
A.neuve();ok('nouvelle soirée : tout repart de zéro',!A.agents.length&&!A.S.tot);const z=A.voit('tel0','Léa',0);ok('un téléphone de la veille redevient agent',!!z&&z.m&&z.e===0);
console.log(rates?rates+' RATES':'règles : tout est bon');process.exit(rates?1:0);
