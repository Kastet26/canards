/* Les épreuves de la bombe : tirage, règles, répartition entre les téléphones et vérification. Aucun dessin ici (voir scene.js).
   Chaque épreuve distribue des « pages » (morceaux du mode d'emploi) et des « commandes » (ce qui agit sur la bombe).
   Règle de base : dès qu'on est deux, celui qui tient une commande n'a pas la page qui l'explique. Il faut se parler. */
{
const hasard=L=>L[Math.random()*L.length|0],melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},
  ent=(a,b)=>a+(Math.random()*(b-a+1)|0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pl=c=>c+'s',COUL=Object.keys(TEINTES);

/* distribue des morceaux : chacun va au joueur le moins chargé, en évitant ceux qui tiennent la commande liée */
class Donne{
  constructor(ids){this.m=new Map(ids.map(id=>[id,{pages:[],cmd:[],n:0}]));this.ids=ids}
  a(sauf=[]){let L=this.ids.filter(i=>!sauf.includes(i));if(!L.length)L=this.ids;return L.reduce((a,b)=>this.m.get(b).n<this.m.get(a).n?b:a)}
  cmd(x,sauf){const i=this.a(sauf),q=this.m.get(i);q.cmd.push(x);q.n++;return i}
  page(x,sauf){const i=this.a(sauf),q=this.m.get(i);q.pages.push(x);q.n++;return i}
}
let num=0;
/* socle : b = la bombe (voir ecran.js) : niv, serie, chiffre(t), erreur(M,p,pénalité,message), bien(p) */
class Epreuve{
  constructor(b){this.b=b;this.id=++num;this.fini=false;this.ids=[];this.info='';this.graine=Math.random()*1e6|0}
  membres(ids){const h=i=>{let x=this.graine;for(const ch of i)x=(x*31+ch.charCodeAt(0))>>>0;return x*2654435761>>>0};this.ids=[...ids].sort((a,b)=>h(a)-h(b));this.d=new Donne(this.ids);this.donne(this.d)}
  donne(){} action(){} tick(){}
  resolu(p){if(this.fini)return;this.fini=true;if(p)this.b.bien(p)}
}

/* ---------- 1. les fils ---------- */
class Fils extends Epreuve{
  constructor(b,j=2){super(b);const n=this.n=b.niv<2?4:b.niv<4?5:6,s=b.serie;
    do this.f=Array.from({length:n},()=>hasard(COUL));while(new Set(this.f).size<3);
    const f=this.f,nb=c=>f.filter(x=>x===c).length,der=+s[s.length-1],P=[];
    for(const c of COUL){P.push(['s’il n’y a aucun fil '+c,!nb(c)]);for(const k of[1,2])P.push(['s’il y a exactement '+(k>1?'deux fils '+pl(c):'un fil '+c),nb(c)===k])}
    for(let i=0;i<6;i++){const[a,d]=melange(COUL);P.push(['s’il y a plus de fils '+pl(a)+' que de fils '+pl(d),nb(a)>nb(d)])}
    for(let i=0;i<n;i++)P.push(['si le fil '+(i+1)+' est '+hasard(COUL),null,i]);
    for(const q of P)if(q[1]===null)q[1]=q[0].endsWith(' '+f[q[2]]);
    if(b.niv>1){const vo=[...s].some(x=>'AEIOUY'.includes(x));P.push(['si le numéro de série finit par un chiffre pair',der%2===0],['si le numéro de série finit par un chiffre impair',der%2===1],['si le numéro de série contient une voyelle',vo],['si deux fils voisins ont la même couleur',f.some((x,i)=>x===f[i+1])],['si le premier et le dernier fil ont la même couleur',f[0]===f[n-1]])}
    const vrai=melange(P.filter(q=>q[1])),faux=melange(P.filter(q=>!q[1])),k=clamp(Math.max(2+b.niv,j-1),3,6),cible=ent(0,k-1),R=[];
    for(let i=0;i<k-1;i++)R.push(i<cible?faux.pop():i===cible?vrai.pop():(Math.random()<.6?vrai:faux).pop());R.push(['sinon',true]);
    const deja=new Set();
    this.R=R.map(([t,v])=>{const A=[];for(let i=0;i<n;i++)A.push(['le fil '+(i+1),i]);for(const c of new Set(f)){const l=f.lastIndexOf(c);A.push(['le premier fil '+c,f.indexOf(c)],['le dernier fil '+c,l],['le premier fil '+c,f.indexOf(c)],['le dernier fil '+c,l])}
      const L=A.filter(a=>!deja.has(a[1])),a=hasard(L.length?L:A);deja.add(a[1]);return{t,v,at:a[0],i:a[1]}});
    this.bon=this.R.find(r=>r.v).i;this.coupe=-1}
  donne(d){const p=d.cmd({t:'pince',n:this.n});this.R.forEach((r,i)=>d.page({t:'regle',n:i+1,s:this.R.length,x:r.t[0].toUpperCase()+r.t.slice(1)+' : coupez '+r.at+'.'},[p]))}
  action(p,[i]){if(this.coupe>=0||!(i>=0&&i<this.n))return;if(i===this.bon){this.coupe=i;this.tc=this.b.T;this.resolu(p)}else{this.rate=[i,this.b.T];this.b.erreur(this,p,20,'Mauvais fil !')}}
}
Fils.nom='Les fils';Fils.txt='Un seul fil à couper. La première règle vraie est la bonne, dans l’ordre des numéros.';Fils.bas='Coupez le bon fil';Fils.duree=55;

/* ---------- 2. le gros bouton ---------- */
const MOTS=['VITE','DOUCEMENT','BOUM','ZUT'];
class Bouton extends Epreuve{
  constructor(b){super(b);this.tours=b.niv>=4?2:1;this.fait=0;this.C=melange(['rouge','bleu','jaune','vert']);const L=melange([2,3,4,5,6,7]);this.base=Object.fromEntries(this.C.map((c,i)=>[c,L[i]]));
    const m=melange([-1,1,2,0]);this.mod=Object.fromEntries(MOTS.map((w,i)=>[w,m[i]]));this.neuf()}
  neuf(){this.mot=hasard(MOTS.filter(m=>m!==this.mot));this.capot=hasard(['rouge','bleu','noir','blanc']);this.bas=false;this.anneau=''}
  get cible(){return this.base[this.anneau]+this.mod[this.mot]}
  donne(d){const p=d.cmd({t:'bouton'});for(const c of this.C)d.page({t:'anneau',c,x:this.base[c]},[p]);
    for(const m of melange(MOTS)){const v=this.mod[m];d.page({t:'p',x:'Si le bouton dit « '+m+' » : '+(v?(v>0?'ajoutez ':'enlevez ')+Math.abs(v)+' au chiffre trouvé.':'ne changez rien au chiffre trouvé.')},[p])}}
  membres(ids){super.membres(ids);this.bas=false;this.anneau=''}
  action(p,[q],t){if(this.fini)return;if(q==='d'&&!this.bas){this.bas=true;this.td=t;this.anneau=hasard(this.C.filter(c=>c!==this.anneau))}
    else if(q==='u'&&this.bas){this.bas=false;const x=this.cible;if([-.4,0,.4].some(d=>this.b.chiffre(t+d)===x)&&t-this.td>.5){this.fait++;this.b.bien(p);if(this.fait>=this.tours)this.resolu();else{this.neuf();this.b.message('Encore une fois ! Le mot a changé.')}}else this.b.erreur(this,p,20,'Lâché au mauvais moment !')}}
}
Bouton.nom='Le gros bouton';Bouton.txt='Gardez le doigt dessus : l’anneau s’allume. Sa couleur et le mot disent quand lâcher.';Bouton.bas='Appuyez, puis lâchez au bon chiffre';Bouton.duree=55;

/* ---------- 3. les symboles ---------- */
class Symboles extends Epreuve{
  constructor(b){super(b);const G=melange(GLYPHES.map((_,i)=>i)),nc=this.nc=b.niv<2?3:4,lc=6;this.k=melange(G.slice(0,4));const reste=G.slice(4);
    const bonne=[...melange(this.k)];for(const x of reste.slice(0,lc-4))bonne.splice(ent(0,bonne.length),0,x);this.ordre=bonne.filter(x=>this.k.includes(x));
    this.cols=[bonne];for(let i=1;i<nc;i++){const v=melange(this.k).slice(0,i===1?3:ent(2,3));this.cols.push(melange([...v,...melange(reste).slice(0,lc-v.length)]))}this.cols=melange(this.cols);this.fait=0}
  donne(d){const q=this.k.map(x=>[x,d.a()]).map(([x])=>x);const par=new Map();for(const x of q){const i=d.a(),o=d.m.get(i);let c=o.cmd.find(c=>c.t==='touches');if(!c)o.cmd.push(c={t:'touches',l:[]});c.l.push(x);o.n++;par.set(x,i)}
    for(const c of this.cols){const i=d.a(),o=d.m.get(i);o.pages.push({t:'col',l:c});o.n++}}
  action(p,[x]){if(this.fini||this.ordre.slice(0,this.fait).includes(x)||!this.k.includes(x))return;if(this.ordre[this.fait]===x){this.fait++;this.b.bien(p);this.tb=this.b.T;if(this.fait===4)this.resolu()}else{this.rate=[x,this.b.T];this.fait=0;this.b.erreur(this,p,20,'Mauvais ordre, on recommence !')}}
}
Symboles.nom='Les symboles';Symboles.txt='Une seule colonne contient les quatre symboles. Appuyez dessus dans son ordre, de haut en bas.';Symboles.bas='Quatre symboles, un seul ordre';Symboles.duree=60;

/* ---------- 4. les leviers ---------- */
const MOTN=['zéro','un','deux','trois','quatre','cinq'];
class Leviers extends Epreuve{
  constructor(b,n){super(b);const L=this.n=clamp(n,3,b.niv<3?4:6),der=+b.serie[b.serie.length-1];this.c=melange(COUL).slice(0,L);this.but=[];this.regles=[];
    for(let i=0;i<L;i++){let v=ent(1,9),x='sur '+v;if(b.niv>1&&i&&Math.random()<.65){const j=ent(0,i-1),e=hasard([-3,-2,-1,1,2,3].filter(e=>this.but[j]+e>=1&&this.but[j]+e<=9));v=this.but[j]+e;x=MOTN[Math.abs(e)]+' cran'+(Math.abs(e)>1?'s':'')+(e>0?' plus haut':' plus bas')+' que le '+this.c[j]}
      else if(b.niv>1&&der>0&&Math.random()<.4){v=der;x='sur le dernier chiffre du numéro de série'}
      this.but.push(v);this.regles.push('Levier '+this.c[i]+' : '+x+'.')}
    this.v=this.but.map(t=>{let v;do v=ent(1,9);while(v===t);return v});this.ordre=melange(this.c.map((_,i)=>i));this.t0=b.T;this.ok=0}
  donne(d){const o=[];for(let i=0;i<this.n;i++){const j=d.a(),q=d.m.get(j);let c=q.cmd.find(c=>c.t==='leviers');if(!c)q.cmd.push(c={t:'leviers',l:[]});c.l.push([i,this.c[i],this.v[i]]);q.n++;o[i]=j}
    for(const i of this.ordre)d.page({t:'p',x:this.regles[i]},[o[i]])}
  action(p,[i,v]){if(this.fini||!(i>=0&&i<this.n))return;this.v[i]=clamp(v|0,1,9)}
  get bons(){return this.v.filter((v,i)=>v===this.but[i]).length}
  tick(T,dt){this.ok=this.bons===this.n?this.ok+dt:0;if(this.ok>1.1)this.resolu();this.info=T-this.t0>28?this.bons+' levier'+(this.bons>1?'s':'')+' sur '+this.n+' bien placé'+(this.bons>1?'s':''):''}
}
Leviers.nom='Les leviers';Leviers.txt='Chacun règle ses leviers, mais la bonne hauteur est écrite chez quelqu’un d’autre.';Leviers.bas='Chaque levier à sa hauteur';Leviers.duree=55;

/* ---------- 5. le code ---------- */
class Code extends Epreuve{
  constructor(b){super(b);const G=melange(GLYPHES.map((_,i)=>i)),D=melange([0,1,2,3,4,5,6,7,8,9]);this.tab=G.slice(0,8).map((g,i)=>[g,D[i]]);this.p=melange(this.tab).slice(0,4).map(x=>x[0]);
    this.lampe=b.niv<3?'':hasard(['rouge','bleu','vert']);const v=this.p.map(g=>this.tab.find(t=>t[0]===g)[1]);this.but=(this.lampe==='rouge'?[...v].reverse():this.lampe==='bleu'?v.map(x=>(x+1)%10):v).join('');this.s=''}
  donne(d){const p=d.cmd({t:'clavier'});if(this.lampe){d.page({t:'p',x:'Voyant rouge : tapez le code à l’envers, du dernier chiffre au premier.'},[p]);d.page({t:'p',x:'Voyant bleu : ajoutez 1 à chaque chiffre (9 devient 0).'},[p]);d.page({t:'p',x:'Voyant vert : tapez le code tel quel.'},[p])}
    const T=melange(this.tab),n=Math.max(1,this.ids.length-1),k=clamp(n,1,8);for(let i=0;i<k;i++){const l=T.filter((_,j)=>j%k===i);const j=d.a([p]),o=d.m.get(j),e=o.pages.find(x=>x.t==='tab');if(e)e.l.push(...l);else o.pages.push({t:'tab',l});o.n+=2}}
  action(p,[q,s]){if(this.fini)return;s=String(s||'').replace(/\D/g,'').slice(0,4);this.s=s;if(q==='v'){if(s===this.but)this.resolu(p);else{this.s='';this.rate=[0,this.b.T];this.b.erreur(this,p,20,'Code refusé !')}}}
}
Code.nom='Le code secret';Code.txt='Chaque symbole cache un chiffre. Dictez le code à celui qui a le clavier.';Code.bas='Quatre symboles, quatre chiffres';Code.duree=60;

/* ---------- 6. le labyrinthe invisible ---------- */
const BORDS=[['jaune',0,-1],['rouge',1,0],['bleu',0,1],['vert',-1,0]];
class Laby extends Epreuve{
  constructor(b){super(b);const N=this.N=b.niv<4?5:6;this.dr=Array(N*N).fill(1);this.ba=Array(N*N).fill(1);const vu=new Set([0]),pile=[0];
    while(pile.length){const c=pile[pile.length-1],x=c%N,y=c/N|0,L=BORDS.map(([,a,o])=>[x+a,y+o,a,o]).filter(([X,Y])=>X>=0&&Y>=0&&X<N&&Y<N&&!vu.has(Y*N+X));if(!L.length){pile.pop();continue}const[X,Y,a,o]=hasard(L);this.ouvre(x,y,a,o);vu.add(Y*N+X);pile.push(Y*N+X)}
    for(let i=0;i<3;i++){const x=ent(0,N-2),y=ent(0,N-2);Math.random()<.5?this.ouvre(x,y,1,0):this.ouvre(x,y,0,1)}
    let best=[0,0,0];for(let e=0;e<40;e++){const a=ent(0,N*N-1),D=this.dist(a);for(let c=0;c<N*N;c++){const s=D[c]>=6&&D[c]<=9?10+Math.random():D[c]/3;if(s>best[2])best=[a,c,s]}}
    this.x=best[0]%N;this.y=best[0]/N|0;this.sx=best[1]%N;this.sy=best[1]/N|0;this.trace=[[this.x,this.y]]}
  ouvre(x,y,a,o){if(a)this.dr[y*this.N+(a>0?x:x-1)]=0;else this.ba[(o>0?y:y-1)*this.N+x]=0}
  mur(x,y,a,o){const N=this.N,X=x+a,Y=y+o;if(X<0||Y<0||X>=N||Y>=N)return true;return a?!!this.dr[y*N+(a>0?x:x-1)]:!!this.ba[(o>0?y:y-1)*N+x]}
  dist(a){const N=this.N,D=Array(N*N).fill(-1),F=[a];D[a]=0;while(F.length){const c=F.shift(),x=c%N,y=c/N|0;for(const[,u,v]of BORDS)if(!this.mur(x,y,u,v)){const k=(y+v)*N+x+u;if(D[k]<0){D[k]=D[c]+1;F.push(k)}}}return D}
  donne(d){const n=this.ids.length,N=this.N,k=n>=4?2:1,P=[],m=Math.ceil(N/2);
    for(let i=0;i<k;i++)P.push(d.page({t:'plan',N,dr:this.dr.join(''),ba:this.ba.join(''),a:i?m:0,z:k>1&&!i?m:N}));
    for(let i=0;i<4;i++){let L=this.ids.filter(q=>!P.includes(q));if(!L.length)L=this.ids;const j=L[i%L.length],o=d.m.get(j);let c=o.cmd.find(c=>c.t==='fleches');if(!c)o.cmd.push(c={t:'fleches',l:[]});c.l.push([i,BORDS[i][0]]);o.n++}}
  action(p,[i]){if(this.fini||!BORDS[i])return;const[,a,o]=BORDS[i];if(this.mur(this.x,this.y,a,o)){this.rate=[[this.x,this.y,a,o],this.b.T];this.b.erreur(this,p,10,'Aïe, un mur invisible !');return}
    this.x+=a;this.y+=o;this.trace.push([this.x,this.y]);this.b.pas();if(this.x===this.sx&&this.y===this.sy)this.resolu(p)}
}
Laby.nom='Le labyrinthe invisible';Laby.txt='Amenez le point blanc sur le carré vert. Les murs n’existent que sur le plan d’un téléphone.';Laby.bas='Attention aux murs invisibles';Laby.duree=65;

/* ---------- 7. surchauffe : tout le monde secoue ---------- */
class Chaud extends Epreuve{
  constructor(b){super(b);this.k=1;this.pic=0}
  donne(d){for(const i of this.ids)d.m.get(i).cmd.push({t:'secoue'})}
  tick(T,dt,J){const n=this.ids.length||1;let s=0;for(const i of this.ids){const p=J.get(i);if(p)s+=clamp(p.av,0,1)}s/=n;this.force=s;this.k=clamp(this.k+dt*(.02-s*.15),0,1);if(this.k<=0)this.resolu()}
}
Chaud.nom='Surchauffe !';Chaud.txt='Secouez tous vos téléphones pour refroidir la bombe. Tenez-les bien !';Chaud.bas='Secouez, secouez, secouez !';Chaud.duree=20;Chaud.tous=true;

/* ---------- 8. capteur de vibrations : plus personne ne bouge ---------- */
const POSES=['debout sur un pied','les bras bien en l’air','accroupis','en statue de la Liberté','comme un flamant rose','les genoux pliés, façon ski'];
class Fige extends Epreuve{
  constructor(b){super(b);this.k=0;this.pose=hasard(POSES);this.debut=b.T+7;this.hist=new Map()}
  donne(d){for(const i of this.ids)d.m.get(i).cmd.push({t:'fige',x:this.pose})}
  tick(T,dt,J){this.calme=T>=this.debut;this.info=this.calme?'':'Prenez la pose dans '+Math.max(1,Math.ceil(this.debut-T))+'…';for(const i of this.ids){const p=J.get(i),h=this.hist.get(i)||[];h.push(p?p.av:0);if(h.length>120)h.shift();this.hist.set(i,h);
      if(this.calme&&p&&p.av>.2){this.k=0;this.debut=T+4;this.b.erreur(this,p,10,p.n+' a bougé !');return}}
    if(this.calme){this.k+=dt/7;if(this.k>=1)this.resolu()}}
}
Fige.nom='Capteur de vibrations';Fige.txt='';Fige.bas='Plus personne ne bouge !';Fige.duree=22;Fige.tous=true;

/* ---------- 9. le final : tous ensemble ---------- */
class Final extends Epreuve{
  constructor(b){super(b);this.x=ent(3,9);this.a=ent(1,this.x-1);this.bas=new Set();this.lache=new Map();this.arme=false;this.k=0}
  donne(d){for(const i of this.ids)d.m.get(i).cmd.push({t:'doigt'});if(this.ids.length>3){d.page({t:'gros',x:this.a,y:'Premier morceau du chiffre secret. Additionnez les deux morceaux.'});const q=[...d.m].find(([,o])=>o.pages.length)[0];d.page({t:'gros',x:this.x-this.a,y:'Second morceau du chiffre secret. Additionnez les deux morceaux.'},[q])}
    else d.page({t:'gros',x:this.x,y:'Chiffre secret : lâchez TOUS quand le compte à rebours finit par ce chiffre.'})}
  membres(ids){super.membres(ids);for(const i of this.bas)if(!ids.includes(i))this.bas.delete(i);for(const i of this.lache.keys())if(!ids.includes(i))this.lache.delete(i)}
  action(p,[q],t){if(this.fini||!this.ids.includes(p.id))return;if(q==='d')this.bas.add(p.id);else if(this.bas.delete(p.id)&&this.arme){const ok=[-.55,-.25,0,.25,.55].some(d=>this.b.chiffre(t+d)===this.x);this.lache.set(p.id,t);if(!ok)this.rateTout(p,'Lâché au mauvais moment !')}}
  rateTout(p,m){this.arme=false;this.k=0;this.lache.clear();this.b.erreur(this,p,20,m)}
  tick(T,dt){const n=this.ids.length;if(!n)return;if(!this.arme){this.k=this.bas.size===n?this.k+dt/1.3:0;if(this.k>=1){this.arme=true;this.b.message('Armé ! Lâchez tous au chiffre secret.')}this.info=this.bas.size<n?'Doigts posés : '+this.bas.size+' sur '+n:'Ne lâchez plus !'}
    else{this.info='Lâchez quand le chrono finit par le chiffre secret';if(this.lache.size>=n)this.resolu();else if(this.lache.size){const t=Math.min(...this.lache.values());if(T-t>2.4){const i=this.ids.find(i=>!this.lache.has(i)),p=this.b.J.get(i);this.rateTout(p,(p?p.n:'Quelqu’un')+' n’a pas lâché !')}}}}
}
Final.nom='Le détonateur';Final.txt='Un doigt sur le téléphone, puis lâchez tous au chiffre secret';Final.bas='Tous ensemble !';Final.duree=40;Final.tous=true;

window.EPREUVES={Fils,Bouton,Symboles,Leviers,Code,Laby,Chaud,Fige,Final};
/* le programme des cinq bombes */
const PROG=[['Fils','Symboles','Final'],['Leviers','Chaud','Bouton','Final'],['Code','Laby','Fige','Fils','Final'],['Symboles','Bouton','Chaud','Laby','Leviers','Final'],['Fils','Code','Fige','Bouton','Laby','Symboles','Final']];
const PLUS=['Leviers','Code','Bouton','Fils','Symboles','Laby'];
window.programme=(niv,places)=>{const L=[...PROG[clamp(niv,1,5)-1]];if(places>1){/* deux équipes : on ajoute de quoi occuper tout le monde */const seuls=L.filter(k=>!EPREUVES[k].tous).length,aj=melange(PLUS.filter(k=>niv>3?!L.slice(0,2).includes(k):!L.includes(k))).slice(0,seuls%2?1:2);L.splice(1,0,...aj)}return L};
}
