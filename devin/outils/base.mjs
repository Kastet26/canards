/* Fabrique base.js à partir des listes écrites dans outils/base/ :  node base.mjs
   Chaque personnage reçoit, pour chaque question, une probabilité de « oui » (une lettre, voir NIV). */
import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const ICI=path.dirname(fileURLToPath(import.meta.url)),D=path.join(ICI,'base'),AN=2026;
export const NIV=[.004,.01,.02,.03,.05,.08,.12,.18,.25,.33,.42,.5,.58,.67,.75,.82,.88,.92,.95,.97,.985];
/* ---------- les personnages */
const P=[];
for(const f of fs.readdirSync(D).filter(f=>/^\d\d-/.test(f)).sort()){let H=[];
  for(const l of fs.readFileSync(path.join(D,f),'utf8').split('\n')){if(!l.trim())continue;
    if(l[0]==='#'){H=l.slice(1).trim().split(/\s+/).filter(x=>x[0]!=='-');continue}
    const[n,a,t,...q]=l.split(';'),T=new Set(H);for(const x of t.split(/\s+/).filter(Boolean))x[0]==='-'?T.delete(x.slice(1)):T.add(x);
    if(T.has('R')&&T.delete('hum'))T.add('hmr');
    const m=/^(-?\d+)(?:-(-?\d+|V)?)?$/.exec(a);if(!m)throw Error('année : '+l);
    P.push({n:n.replace(/^\*/,''),pop:n[0]==='*',T,ne:+m[1],mort:m[2]==='V'?+m[1]+60:m[2]?+m[2]:null,q:q.join(';')})}}
const TOP=new Set(fs.readFileSync(path.join(D,'tres-connus.txt'),'utf8').split(/[|\n]/).map(x=>x.trim()).filter(Boolean));for(const n of TOP)if(!P.some(p=>p.n===n))console.log('très connu absent :',n);
for(const p of P)if(TOP.has(p.n))p.pop=2;
/* ---------- les règles */
const lit=s=>{let i=0;const ou=()=>{let a=et();while(s[i]==='|'){i++;const b=et(),c=a;a=p=>c(p)||b(p)}return a},et=()=>{let a=un();while(s[i]==='&'){i++;const b=un(),c=a;a=p=>c(p)&&b(p)}return a},
  un=()=>{if(s[i]==='!'){i++;const a=un();return p=>!a(p)}if(s[i]==='('){i++;const a=ou();if(s[i++]!==')')throw Error('parenthèse : '+s);return a}const m=/^[@\w*]+/.exec(s.slice(i));if(!m)throw Error('règle : '+s);i+=m[0].length;const t=m[0];if(t==='*')return()=>true;if(t==='@recent')return p=>p.ne>=1995;VUS.add(t);return p=>p.T.has(t)};const r=ou();if(i<s.length)throw Error('reste : '+s.slice(i));return r},VUS=new Set();
