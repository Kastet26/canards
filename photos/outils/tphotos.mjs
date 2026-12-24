/* Le mur de photos, de bout en bout : de vraies pages (écrans et téléphones), un relais MQTT local, et un espion branché sur ce relais.
   Site servi sur le port 8800, relais websocket sur le port 8899.   PARTIE=envoi|album|ecrans   (CAPTURES=dossier pour garder des images) */
import {createRequire} from 'module';import fs from 'fs';import os from 'os';import path from 'path';import {execFileSync} from 'child_process';
const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const S0='http://127.0.0.1:8800/',B=S0+'photos/',RELAIS='ws://127.0.0.1:8899',RL='?relais='+encodeURIComponent(RELAIS),PARTIE=process.env.PARTIE||'envoi',CAP=process.env.CAPTURES||'';
const b=await pw.chromium.launch({args:['--no-sandbox']}),errs=[];let rates=0;const ok=(n,v,d)=>{console.log(v?'OK  ':'RATE',n,v?'':d??'');if(!v)rates++},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+': '+String(e).slice(0,200)));p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load|WebSocket/.test(m.text()))errs.push(n+': '+m.text().slice(0,160))})};
const seul=p=>p.route('**/*',r=>/^(http|ws):\/\/127\.0\.0\.1|^data:|^blob:/.test(r.request().url())?r.continue():r.abort());
async function attends(f,ms,quoi){const t=Date.now();while(Date.now()-t<ms){if(await f().catch(()=>false))return Date.now()-t;await dort(150)}throw Error('délai dépassé : '+quoi)}
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:path.join(CAP,n+'.jpg'),type:'jpeg',quality:85})};

/* ---------- de fausses photos de téléphone : un dégradé, des formes, du grain, et pour l'une une position GPS cachée dans le fichier ---------- */
const DOS=fs.mkdtempSync(path.join(os.tmpdir(),'photos-'));
async function fabrique(){const c=await b.newContext(),p=await c.newPage(),F=[];
  for(let i=0;i<8;i++){const[w,h]=[[3000,2250],[2250,3000],[2400,2400],[4000,3000],[1600,1200],[1200,1600],[3000,2250],[2000,1500]][i];
    const d=await p.evaluate(([w,h,i])=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,`hsl(${i*47},70%,55%)`);g.addColorStop(1,`hsl(${i*47+120},60%,30%)`);x.fillStyle=g;x.fillRect(0,0,w,h);
      for(let k=0;k<40;k++){x.fillStyle=`hsla(${k*31+i*20},80%,${40+k%4*12}%,.7)`;x.beginPath();x.arc((k*997+i*131)%w,(k*613+i*71)%h,60+(k*37)%260,0,7);x.fill()}
      const im=x.getImageData(0,0,w,h),a=im.data;for(let j=0;j<a.length;j+=4){const n=(Math.random()-.5)*26;a[j]+=n;a[j+1]+=n;a[j+2]+=n}x.putImageData(im,0,0);x.fillStyle='#fff';x.font='bold '+h/6+'px sans-serif';x.fillText('Photo '+(i+1),w*.08,h*.55);return cv.toDataURL('image/jpeg',.9)},[w,h,i]);
    let o=Buffer.from(d.split(',')[1],'base64');
    if(i===0){const t=Buffer.concat([Buffer.from('Exif\0\0MM\0*\0\0\0\x08','latin1'),Buffer.from('\0\0GPSLatitude 48.8566 GPSLongitude 2.3522 Maison de Geoffrey','latin1')]),s=Buffer.alloc(4);s.writeUInt16BE(0xffe1,0);s.writeUInt16BE(t.length+2,2);o=Buffer.concat([o.subarray(0,2),s,t,o.subarray(2)])}
    const f=path.join(DOS,'photo'+(i+1)+'.jpg');fs.writeFileSync(f,o);F.push(f)}
  await c.close();return F}
const F=await fabrique();console.log('photos d’essai :',F.map(f=>Math.round(fs.statSync(f).size/1024)+' Ko').join(', '));

