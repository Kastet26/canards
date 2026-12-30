/* Un seul QR code par soirée : les invités le scannent une fois, puis leur téléphone suit l'écran de jeu en jeu.

   L'écran (toute page Geogame du PC : accueil, salon, jeux avec ou sans téléphones) annonce toutes les 2 secondes, sur le sujet de la
   soirée, ce qu'il montre : le jeu ouvert et son code de salle. Chaque téléphone écoute ce sujet, quelle que soit la page où il se
   trouve, et ouvre la manette du jeu annoncé. Entre deux jeux, ou pendant un jeu sans téléphone, il attend dans salon/m.html.

   Chargé par lib/app.js sur les écrans et par relais.js sur les téléphones. Dans un jeu à téléphones, l'annonce emprunte les liaisons
   que le jeu a déjà ouvertes avec brancheRelais ; ailleurs, ce fichier ouvre les siennes, seulement si des téléphones suivent.
   Les applis « toute la soirée » (lib/applis.js) s'annoncent en plus sur leur propre sujet : le téléphone qui est dans l'une d'elles y reste
   quand l'écran en montre une autre. Seul un vrai jeu l'emmène, et il revient ensuite à son appli.
   Sujets : jeuxausol-soiree-v1/<code>/e (annonces de l'écran), jeuxausol-soiree-v1/<code>/a/<dossier> (applis de soirée ouvertes),
   jeuxausol-soiree-v1/<code>/p/<id> (invités qui attendent au salon). */
