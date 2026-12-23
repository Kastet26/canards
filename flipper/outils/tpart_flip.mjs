// node tpart_flip.mjs [w h] [reg] [parties] : parties entières sans rendu ; durées, sorties de table, couverture, coût de calcul
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
const [,,w='1280',h='720',reg='{}',np='1']=process.argv;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
await p.addInitScript(r=>{window.__banc=1;localStorage.setItem('flipper_reg',r)},reg);
await p.goto('http://localhost:8811/flipper/');await p.waitForFunction(()=>!document.getElementById('go').disabled||!document.getElementById('panne').hidden,null,{timeout:280000});
const r=await p.evaluate(np=>{const J=[];document.body.className='jeu';G.ph='jeu';P.on=true;const c0=G.clock;lancePartie();let ph='',txt='',out=0,part=0,pire=0,tot=0,n=0,maxv=0;const cov={},vide={};let t1=null;
  while(part<np&&n<np*60*600){const a=performance.now();pas(1/60);const q=performance.now()-a;tot+=q;if(q>pire)pire=q;n++;texte();const cle=P.ph+P.k;
    if(cle!==ph){J.push((G.clock-c0).toFixed(1)+' s  '+cle);if(P.ph==='annonce'&&P.k===clamp(CFG.niveau-1,0,5)&&ph.startsWith(CFG.gage?'gage':'bravo'))part++;ph=cle}
    const x=P.vuT?P.vuT.b:'';if(x!==txt){txt=x;J.push('      '+(G.clock-c0).toFixed(1)+'  « '+x+' »')}
    for(const b of SIM.B){if(!b.g.visible)continue;const{x}={x:b.dx},z=b.dz;if(P.ph==='jeu'&&b.mode!=='mort'&&(Math.abs(x)>TB.X-b.r+.1||z<TB.zh+b.r-.12||(z>TB.zp+.9&&!b.sort&&SIM.T<D.fin)))out++;
      if(P.ph==='jeu'){const k=P.k,C=cov[k]=cov[k]||new Float32Array(FW*FH);for(let i=0;i<FH;i++)for(let j=0;j<FW;j++){const cx=-TB.X+(j+.5)*CASE,cz=TB.zh+(i+.5)*CASE;if(Math.hypot(cx-x,cz-z)<b.r+.45)C[i*FW+j]=1}}}}
  const L={};for(const k in cov){let s=0,m=0;for(let i=0;i<FH;i++)for(let j=0;j<FW;j++){const cx=-TB.X+(j+.5)*CASE,cz=TB.zh+(i+.5)*CASE;const ax=Math.abs(cx);const zl=ax>TB.PX?lerp(TB.zp,TB.zg,(ax-TB.PX)/(TB.X-TB.PX)):TB.zp;if(cz>zl-.3)continue;m++;s+=cov[k][i*FW+j]}L['bille '+(+k+1)]=Math.round(s/m*100)+' %'}
  return{J,out,L,moy:(tot/n).toFixed(2)+' ms',pire:pire.toFixed(1)+' ms',score:P.score,X:TB.X.toFixed(2),as:TB.as.toFixed(2)}},+np);
console.log(r.J.join('\n'));delete r.J;console.log(r);await b.close();
