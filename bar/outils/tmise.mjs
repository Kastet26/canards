/* La mise en page de l'écran du bar sur neuf formats, avec des noms courts et très longs : rien ne sort de l'écran, rien ne se chevauche.
   node tmise.mjs   (CAP=1 : une planche par état dans /home/user/shots/mise-<état>.jpg ; F=1280x800 pour un seul format) */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/bar/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP;
const FORMATS=process.env.F?[process.env.F.split('x').map(Number)]:[[1280,800],[1920,1080],[1366,768],[1024,768],[2340,1080],[844,390],[800,1280],[390,844],[1080,1080]];
const ETATS={carte(){},
  attente(B,P){B.commande(P(1,'Léa',4),'mojito')},
  prepa(B,P){B.commande(P(1,'Marie-Hélène',0),'pommechaude');B.commande(P(2,'Tom',2),'chocolat');B.commande(P(3,'Jean-Baptiste',5),'diabologrenadine');B.commande(P(4,'Jo',6),'vmojito');B.commande(P(5,'Zoé',1),'eau');B.prend(P(6,'Maximilien',3),1)},
  /* une boisson ajoutée par l'hôte, aussi longue que l'atelier le permet */
  longue(B,P){BARCHEF.change({b:{xlongue1:{n:'Grand punch de la Saint-Jean'.slice(0,LIM.nom),s:0,g:'c',v:'Très grand saladier',d:'Une phrase qui donne envie et qui prend toute la place permise, pour voir si tout tient encore.'.slice(0,LIM.phrase),ph:'planteur',
      i:Array.from({length:LIM.ingr},(_,i)=>[i%2?'2 c. à soupe':'12 cl',('d’un ingrédient au nom long, numéro '+(i+1)).slice(0,LIM.texte),'',i>5?1:0]),p:Array.from({length:LIM.gestes},(_,i)=>('Geste '+(i+1)+' : verse doucement, remue de bas en haut sans casser les bulles, puis goûte encore.').slice(0,LIM.geste))}}});
    B.commande(P(1,'Marie-Hélène',0),'xlongue1');B.commande(P(2,'Tom',2),'chocolat');B.prend(P(6,'Maximilien',3),1)},
  pret(B,P){B.commande(P(1,'Anne-Charlotte',0),'bullesenfants');B.commande(P(2,'Tom',2),'kirroyal');B.prend(P(2,'Tom',2),1);B.pret(P(2,'Tom',2),1)}};
const b=await pw.chromium.launch({args:['--no-sandbox']});let rates=0;const planches={};
for(const [w,h] of FORMATS){const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>{rates++;console.log('ERREUR',w+'x'+h,e.message)});
  for(const nom of Object.keys(ETATS)){
    await p.addInitScript(()=>{localStorage.removeItem('bar_carte');localStorage.setItem('bar_etat',JSON.stringify({cmd:[],manque:[],sans:0,nb:0,faits:{},seq:0,regle:1,annules:[],vu:Date.now()}))});
    await p.goto(B+RL);await p.waitForFunction(()=>window.__ecran&&__ecran.adresse);await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(f=>{const P=(i,n,c)=>({id:'inv'+i+'aaaa',n,c});new Function('B','P','('+f+')(B,P)')(__ecran.BAR,P);__ecran.etat(true)},'function '+ETATS[nom].toString());
    await p.waitForTimeout(nom==='pret'?2600:1900);
    const soucis=await p.evaluate(nom=>{const W=innerWidth,H=innerHeight,out=[],vu=e=>{const s=getComputedStyle(e);return !e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.05&&e.getClientRects().length},R=e=>e.getBoundingClientRect();
      const blocs=['ti','phrase','recette','carte','suivre','sur'].map(i=>document.getElementById(i)).filter(e=>e&&vu(e)&&R(e).width>2&&R(e).height>2).concat([...document.querySelectorAll('#bons .bon')].filter(vu));
      for(const e of blocs){const r=R(e);if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)out.push((e.id||'bon')+' sort de l’écran '+[r.left,r.top,r.right,r.bottom].map(Math.round))}
      for(let i=0;i<blocs.length;i++)for(let j=i+1;j<blocs.length;j++){const a=R(blocs[i]),c=R(blocs[j]);if(blocs[i].contains(blocs[j])||blocs[j].contains(blocs[i]))continue;const x=Math.min(a.right,c.right)-Math.max(a.left,c.left),y=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);
        if(x>3&&y>3)out.push((blocs[i].id||'bon')+' sur '+(blocs[j].id||'bon')+' ('+Math.round(x)+'×'+Math.round(y)+')')}
      const q=document.getElementById('qr');if(q&&vu(q)&&R(q).width<(W<420?70:90))out.push('QR code trop petit : '+Math.round(R(q).width)+' px');
      const t=document.getElementById('ti');if(t&&vu(t)&&parseFloat(getComputedStyle(t).fontSize)<22)out.push('titre trop petit');
      /* la boisson la plus longue possible : sa taille de texte n'est exigée que sur un écran large d'au moins 700 px de haut (tablette, PC, télé) */
      if(!(nom==='longue'&&(H<700||W/H<1.2)))for(const e of document.querySelectorAll('#ingr *,#gestes li,#phrase'))if(vu(e)&&e.children.length===0&&parseFloat(getComputedStyle(e).fontSize)<(H<420?11.5:12.5)){out.push('texte de '+Math.round(parseFloat(getComputedStyle(e).fontSize))+' px : '+e.textContent.slice(0,20));break}
      return out},nom);
    if(soucis.length){rates+=soucis.length;console.log('RATE',w+'x'+h,nom,'\n   '+soucis.join('\n   '))}else console.log('  ok',w+'x'+h,nom);
    if(CAP)(planches[nom]=planches[nom]||[]).push([w,h,(await p.screenshot({type:'jpeg',quality:80})).toString('base64')])}
  await c.close()}
if(CAP){const p=await b.newPage({viewport:{width:1500,height:1000}});for(const [nom,l] of Object.entries(planches)){
  await p.setContent('<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:8px;padding:8px;align-items:flex-start">'+l.map(([w,h,d])=>'<figure style="margin:0"><img src="data:image/jpeg;base64,'+d+'" style="display:block;height:'+(h>w?420:270)+'px"><figcaption style="font:12px sans-serif;color:#fff">'+w+'×'+h+'</figcaption></figure>').join('')+'</body>');
  await p.screenshot({path:'/home/user/shots/mise-'+nom+'.jpg',type:'jpeg',quality:82,fullPage:true})}}
console.log(rates?rates+' RATES':'mise en page : tout est bon');await b.close();process.exit(rates?1:0);
