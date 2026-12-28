/* Le tableau vivant : ce fil de calcul cherche, dans une petite image grise de la caméra, les visages de face
   et l'endroit où ça bouge. Il tourne dans la tablette ; il ne garde et n'envoie aucune image. */
'use strict';
importScripts('pico.js');
let classe=null,memoire=pico.instantiate_detection_memory(4),avant=null,fond=null;
fetch('facefinder.bin').then(r=>r.arrayBuffer()).then(b=>{classe=pico.unpack_cascade(new Int8Array(b));postMessage({pret:1})}).catch(()=>postMessage({pret:0}));
onmessage=ev=>{
  const{gris,l,h}=ev.data,px=new Uint8Array(gris),n=l*h;
  /* la lumière, et ce qui a bougé depuis la dernière image */
  let somme=0,mx=0,my=0,mq=0;
  if(!avant||avant.length!==n){avant=new Uint8Array(px);fond=null}
  else{for(let y=0,i=0;y<h;y++)for(let x=0;x<l;x++,i++){const v=px[i],d=v>avant[i]?v-avant[i]:avant[i]-v;somme+=v;if(d>22){mq++;mx+=x;my+=y}avant[i]=v}}
  const mouv=mq>n*.004?{x:mx/mq/l,y:my/mq/h,q:mq/n}:null;
  /* les visages de face */
  let visages=[];
  if(classe){
    const dets=pico.cluster_detections(memoire(pico.run_cascade({pixels:px,nrows:h,ncols:l,ldim:l},classe,{shiftfactor:.1,minsize:Math.round(h*.11),maxsize:h,scalefactor:1.12})),.2);
    for(const d of dets)if(d[3]>42)visages.push({x:d[1]/l,y:d[0]/h,s:d[2]/h,q:d[3]});
    visages.sort((a,b)=>b.s-a.s);visages=visages.slice(0,5)}
  postMessage({visages,mouv,lum:somme/n/255});
};