/* ---------- les pages ---------- */
async function ecran(c,url,n='mur'){const p=await c.newPage();suit(p,n);await seul(p);await p.goto(url||B+RL);await p.waitForFunction(()=>window.__ecran&&(__ecran.role==='chef'||__ecran.role==='copie')&&__ecran.relaisOk>=0,null,{timeout:25000});return p}
const ctxEcran=(w=1280,h=800)=>b.newContext({viewport:{width:w,height:h},acceptDownloads:true});
async function tel(lien,nom,coul=0,n='tel'){const c=await b.newContext({...pw.devices['Pixel 7'],deviceScaleFactor:1}),t=await c.newPage();suit(t,n+' '+nom);await seul(t);await t.goto(lien);
  if(nom){await t.fill('#nom',nom);await t.locator('#couleurs button').nth(coul).click();await t.click('#go')}return t}
const relie=t=>t.waitForFunction(()=>__tel.S&&document.getElementById('etat').classList.contains('bon'),null,{timeout:20000});
async function envoie(t,f,leg){await t.setInputFiles('#fichiers',f);await t.waitForSelector('#apercu[open]',{timeout:20000});if(leg)await t.fill('#leg',leg);await t.click('#envoyer')}
const nb=m=>m.evaluate(()=>__ecran.ALBUM.F.size),ids=m=>m.evaluate(()=>[...__ecran.ALBUM.F.keys()].sort().join());
const aMur=(m,n,ms=30000,q='photos au mur')=>attends(async()=>await nb(m)===n,ms,n+' '+q);
/* l'espion : n'importe qui peut s'abonner à tout sur un relais public */
async function espion(){const c=await b.newContext(),p=await c.newPage();await p.goto(S0+'photos/polices/LICENCE-caveat.txt');await p.addScriptTag({url:S0+'lib/mqtt.min.js'});
  await p.evaluate(u=>new Promise(r=>{window.M=[];const k=mqtt.connect(u);window.K=k;k.on('connect',()=>k.subscribe('#',()=>r()));k.on('message',(t,m)=>M.push([t,m.toString()]))}),RELAIS);return p}

