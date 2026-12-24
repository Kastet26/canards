/* Planche d'images d'un film, sans jouer de séance : node vue.mjs grenier [instants séparés par des virgules]
   Le site doit tourner sur 8800 (python3 -m http.server 8800 à la racine du dépôt). Écrit /tmp/br/vue-<clé>.jpg. */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const cle=process.argv[2]||'neige',T=(process.argv[3]||'').split(',').filter(Boolean).map(Number),COL=+(process.env.COL||4),LARG=+(process.env.LARG||640);
const b=await chromium.launch(),p=await b.newPage({viewport:{width:800,height:600}});p.on('pageerror',e=>console.log('ERREUR',e.message));
await p.goto('http://127.0.0.1:8800/bruitages/scenes.js');
for(const s of['scenes.js','img/'+cle+'/calques.js','film.js'])await p.addScriptTag({url:'http://127.0.0.1:8800/bruitages/'+s});
const url=await p.evaluate(async({cle,T,COL,LARG})=>{
  const F=FILMS.find(f=>f.cle===cle);if(!T.length)for(let t=.5;t<F.duree;t+=F.duree/16)T.push(+t.toFixed(2));
  FILM.charge(cle);for(let i=0;i<200&&!FILM.pret(cle);i++)await new Promise(r=>setTimeout(r,50));
  const h=LARG*9/16,c=document.createElement('canvas');c.width=COL*LARG;c.height=Math.ceil(T.length/COL)*h;const g=c.getContext('2d');
  const k=document.createElement('canvas');k.width=1920;k.height=1080;const gk=k.getContext('2d');
  T.forEach((t,i)=>{const P={v:q=>{const r=F.repliques.find(r=>r.q===q&&t>=r.t&&t<r.t+r.d);return r?.25+.75*Math.abs(Math.sin(t*9)):0}};P.passe=P.v;
    gk.setTransform(1,0,0,1,0,0);FILM.dessine(gk,cle,t,P);const x=(i%COL)*LARG,y=Math.floor(i/COL)*h;g.drawImage(k,x,y,LARG,h);
    g.fillStyle='#000a';g.fillRect(x,y,70,22);g.fillStyle='#fff';g.font='16px sans-serif';g.fillText(t.toFixed(2)+' s',x+6,y+17)});
  return c.toDataURL('image/jpeg',.86)},{cle,T,COL,LARG});
(await import('fs')).writeFileSync('/tmp/br/vue-'+cle+'.jpg',Buffer.from(url.split(',')[1],'base64'));await b.close();console.log('/tmp/br/vue-'+cle+'.jpg');
