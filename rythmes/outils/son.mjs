/* Banc du son : calcule un morceau entier hors du temps (comme le bouton « Garder le morceau »), avec de fausses prises de bouche
   passées par le vrai découpage, et écrit le fichier WAV. Le site doit être servi sur le port 8800.
     STYLE=0 NB=12 ACC=2 node son.mjs [dossier]        → dossier/style-NB.wav (par défaut /tmp/ry/son)
   STYLE : numéro du style (ou « tous »), NB : nombre de pistes, ACC : accompagnement (2 complet, 1 léger, 0 voix seules),
   BOEUF=1 : ajoute des frappes de téléphones pendant le bœuf, VIDE=3,5 : ces pistes n'ont pas de prise (son d'usine). */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
import fs from 'fs';
const E=process.env,DOS=process.argv[2]||'/tmp/ry/son',NB=+(E.NB||12),ACC=+(E.ACC??2),SITE=E.SITE||'http://127.0.0.1:8800/rythmes/';fs.mkdirSync(DOS,{recursive:true});
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERREUR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('console',m.text())});
await p.goto(SITE+'outils/vide.html');for(const f of['morceaux.js','machine.js'])await p.addScriptTag({url:SITE+f});
const styles=E.STYLE==='tous'?await p.evaluate(()=>STYLES.map((_,i)=>i)):[+(E.STYLE||0)];
for(const st of styles){
  const r=await p.evaluate(async([st,NB,ACC,boeuf,vides])=>{const fe=24000,P=partition(st,NB,{}),sons=[],infos=[];
    for(let i=0;i<NB;i++){const role=ROLES[i];let brut;
      if(role==='phrase'){/* quatre syllabes parlées */brut=new Float32Array(fe*2.9);[[.5,190,.2],[.78,230,.18],[1.02,210,.2],[1.3,160,.34]].forEach(([t0,f,d])=>{for(let k=0;k<d*fe;k++){const t=k/fe,e=Math.min(1,t/.02)*Math.min(1,(d-t)/.05);let s=0;for(let h=1;h<14;h++)s+=Math.sin(2*Math.PI*h*f*t)*Math.exp(-(((h*f-700)/350)**2))/Math.sqrt(h);brut[Math.round(t0*fe)+k]+=s*.35*e}})}
      else{const u=MACHINE.usine(role);brut=new Float32Array(Math.round(fe*ROLE[role].prise));const d=Math.round(fe*(.3+.25*Math.random()));for(let k=0;k<u.x.length&&d+k<brut.length;k++)brut[d+k]=u.x[k]*(.25+.5*Math.random())}
      for(let k=0;k<brut.length;k++)brut[k]+=(Math.random()-.5)*.006;
      const son=vides.includes(i)?MACHINE.usine(role):MACHINE.prepare(brut,fe,role);sons.push({role,son});infos.push(role+(son?' '+son.duree.toFixed(2)+'s'+(son.f0?' '+son.f0.toFixed(0)+'Hz':'')+(son.usine?' usine':''):' RIEN'))}
    const vivants=[];if(boeuf){const S=P.sections.find(q=>q.c==='boeuf');if(S)for(let m=0;m<S.n;m++)for(const[i,s]of[[1,4],[1,12],[2,6],[2,7],[4%NB,8],[5%NB,0]])vivants.push({i,s:(S.m+m)*16+s,v:1,n:ROLE[ROLES[i]].note?P.style.acc[m%4][0]+24:undefined,l:ROLE[ROLES[i]].note?4:undefined})}
    const t0=performance.now(),blob=await MACHINE.fichier(P,sons,{acc:ACC},vivants),o=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode.apply(null,o.subarray(i,i+8192));
    return{nom:P.style.nom,bpm:P.style.bpm,duree:P.duree,pas:P.pas,sections:P.sections.map(q=>[q.c,q.m,q.n]),infos,ms:Math.round(performance.now()-t0),wav:btoa(s)}},[st,NB,ACC,!!E.BOEUF,(E.VIDE||'').split(',').filter(Boolean).map(Number)]);
  const f=DOS+'/'+r.nom.toLowerCase().replace(/[^a-z]+/g,'-')+'-'+NB+(ACC<2?'-acc'+ACC:'')+'.wav';fs.writeFileSync(f,Buffer.from(r.wav,'base64'));delete r.wav;fs.writeFileSync(f.replace('.wav','.json'),JSON.stringify(r));
  console.log(f,r.bpm+' bpm',r.duree.toFixed(1)+' s','calculé en '+r.ms+' ms');console.log('  ',r.infos.join(' | '))}
await b.close();