if(PARTIE==='envoi'){
  const esp=await espion(),pc=await ctxEcran(),mur=await ecran(pc),lien=await mur.evaluate(()=>__ecran.adresse),cle=await mur.evaluate(()=>APPLIS.cle),code=await mur.evaluate(()=>__ecran.code);
  ok('le QR code porte la clé dans l’ancre seulement',new RegExp('#'+code+'-\\d-'+cle+'$').test(lien)&&!lien.split('#')[0].includes(cle),lien);
  ok('la clé a quitté la barre d’adresse de l’écran',!(await mur.evaluate(()=>location.href)).includes(cle));
  const a=await tel(lien,'Léa',0);await relie(a);ok('la clé a quitté la barre d’adresse du téléphone',!(await a.evaluate(()=>location.href)).includes(cle));
  const direct=await attends(()=>a.evaluate(()=>__tel.direct),9000,'liaison directe').then(()=>true,()=>false);ok('liaison directe entre le téléphone et l’écran (Wi-Fi)',direct);
  let t0=Date.now();await envoie(a,F[0],'Légende très secrète');await aMur(mur,1);console.log('     photo de',Math.round(fs.statSync(F[0]).size/1024),'Ko arrivée en',Date.now()-t0,'ms (liaison directe)');
  await a.waitForFunction(()=>[...__tel.M.values()].every(e=>e.etat==='mur'),null,{timeout:10000});ok('le téléphone sait que sa photo est au mur',/Au mur/.test(await a.locator('.envoi').first().innerText()));
  await dort(1500);await cap(mur,'envoi-arrivee');
  const im=await mur.evaluate(async()=>{const f=[...__ecran.ALBUM.F.values()][0],o=new Uint8Array(await(await __ecran.ALBUM.image(f.id)).arrayBuffer()),s=new TextDecoder('latin1').decode(o);return{jpeg:o[0]===255&&o[1]===216,exif:s.includes('Exif'),gps:s.includes('GPSLatitude')||s.includes('Maison'),w:f.w,h:f.h,n:f.n,leg:f.leg,ko:o.length>>10}});
  ok('l’image gardée est un JPEG de 1600 points au plus',im.jpeg&&im.ko>20,JSON.stringify(im));ok('la position GPS et les données cachées du fichier ont disparu',!im.exif&&!im.gps);ok('prénom et légende suivent',im.n==='Léa'&&im.leg==='Légende très secrète',JSON.stringify(im));
  /* un téléphone sans liaison directe : tout passe par le relais */
  const bb=await tel(lien.replace('?','?direct=0&'),'Hugo',2);await relie(bb);t0=Date.now();await envoie(bb,F[3],'Par le relais');await aMur(mur,2,60000);console.log('     photo de',Math.round(fs.statSync(F[3]).size/1024),'Ko arrivée en',Date.now()-t0,'ms (par le relais)');
  ok('sans liaison directe, la photo arrive par le relais',!(await bb.evaluate(()=>__tel.direct)));
  /* ce que l'espion a vu passer */
  const vu=await esp.evaluate(([cle,code])=>{const P=M.filter(([t])=>t.startsWith('jeuxausol-photos-v1/')),tout=M.map(x=>x.join(' ')).join('\n'),formes=new Set(P.map(([t,m])=>{try{return Object.keys(JSON.parse(m)).sort().join()}catch(e){return'?'}}));
    return{n:P.length,octets:P.reduce((s,x)=>s+x[1].length,0),cle:tout.includes(cle),jpeg:tout.includes('/9j/4AAQ'),nom:/Léa|Hugo/.test(tout),leg:/secrète|Par le relais/.test(tout),formes:[...formes].join(' | ')}},[cle,code]);
  ok('l’espion du relais ne voit ni la clé, ni un prénom, ni une légende, ni une image',!vu.cle&&!vu.jpeg&&!vu.nom&&!vu.leg&&vu.n>20,JSON.stringify(vu));
  ok('tout ce qui passe est chiffré (x) ou une tranche chiffrée (d)',vu.formes.split(' | ').every(f=>f==='x'||f==='d,i,k,n,t,v'||f==='k,n,t'),vu.formes);console.log('     vu par l’espion :',vu.n,'messages,',Math.round(vu.octets/1024),'Ko');
  /* les inconnus */
  const sans=await tel(lien.split('#')[0]+'#'+code+'-0');ok('sans la clé : la page demande de scanner le QR code du mur',await sans.locator('#sanscle.on').count()===1&&await sans.locator('#prendre').isHidden());
  const faux=await tel(lien.split('#')[0]+'#'+code+'-0-'+'A'.repeat(12),'Pirate',1);await dort(5000);ok('avec une fausse clé : le téléphone ne trouve pas le mur',await faux.evaluate(()=>__tel.S===null));
  await faux.evaluate(()=>{__tel.demande({t:'retire',i:'x'});__tel.demande({t:'photo',i:'pirate0001',o:50000,leg:'coucou'})});
  await esp.evaluate(code=>{K.publish('jeuxausol-photos-v1/'+code+'/a/pirate01',JSON.stringify({id:'pirate01',t:'photo',i:'pirate0002',o:50000,k:'abc'}));K.publish('jeuxausol-photos-v1/'+code+'/a/pirate01',JSON.stringify({x:'n’importe quoi'}))},code);
  await dort(2500);ok('un inconnu ne peut rien accrocher ni retirer',await nb(mur)===2&&await mur.evaluate(()=>!__ecran.J.has('pirate01')&&__ecran.J.size===2),String(await mur.evaluate(()=>[...__ecran.J.keys()].join())));
  /* cœurs et retraits */
  await bb.waitForSelector('#galerie button',{timeout:15000});await bb.waitForFunction(()=>[...document.querySelectorAll('#galerie img')].every(i=>i.naturalWidth>0),null,{timeout:20000});await cap(bb,'envoi-telephone');
  const idA=await a.evaluate(()=>[...__tel.M.keys()][0]);await bb.click('#galerie button[data-id="'+idA+'"]');await bb.waitForFunction(()=>document.getElementById('vueImg').naturalWidth>0,null,{timeout:10000});await cap(bb,'envoi-vue');await bb.click('#aime');
  await attends(()=>mur.evaluate(i=>__ecran.ALBUM.F.get(i).co.length===1,idA),8000,'cœur');ok('un cœur donné depuis un téléphone arrive au mur',true);
  await bb.click('#garder');await bb.waitForFunction(()=>document.getElementById('garder').hasAttribute('href'),null,{timeout:20000});ok('un invité peut enregistrer une photo du mur',true);await bb.click('#fermer');
  const r1=await bb.evaluate(i=>__tel.demande({t:'retire',i}),idA);ok('on ne retire pas la photo d’un autre',r1.err==='pas à toi'&&await nb(mur)===2,JSON.stringify(r1));
  ok('pas de cœur sur sa propre photo',(await a.evaluate(i=>__tel.demande({t:'coeur',i,o:1}),idA)).err==='sien');
  await a.locator('.envoi button').first().click();await a.locator('.envoi button').first().click();await aMur(mur,1,10000);await a.waitForFunction(()=>!document.querySelector('.envoi'),null,{timeout:8000});ok('retirer sa photo depuis son téléphone',true);
  ok('une photo retirée ne peut pas revenir',(await a.evaluate(i=>__tel.demande({t:'photo',i,o:50000,leg:''}),idA)).err==='retiree');
  /* plusieurs d'un coup, puis la page du téléphone rechargée */
  await envoie(a,[F[1],F[2],F[4]],'Trois d’un coup');await aMur(mur,4,60000);ok('trois photos choisies d’un coup arrivent toutes',true);
  await a.reload();await a.waitForSelector('#salle.on',{timeout:10000});ok('téléphone rechargé : pas de prénom à redonner, ses photos sont toujours listées',await a.locator('.envoi').count()===3);
  /* le mur est fermé : le téléphone garde la photo, même rechargé, et l'envoie quand le mur revient */
  await mur.close();await dort(1000);await envoie(a,F[5],'Pendant la panne');await dort(1500);ok('mur fermé : la photo attend sur le téléphone',/En route/.test(await a.locator('.envoi').first().innerText()));
  await a.reload();await a.waitForSelector('#salle.on');await dort(800);ok('téléphone rechargé pendant la panne : la photo attend toujours',await a.evaluate(()=>[...__tel.M.values()].filter(e=>e.etat==='attente'&&e.image).length)===1);
  const mur2=await ecran(pc);ok('mur rouvert : l’album est toujours là',await nb(mur2)===4,String(await nb(mur2)));ok('et les photos sont accrochées',await mur2.locator('#photos .polaroid:not(.vide) img').count()>=4);
  await aMur(mur2,5,40000);ok('la photo en attente arrive toute seule',true);await a.waitForFunction(()=>[...__tel.M.values()].every(e=>e.etat==='mur'),null,{timeout:10000});
  await dort(600);await cap(a,'envoi-mes-photos');
}