const sig=(x,m,s)=>1/(1+Math.exp(-(x-m)/s)),borne=(p,a=.015,b=.98)=>Math.min(b,Math.max(a,p));
/* l'année où l'on a commencé à parler de lui */
const connu=p=>{const g=p.T.has('gro'),R=p.T.has('R');if(!R||g||p.T.has('ani'))return p.ne;const d=p.T.has('sp')?21:p.T.has('po')||p.T.has('ec')||p.T.has('sc')||p.T.has('pe')?38:p.T.has('ch')||p.T.has('net')||p.T.has('mo')?25:p.T.has('roy')?15:30;return p.ne+d};
const vit=p=>p.mort===null&&!p.T.has('ani'),age=p=>AN-p.ne;
const CALC={
  avant:(p,a)=>{const c=connu(p),d=Math.max(1.6,Math.min(60,(AN-a)/(p.T.has('R')&&!p.T.has('gro')?9:16)));return borne(sig(a,c,d))},
  apres:(p,a)=>borne(sig(connu(p),a,1.8)),
  vivant:p=>p.T.has('gro')?p.mort===null?.75:.15:vit(p)?.975:.015,
  moins:(p,a)=>p.T.has('gro')?.4:vit(p)?borne(sig(a,age(p),1.7)):.12,
  plus:(p,a)=>!p.T.has('R')?.1:p.T.has('gro')?.4:vit(p)?borne(sig(age(p),a,2)):a===80?borne(sig(p.mort-p.ne,82,5)*.7):.35,
  mort:(p,a)=>p.mort===null?.02:borne(sig(p.mort,a,1.8)),
  jeune:(p,a)=>p.mort===null?.02:borne(sig(a+.5,p.mort-p.ne,2.2)),
  unnom:p=>{if(p.T.has('un'))return.94;const n=p.n.replace(/\(.*\)/,'').trim();if(!/[ ]/.test(n))return p.T.has('gro')?.55:.95;if(p.T.has('F')&&/^(Le |La |Les |L')/.test(n))return.6;return p.T.has('F')?.15:.04}};
const Q=[];
for(const l of fs.readFileSync(path.join(D,'questions.txt'),'utf8').split('\n')){if(!l.trim()||l[0]==='#')continue;
  const[id,w,t,...r]=l.split(';'),regles=[];
  for(const x of r.join(';').split(/,(?![^()]*\))/)){const s=x.trim();if(s[0]==='@'&&!s.includes('=')){const[f,a]=s.slice(1).split(/\s+/);if(!CALC[f])throw Error('calcul : '+s);regles.push([()=>true,p=>CALC[f](p,+a)])}else{const k=s.lastIndexOf('='),v=+s.slice(k+1);if(!(v>=0&&v<=1))throw Error('proba : '+l);regles.push([lit(s.slice(0,k)),()=>v])}}
  Q.push({id,w:+w,t:t.split(' / ').map(x=>x.trim()),p:p=>{for(const[c,v]of regles)if(c(p))return v(p);return.5}})}
/* ---------- contrôles */
const TOUS=new Set;for(const p of P)for(const t of p.T)TOUS.add(t);
const inutiles=[...TOUS].filter(t=>!VUS.has(t)&&!['h','F'].includes(t)),fantomes=[...VUS].filter(t=>!TOUS.has(t));
const niv=p=>{let b=0,d=9;NIV.forEach((v,i)=>{const e=Math.abs(Math.log(v/(1-v))-Math.log(p/(1-p)));if(e<d){d=e;b=i}});return b},L=i=>String.fromCharCode(65+i);
const lignes=Q.map(q=>P.map(p=>L(niv(borne(q.p(p),.004,.985)))).join(''));
/* un invité dont on ne sait rien : une personne d'ici, vivante, adulte, inconnue du public */
const inv=Q.map(q=>{const v=q.p({n:'Une Personne',T:new Set(['R','FR']),ne:AN-42,mort:null});return L(niv(borne({femme:.5,av2000:.03,av1980:.01,recent:.4,moins40:.5,moins30:.3,plus65:.15,longs:.4,barbe:.2,lunettes:.3,blond:.2,famille:.03,unnom:.55,faux:.05,internet:.03}[q.id]??v,.004,.985)))}).join('');
const noms=P.map(p=>p.n),vus={};for(const n of noms){if(vus[n])console.log('doublon exact :',n);vus[n]=1}
fs.writeFileSync(path.join(ICI,'..','base.js'),`/* Fabriqué par outils/base.mjs : ne pas modifier à la main, changer les listes de outils/base/ puis relancer. */
window.BASE={niv:${JSON.stringify(NIV)},
noms:${JSON.stringify(noms.join('|'))}.split('|'),
pop:${JSON.stringify(P.map(p=>+p.pop).join(''))},
genre:${JSON.stringify(P.map(p=>p.T.has('gro')||p.T.has('duo')?'g':p.T.has('f')?'f':p.T.has('n')?'n':'h').join(''))},
sig:${JSON.stringify(P.map(p=>p.q).join('|'))}.split('|'),
inv:${JSON.stringify(inv)},
q:${JSON.stringify(Q.map(q=>[q.id,q.w,...q.t]))},
m:[${lignes.map(l=>'"'+l+'"').join(',\n')}]};
`);
console.log(P.length,'personnages,',Q.length,'questions,',(fs.statSync(path.join(ICI,'..','base.js')).size/1024|0)+' Ko');
console.log('étiquettes sans question :',inutiles.join(' '));console.log('règles sans étiquette :',fantomes.join(' '));
if(process.argv[2]){const s={};P.forEach((p,i)=>{const k=lignes.map(l=>l[i]).join('');(s[k]??=[]).push(p.n)});const g=Object.values(s).filter(a=>a.length>1);console.log('jumeaux :',g.length,'groupes,',g.flat().length,'personnages');g.sort((a,b)=>b.length-a.length).slice(0,25).forEach(a=>console.log(' ',a.join(' = ')))}