(()=>{
const RACINE=new URL('../',document.currentScript.src),PARAM=new URLSearchParams(location.search),ESSAI=PARAM.get('relais'),ECR=window.ECRAN,
  SUJ='jeuxausol-soiree-v1/',CLE='geogame_soiree',ACTIF='geogame_actif',
  /* les mêmes relais, dans le même ordre, que relais.js (que les jeux sans téléphone ne chargent pas) */
  RELAIS=ESSAI?[ESSAI]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'],
  /* la page ouverte : « ./ » pour la course de canards, « dragon/ », « salon/ »… */
  ICI=location.pathname.slice(RACINE.pathname.length).replace(/[^/]*$/,'')||'./';
const lit=(k)=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const ouvre=url=>mqtt.connect(url,{clientId:'gs'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});
const propre=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12);
/* une page à part (<html data-seul> : la table du repas, la hotte de la cuisine) : son téléphone la commande et y reste, même si un autre écran de la soirée
   lance un jeu ; et l'écran annonce aux invités qu'il n'a pas de jeu pour eux */
const SEUL=document.documentElement.hasAttribute('data-seul');
ECR?ecran():telephone();

/* ================= sur l'écran ================= */
function ecran(){
  const MENU=/\/menu\.html$/.test(location.pathname),SALLE=ICI==='salon/',ENSEMBLE=ICI==='ensemble/',RANG=MENU||SALLE||ENSEMBLE?1:2,
    /* dans un cadre de ensemble/, c'est la page qui les réunit qui annonce ; l'appli n'annonce qu'elle-même.
       Le cadre « geogame-jeu » est le jeu que cette page lance : lui annonce comme s'il était seul dans la fenêtre, et les téléphones le suivent. */
    CADRE=window!==parent&&window.name!=='geogame-jeu',appli=()=>!!window.APPLIS&&APPLIS.est(ICI),MOI=Math.random().toString(36).slice(2),
    L='ABCDEFGHJKLMNPQRSTUVWXYZ',neuf=()=>[...Array(4)].map(()=>L[Math.random()*L.length|0]).join('');
  let s=lit(CLE);if(!/^[A-Z]{4}$/.test(s.code||'')){s={code:neuf(),vu:0};ecrit(CLE,s)}
  const code=s.code,liaisons=new Set(),invites=new Map(),suivis=[];let salle='',vuEcrit=0,relaisOk=-1;

  /* deux fenêtres Geogame ouvertes sur le même PC : une seule annonce. Un jeu l'emporte sur l'accueil, puis la dernière ouverte ou
     touchée. Une fenêtre fermée ou cachée laisse la place. */
  const cache=()=>document.visibilityState!=='visible';
  function prend(geste){if(CADRE)return false;const a=lit(ACTIF),libre=!a.id||Date.now()-(a.t||0)>6000||a.h;
    if(a.id===MOI||(!cache()&&(libre||(geste&&RANG>=a.rg)))){ecrit(ACTIF,{id:MOI,rg:RANG,t:Date.now(),h:cache()?1:0});return true}return!a.id}
  prend(true);
  addEventListener('focus',()=>{prend(true);annonce()});addEventListener('pageshow',e=>{if(e.persisted)prend(true)});
  document.addEventListener('visibilitychange',()=>{prend(!cache());annonce()});
  addEventListener('pagehide',()=>{const a=lit(ACTIF);if(a.id===MOI)ecrit(ACTIF,{...a,t:0})});

  /* le nom du jeu sans téléphone : celui de la carte touchée à l'accueil, sinon le titre de la page */
  if(MENU)addEventListener('click',e=>{const a=e.target.closest?.('a.jeu');if(a)try{sessionStorage.setItem('geogame_carte',JSON.stringify([a.href,a.querySelector('h2')?.textContent||'']))}catch(e){}},true);
  let titre=document.title;try{const c=JSON.parse(sessionStorage.getItem('geogame_carte'));if(c&&new URL(c[0]).href.split('#')[0]===location.href.split('#')[0]&&c[1])titre=c[1]}catch(e){}
  const quoi=()=>salle?{j:ICI,c:salle,a:titre,...(appli()?{s:1}:{})}:{j:'salon/',c:'',a:RANG===1?'':titre,...(ENSEMBLE?{s:1}:{})};
  function annonceAppli(l,fin){if(!appli()||!salle||fin&&APPLIS.copie)return;const t=JSON.stringify(fin?{j:ICI,fin:1}:{j:ICI,c:salle});
    for(const x of l?[l]:liaisons)if(x.c.connected&&!x.c.disconnecting)x.c.publish(SUJ+code+'/a/'+ICI.slice(0,-1),t,{qos:0})}
  setInterval(()=>annonceAppli(),3000);addEventListener('pagehide',()=>annonceAppli(null,true));addEventListener('pageshow',e=>{if(e.persisted)annonceAppli()});
  function annonce(l){if(!prend(false)||(window.GEO_LIAISONS&&!salle&&!SALLE&&!SEUL))return;const t=JSON.stringify({...quoi(),mur:ECR.mur?1:0});
    for(const x of l?[l]:liaisons){if(x.c.disconnecting){liaisons.delete(x);continue}if(x.c.connected)x.c.publish(SUJ+code+'/e',t,{qos:0})}}
  setInterval(()=>{annonce();const T=Date.now();let parti=false;for(const[id,p]of invites)if(T-p.vu>13000){invites.delete(id);parti=true}if(parti)previens()},2000);
  const previens=()=>{for(const f of suivis)f([...invites.values()])};
  function telephoneVu(){const T=Date.now();if(T-vuEcrit>60000){vuEcrit=T;ecrit(CLE,{...lit(CLE),vu:T})}}

  /* un jeu à téléphones nous confie ses liaisons (relais.js) : son code de salle se lit dans le premier sujet qu'il écoute */
  function branche(l){const c=/\/([A-Z]{4})\/[a-z]\/\+$/.exec(l.sujets[0]||'');if(c)salle=c[1];liaisons.add(l);
    l.c.on('connect',()=>{annonce(l);annonceAppli(l)});l.c.on('message',t=>{if(/\/[a-z]\/[^/]+$/.test(t))telephoneVu()});if(l.c.connected){annonce(l);annonceAppli(l)}}
  /* partout ailleurs on ouvre les nôtres, et l'accueil comme le salon notent qui attend */
  function connecte(){RELAIS.forEach((url,i)=>{const c=ouvre(url),l={c,url,sujets:[]};liaisons.add(l);
    c.on('connect',()=>{if(relaisOk<0||i<relaisOk){relaisOk=i;previens()}if(RANG===1)c.subscribe(SUJ+code+'/p/+',{qos:0});annonce(l)});
    c.on('message',(t,p)=>{let m;try{m=JSON.parse(p.toString())}catch(e){return}if(!m||typeof m.id!=='string'||t!==SUJ+code+'/p/'+m.id||(invites.size>=40&&!invites.has(m.id)))return;
      const n=propre(m.n),a=invites.get(m.id),k=(m.c|0)%12;invites.set(m.id,{id:m.id,n,c:k,vu:Date.now()});telephoneVu();if(!a||a.n!==n||a.c!==k)previens()})})}
  const ici=!window.GEO_LIAISONS||SALLE;
  if(ici&&(RANG===1||Date.now()-(s.vu||0)<12*3600e3)){if(window.mqtt)connecte();else{const x=document.createElement('script');x.src=RACINE+'lib/mqtt.min.js';x.onload=connecte;document.head.append(x)}}

  /* la clé de la soirée (lib/applis.js), tant qu'une appli de soirée sert */
  const cle=()=>{const s=lit(CLE);return s.k&&s.code===code&&Date.now()-(s.kt||0)<14*3600e3?'-'+s.k:''};
  window.SALON={code,branche,suit(f){suivis.push(f);f([...invites.values()])},get relais(){return relaisOk},
    /* le lien du QR code de la soirée ; celui de chaque jeu (relais.js) porte le même code et marche donc aussi bien */
    lien:()=>RACINE+'salon/m.html?p='+code+(ESSAI?'&relais='+encodeURIComponent(ESSAI):'')+(ECR.mur?'&ecran=mur':'')+'#-'+Math.max(0,relaisOk)+cle(),
    nouvelle(){ecrit(CLE,{code:neuf(),vu:0});location.reload()}};
  for(const l of window.GEO_LIAISONS||[])branche(l);
  dispatchEvent(new Event('salon'));
}

/* ================= sur le téléphone ================= */
function telephone(){
  const code=(PARAM.get('p')||'').toUpperCase();if(SEUL||!/^[A-Z]{4}$/.test(code)){window.SALON={branche(){}};return}
  const h=location.hash.slice(1).split('-'),salle=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),SUJET_E=SUJ+code+'/e',SUJET_A=SUJ+code+'/a/',AUX=ICI==='salon/';
  const tous=new Set();let n=(+h[1]||0)%RELAIS.length,mien=null,mienDepuis=0,vu=Date.now(),recu=false,patience=7000,part=0,parti=false,surEtat=null,dernier=null,jeuVu=0;

  /* ce que l'écran annonce : on ne va que vers un dossier du site, avec un code de quatre lettres */
  function entend(m,url){if(!m||parti||typeof m.j!=='string'||!/^(\.|[a-z0-9-]{1,30})\/$/.test(m.j)||(m.j!=='salon/'&&!/^[A-Z]{4}$/.test(m.c||'')))return;
    vu=Date.now();recu=true;patience=7000;
    /* une appli de soirée passe après un jeu en cours, et le téléphone qui est dans l'une d'elles y reste */
    const P=window.APPLIS,app=m.s===1;if(!app&&m.j!=='salon/')jeuVu=vu;else if(P&&P.vivante()&&!(m.j===ICI&&m.c===salle)){clearTimeout(part);part=0;return}
    if(app&&(vu-jeuVu<9000||(P&&AUX&&m.j!=='salon/'&&!P.retour(m.j))))return;
    dernier=m;
    if(m.j===ICI&&(AUX||m.c===salle)){clearTimeout(part);part=0;if(surEtat)surEtat(m);return}
    /* un jeu : tout de suite. Le salon : on laisse 3 secondes, le temps que l'écran passe d'un jeu à l'autre. */
    if(m.j!=='salon/'){clearTimeout(part);part=0;va(m,url)}else if(!part)part=setTimeout(()=>va(m,url),3000)}
  function va(m,url){if(parti)return;parti=true;const u=new URL(m.j+'m.html',RACINE);
    u.search='?p='+code+(ESSAI?'&relais='+encodeURIComponent(ESSAI):'')+(m.mur?'&ecran=mur':'');u.hash=(m.c||'')+'-'+Math.max(0,RELAIS.indexOf(url));
    if(m.j!=='salon/')try{sessionStorage.setItem('geogame_suivi',m.a||'1')}catch(e){}
    if(u.href.split('#')[0]===location.href.split('#')[0]){history.replaceState(null,'',u.href);location.reload()}else location.replace(u.href)}

  /* l'annonce passe par la liaison du jeu dès qu'il en a une ; sinon (accueil du jeu, salon, liaison coupée) par la nôtre */
  function ecoute(c,url){tous.add(c);const S=window.APPLIS?[SUJET_E,SUJET_A+'+']:[SUJET_E];c.on('connect',()=>c.subscribe(S,{qos:0}));if(c.connected)c.subscribe(S,{qos:0});
    c.on('message',(t,p)=>{if(t.startsWith(SUJET_A)&&window.APPLIS){let m;try{m=JSON.parse(p.toString())}catch(e){return}if(t!==SUJET_A+String(m&&m.j).slice(0,-1))return;vu=Date.now();
        if(APPLIS.entend(m,url)&&APPLIS.retour(m.j)&&vu-jeuVu>9000)va(m,url);return}
      if(t!==SUJET_E)return;if(mien&&c!==mien&&!AUX)ferme();let m;try{m=JSON.parse(p.toString())}catch(e){return}entend(m,url)})}
  const ferme=()=>{if(mien){const c=mien;mien=null;tous.delete(c);try{c.end(true)}catch(e){}}};
  function ouvrir(){ferme();const url=RELAIS[n%RELAIS.length];mien=ouvre(url);mienDepuis=Date.now();ecoute(mien,url);mien.on('connect',()=>signale())}
  /* silence de l'écran : on essaie le relais suivant, de moins en moins souvent */
  setInterval(()=>{const T=Date.now(),d=mien&&!mien.connected?Math.min(5000,patience):patience;if(document.visibilityState!=='visible'||T-vu<d||(mien&&T-mienDepuis<d))return;if(mien){n++;if(n%RELAIS.length===0)patience=Math.min(60000,patience*1.6)}ouvrir()},1000);
  /* le téléphone sort de veille : on demande tout de suite où en est la soirée */
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-vu>4500){patience=7000;ouvrir()}});
  addEventListener('pageshow',e=>{if(e.persisted){parti=false;ouvrir()}});
  ouvrir();

  /* au salon, le téléphone dit qui il est, pour que l'écran affiche son prénom */
  let moi=null;function signale(){if(moi&&mien&&mien.connected)mien.publish(SUJ+code+'/p/'+moi.id,JSON.stringify(moi),{qos:0})}
  if(AUX)setInterval(()=>{if(document.visibilityState==='visible')signale()},4000);
  window.SALON={code,branche(l){ecoute(l.c,l.url)},presente(o){moi=o;signale()},
    /* un mot à la soirée, sur toutes les liaisons ouvertes (le buzzer de lib/applis.js) : rend le nombre de liaisons qui l'ont pris */
    dit(s,t){let k=0;for(const c of tous)if(c.connected&&!c.disconnecting){c.publish(SUJ+code+'/'+s,t,{qos:0});k++}return k},surEtat(f){surEtat=f;if(dernier)f(dernier)},get lie(){return!!(mien&&mien.connected)},get recu(){return recu&&Date.now()-vu<12000}};
  for(const l of window.GEO_LIAISONS||[])SALON.branche(l);

  /* on arrive d'un autre jeu : le dire, jusqu'au premier appui */
  let nom='';try{nom=sessionStorage.getItem('geogame_suivi')||'';sessionStorage.removeItem('geogame_suivi')}catch(e){}
  if(nom&&!AUX){const e=document.createElement('div');e.setAttribute('role','status');e.textContent='Nouveau jeu !';
    e.style.cssText='position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;max-width:92vw;white-space:nowrap;padding:8px 18px;border-radius:999px;background:#ffcf50;color:#2a1a06;font:800 15px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.45);pointer-events:none;transition:opacity .4s';
    const pose=()=>document.body.append(e);document.body?pose():addEventListener('DOMContentLoaded',pose);
    const fin=()=>{e.style.opacity=0;setTimeout(()=>e.remove(),500)};addEventListener('pointerdown',fin,{once:true});setTimeout(fin,4500);}
  dispatchEvent(new Event('salon'));
}
})();