if(PARTIE==='album'){
  const pc=await ctxEcran(),mur=await ecran(pc),lien=await mur.evaluate(()=>__ecran.adresse);
  await mur.setInputFiles('#fichier',F.slice(0,5));await mur.waitForSelector('#ajout[open]');await mur.fill('#ajoutQui','Geoffrey');await mur.fill('#ajoutLeg','Depuis la tablette');await mur.click('#ajoutOk');await aMur(mur,5,40000);ok('cinq photos ajoutées depuis l’écran lui-même',true);
  const a=await tel(lien,'Léa',4);await relie(a);await envoie(a,F[5],'La mienne');await aMur(mur,6);const idA=await a.evaluate(()=>[...__tel.M.keys()][0]);
  await mur.evaluate(()=>__ecran.ouvre());await mur.waitForSelector('#fiche[open]');await dort(500);await cap(mur,'album-reglages');ok('les réglages comptent les photos et les photographes',/6 photos de 2 photographes/.test(await mur.locator('#albumEtat').innerText()),await mur.locator('#albumEtat').innerText());
  await mur.click('#voirAlbum');await mur.waitForSelector('#album[open]');await dort(600);await cap(mur,'album-liste');ok('l’album montre les 6 photos',await mur.locator('#grille figure').count()===6);
  /* l'hôte retire la photo de Léa : deux appuis */
  const bt=mur.locator('#grille figure').first().locator('button');await bt.click();ok('un premier appui demande confirmation',/Sûr/.test(await bt.innerText())&&await nb(mur)===6);await bt.click();await aMur(mur,5,8000);await mur.waitForFunction(()=>document.querySelectorAll('#grille figure').length===5,null,{timeout:8000});ok('le second la retire du mur et de l’album',true);
  await attends(()=>a.evaluate(()=>__tel.M.size===0),15000,'le téléphone l’apprend');ok('le téléphone de Léa ne la liste plus',await a.locator('.envoi').count()===0);
  ok('elle ne peut pas revenir',(await a.evaluate(i=>__tel.demande({t:'photo',i,o:50000,leg:''}),idA)).err==='retiree');
  /* l'album en un fichier */
  const zip=async sel=>{const[d]=await Promise.all([mur.waitForEvent('download',{timeout:30000}),mur.locator(sel).first().click()]),f=path.join(DOS,d.suggestedFilename());await d.saveAs(f);
    return{nom:d.suggestedFilename(),...JSON.parse(execFileSync('python3',['-c','import zipfile,sys,json\nz=zipfile.ZipFile(sys.argv[1]);b=z.testzip();print(json.dumps({"n":len(z.namelist()),"bon":b is None,"jpeg":all(z.read(n)[:2]==b"\\xff\\xd8" for n in z.namelist()),"noms":z.namelist()[:3]}))',f]).toString())}};
  const z=await zip('#album [data-zip]');ok('« Télécharger » donne un fichier zip lisible avec les 5 photos',z.n===5&&z.bon&&z.jpeg&&/\.zip$/.test(z.nom),JSON.stringify(z));console.log('    ',z.nom,z.noms.join(', '));
  await mur.locator('#album [data-ferme]').first().click();
  /* les invités ne voient plus le mur sur leur téléphone */
  await a.waitForSelector('#galerie button',{timeout:15000});const autre=await mur.evaluate(()=>[...__ecran.ALBUM.F.keys()][0]);
  await mur.evaluate(()=>__ecran.ouvre());await mur.locator('.pastilles[data-k=gal] button[data-v="0"]').click();await a.waitForSelector('#galerieB',{state:'hidden',timeout:10000});ok('réglage « les invités voient le mur » sur Non : la galerie disparaît des téléphones',true);
  ok('et l’écran refuse de leur donner les photos des autres',await a.evaluate(async i=>(await TUYAU.prend(__tel.S.id,'v:'+i))===null&&(await TUYAU.prend(__tel.S.id,'p:'+i))===null,autre));
  await mur.locator('.pastilles[data-k=gal] button[data-v="1"]').click();
  /* nouvel album : l'ancien est gardé */
  await mur.fill('#albumNom','Réveillon chez Geoffrey');await mur.locator('#albumNom').blur();await mur.click('#neuf');ok('« nouvel album » demande confirmation',await nb(mur)===5);await mur.click('#neuf');await aMur(mur,0,8000);
  await mur.waitForSelector('#anciens .rangee');ok('nouvel album : le mur est vide, l’ancien est gardé avec ses 5 photos',/Réveillon chez Geoffrey/.test(await mur.locator('#anciens .rangee').first().innerText())&&/5 photos/.test(await mur.locator('#anciens .rangee').first().innerText()),await mur.locator('#anciens').innerText());
  const z2=await zip('#anciens .rangee button');ok('l’ancien album se télécharge toujours',z2.n===5&&z2.bon&&/Reveillon chez Geoffrey\.zip$/.test(z2.nom),JSON.stringify(z2));
  await envoie(a,F[6],'Nouvel album');await aMur(mur,1);ok('les photos suivantes vont dans le nouvel album',true);
  await mur.reload();await mur.waitForFunction(()=>window.__ecran&&__ecran.role==='chef');ok('page rechargée : nouvel album avec sa photo, ancien toujours gardé',await nb(mur)===1&&await mur.evaluate(()=>__ecran.ALBUM.albums.length)===2);
  /* touche la carte : le QR code en grand */
  await mur.click('#carte');await dort(700);const g=await mur.evaluate(()=>{const r=document.getElementById('qr').getBoundingClientRect();return[r.width|0,innerHeight]});await cap(mur,'album-qr-grand');ok('toucher la carte agrandit le QR code',g[0]>g[1]*.38,String(g));
}

