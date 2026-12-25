/* Des captures de chaque moment du jeu, sans attendre : l'écran est mis en pause, des joueurs factices sont glissés dedans et l'horloge est avancée à la main.
   node cap.mjs dossier  (ECRAN=mur|sol  NJ=joueurs  NU=1 sans les boutons). Site servi sur 8800, relais aedes sur 8899. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,D=process.argv[2]||'.',NJ=+(E.NJ||5),B='http://127.0.0.1:8800/cachee/',R='ws://127.0.0.1:8899',err=[];
const b=await chromium.launch(),c=await b.newContext({viewport:{width:1600,height:900},deviceScaleFactor:1}),e=await c.newPage();
e.on('pageerror',x=>err.push(x.message+' '+(x.stack||'').split('\n')[1]));e.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))err.push('console '+m.text().slice(0,200))});
/* l'horloge de la page est tenue par le banc : rien n'avance tout seul pendant qu'on calcule ou qu'on photographie */
await e.addInitScript(()=>{let t=5000;performance.now=()=>t;window.__temps=d=>{t+=d*1000}});
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&!document.getElementById('charge'),null,{timeout:15000});
if(E.NU!=='0')await e.addStyleTag({content:'#barre,#geogame-barre{display:none!important}'});
await e.evaluate(()=>{window.__pause=1;const X=__ecran;window.B={cl:{connected:true,publish(){}},n:1000,
  msg(id,nom,c,x){X.recoit(SUJET+X.code+'/j/'+id,{id,n:nom,c,t:0,x:x||[]},this.cl)},
  vivants(){for(const p of X.J.values())this.msg(p.id,p.n,p.cd)},
  g(id,a,v){const p=X.J.get(id);this.msg(id,p.n,p.cd,[[++this.n,X.S.k,a,v]])},
  pas(n=1,dt=.1){for(let i=0;i<n;i++){__temps(dt);this.vivants();X.image(undefined,dt)}},
  /* aller à la prochaine étape du conducteur qui porte ce nom (et cette manche) */
  va(ph,m){X.va(X.S.R.findIndex(s=>s.ph===ph&&(m===undefined||s.m===m)));this.pas(2)},
  photo(m,rep){const s=X.S.R.find(s=>s.ph==='photo'&&s.m===m);if(rep)s.q=X.PHOTOS.find(q=>q.r===rep);X.va(X.S.R.indexOf(s))},
  devoile(p){const d=X.S.d;while(d.p<p-.004){d.p=Math.min(p,d.p+.02);this.pas(1,.12)}this.pas(8,.1)}}});
const pret=()=>e.waitForFunction(()=>{B.pas(1,.05);return!!__ecran.S.d.im},null,{timeout:15000});
const clic=async n=>{await e.evaluate(()=>B.pas(1,.016));await e.screenshot({path:`${D}/${n}.jpg`,type:'jpeg',quality:88});console.log(n)};
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno'];
await e.evaluate(()=>B.pas(30,.1));await clic('attente-vide');
await e.evaluate(([N,n])=>{for(let i=0;i<n;i++)B.msg('j'+i,N[i],i);B.pas(5);for(let i=0;i<n;i++)if(i%3!==1)B.g('j'+i,'P',1);B.pas(3,.02)},[NOMS,NJ]);await clic('attente');
await e.evaluate(()=>{for(const p of __ecran.J.values())B.g(p.id,'P',1);B.pas(30,.1)});await e.evaluate(()=>B.pas(8,.1));await clic('generique');
/* des scores pour la suite */
await e.evaluate(()=>{let i=0;for(const p of __ecran.J.values()){p.sc=p.va=[1840,1310,960,420,-180,2250,640,90,-420,1500,770,300][i++]}});
await e.evaluate(()=>{B.va('annonce',0);B.pas(25,.1)});await clic('annonce-1');
const VUES=[[0,'un perroquet',[.3,.62]],[1,'une pastèque',[.25,.6]],[2,'un phare',[.2,.6]],[3,'un zèbre',[.3,.75]],[4,'une tortue',[.35,.7]],[5,'un hibou',[.3,.6]]];
for(const[m,rep,P]of VUES){await e.evaluate(([m,rep])=>B.photo(m,rep),[m,rep]);await pret();for(const p of P){await e.evaluate(p=>B.devoile(p),p);await clic(`photo-${m+1}-${Math.round(p*100)}`)}
  if(m===0){ /* quelqu'un buzze, les autres parient ; il se trompe ; un autre trouve */
    await e.evaluate(()=>{const X=__ecran;B.g('j1','B',X.now());B.pas(6,.1);B.g('j0','Y',1);B.g('j2','Y',0);if(X.J.has('j3'))B.g('j3','Y',0);B.pas(20,.1)});await clic('main');
    await e.evaluate(()=>{const X=__ecran,d=X.S.d;B.g('j1','O',(d.b+1)%6);B.pas(6,.1)});await clic('main-repondu');
    await e.evaluate(()=>B.pas(10,.1));await clic('rate');await e.evaluate(()=>B.pas(45,.1));await clic('apres-erreur');
    await e.evaluate(()=>{const X=__ecran,d=X.S.d;B.g('j0','B',X.now());B.pas(8,.1);B.g('j2','Y',1);B.g('j0','O',d.b);B.pas(29,.1)});await clic('reponse-debut');await e.evaluate(()=>B.pas(28,.1));await clic('reponse')}
  if(m===5){await e.evaluate(()=>{const X=__ecran,d=X.S.d;B.g('j0','B',X.now());B.g('j2','B',X.now());B.pas(5,.1);B.g('j0','O',d.b);B.pas(10,.1)});await clic('sprint-reponses');
    await e.evaluate(()=>{__ecran.finPhoto();B.pas(45,.1)});await clic('sprint-reponse')}}
await e.evaluate(()=>{B.va('classement',0);B.pas(30,.1)});await clic('classement');
await e.evaluate(()=>{B.va('annonce',5);B.pas(25,.1)});await clic('annonce-6');
await e.evaluate(()=>{B.va('victoire');B.pas(25,.1)});await clic('victoire');
await e.evaluate(()=>{B.va('fin');B.pas(45,.1)});await clic('fin');
console.log(err.length?'ERREURS\n'+[...new Set(err)].join('\n'):'aucune erreur');await b.close();process.exit(err.length?1:0);