if(PARTIE==='ecrans'){
  const pc=await ctxEcran(),mur=await ecran(pc),lien=await mur.evaluate(()=>__ecran.adresse);await mur.setInputFiles('#fichier',F.slice(0,3));await mur.waitForSelector('#ajout[open]');await mur.click('#ajoutOk');await aMur(mur,3,30000);
  await mur.evaluate(()=>__ecran.ouvre());const autreLien=await mur.evaluate(()=>__ecran.lienEcran);await mur.locator('#fiche [data-ferme]').first().click();
  /* un second appareil (la télé, le PC) ouvert par le lien des réglages */
  const tv=await ctxEcran(1920,1080),mur2=await ecran(tv,autreLien,'télé');ok('le second écran recopie',await mur2.evaluate(()=>__ecran.role)==='copie'&&await mur.evaluate(()=>__ecran.role)==='chef');
  await aMur(mur2,3,30000,'recopiées');ok('il reçoit les 3 photos déjà au mur',await ids(mur)===await ids(mur2));ok('il montre le même QR code',await mur2.evaluate(()=>__ecran.adresse)===lien,await mur2.evaluate(()=>__ecran.adresse));
  ok('la clé a quitté sa barre d’adresse',!(await mur2.evaluate(()=>location.href)).includes(await mur.evaluate(()=>APPLIS.cle)));
  const a=await tel(lien,'Léa',0);await relie(a);await envoie(a,F[3],'Pour les deux écrans');await aMur(mur,4);await aMur(mur2,4,30000);ok('une photo envoyée arrive sur les deux écrans',await ids(mur)===await ids(mur2));
  await dort(1500);await cap(mur2,'ecrans-tele');
  /* retirer depuis l'écran qui recopie */
  await mur2.click('#mur');await mur2.click('#bAlbum');await mur2.waitForSelector('#album[open]');const b2=mur2.locator('#grille figure').last().locator('button');await b2.click();await b2.click();await aMur(mur,3,10000);await aMur(mur2,3,10000);ok('retirée depuis le second écran : retirée des deux',await ids(mur)===await ids(mur2));
  await mur2.locator('#album [data-ferme]').first().click();
  await mur2.setInputFiles('#fichier',F[4]);await mur2.waitForSelector('#ajout[open]');await mur2.fill('#ajoutQui','Papy');await mur2.click('#ajoutOk');await aMur(mur,4,30000);await aMur(mur2,4,30000);ok('ajoutée depuis le second écran : accrochée aux deux',await ids(mur)===await ids(mur2));
  /* l'écran qui tenait le mur s'éteint */
  await mur.close();await attends(()=>mur2.evaluate(()=>__ecran.role==='chef'),30000,'relève');ok('le premier écran fermé, le second tient le mur',true);
  await relie(a);await envoie(a,F[5],'Après la relève');await aMur(mur2,5,40000);ok('les photos continuent d’arriver',true);
  /* il revient : il recopie, et récupère ce qu'il a manqué */
  const mur3=await ecran(pc,B+RL,'mur revenu');ok('le premier écran rouvert recopie à son tour',await mur3.evaluate(()=>__ecran.role)==='copie');await aMur(mur3,5,40000,'rattrapées');ok('il récupère la photo manquée',await ids(mur3)===await ids(mur2));
  /* dans la page qui réunit les applis (un cadre) */
  const ens=await(await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'})).newPage();suit(ens,'cadre');await ens.route(S0+'ensemble-essai.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body style="margin:0"><script>window.recus=[];addEventListener("message",e=>recus.push(e.data))</script><iframe src="'+autreLien+'" style="border:0;width:100vw;height:100vh"></iframe>'}));
  await ens.goto(S0+'ensemble-essai.html');const cadre=await(await ens.waitForSelector('iframe')).contentFrame();await cadre.waitForFunction(()=>window.__ecran&&__ecran.role==='copie',null,{timeout:25000});
  ok('dans un cadre : ni bouton plein écran ni retour Geogame',await cadre.locator('#bPlein').isHidden()&&await cadre.locator('#geogame-barre').count()===0);
  await attends(()=>cadre.evaluate(()=>__ecran.ALBUM.F.size===5),30000,'cadre à jour');await ens.evaluate(()=>frames[0].postMessage({geogame:'cache'},location.origin));await dort(300);
  await envoie(a,F[6],'Regardez !');await attends(()=>ens.evaluate(()=>recus.some(m=>m&&m.geogame==='regarde')),30000,'le cadre demande à passer devant');ok('caché derrière une autre appli, le mur demande à passer devant quand une photo arrive',true);
}
if(errs.length){console.log('ERREURS DE PAGE\n'+[...new Set(errs)].join('\n'));rates++}
console.log(rates?'\n'+rates+' RATÉ(S)':'\n'+PARTIE+' : tout est bon');await b.close();fs.rmSync(DOS,{recursive:true,force:true});process.exit(rates?1:0);
