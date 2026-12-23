/* Le détecteur de mensonges : les empreintes digitales. Chaque joueur en a une à lui (couleur et dessin), la même sur l'écran,
   sur sa fiche et sous son pouce. Dessinées par calcul : des crêtes en boucle, en spirale ou en arc, un peu usées. */
const EMPREINTE=(()=>{const cache=new Map();
const ENCRE=['#c98a00','#b8211b','#1d56b8','#1f8a3c','#d23d8c','#d2620a','#6a35b8','#6f6a60','#0f8f8a','#1c1c20','#7a4420','#56606a'];
/* c = couleur (0 à 11, comme COULEURS), l = largeur en pixels ; clair = version lumineuse pour les fonds sombres */
function fait(c,l,col){const k=c+'/'+l+'/'+(col||'');if(cache.has(k))return cache.get(k);
  const w=l,h=Math.round(l*1.28),cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),im=x.createImageData(w,h),d=im.data;
  let s=c*977+31;const al=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<5;i++)al();
  const genre=c%3,P=[...Array(5)].map(()=>[al()*6+2,al()*6+2,al()*6.3]),f=15+al()*3,pen=(al()-.5)*.5,sens=al()<.5?-1:1,cy=.02+al()*.12;
  const v=(col||ENCRE[c]).replace('#',''),R=parseInt(v.slice(0,2),16),V=parseInt(v.slice(2,4),16),B=parseInt(v.slice(4,6),16);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=(i/w-.5)*2,y=(j/h-.5)*2;let a=u,b=y*1.15;
    a+=.045*Math.sin(P[0][0]*y+P[0][2])+.02*Math.sin(P[1][0]*2*y+P[1][2]);b+=.045*Math.sin(P[2][0]*u+P[2][2])+.02*Math.sin(P[3][0]*2*u+P[3][2]);
    const q=b+cy;let r;
    if(genre===0)r=Math.hypot(a,q*.86)+Math.atan2(q,a)*sens/(2*Math.PI*f)*2;            /* spirale */
    else if(genre===1){const g=a+pen*q;r=q<0?Math.hypot(g,q*.9):Math.abs(g)*(1+.12*q)+.02*q*q} /* boucle */
    else r=q*.9+.62*Math.exp(-a*a*3.2)*(1-Math.max(0,q)*.55)+1.4;                           /* arc */
    const cr=Math.sin(r*f*2*Math.PI/2.05),bord=Math.pow(Math.abs(u)/.93,2.5)+Math.pow(Math.abs(y)/.97,2.6);
    const us=.5+.5*Math.sin(37*a+11*b+P[4][2])*Math.sin(23*b-7*a),gr=Math.sin(i*12.9898+j*78.233+c)*43758.5453,n=gr-Math.floor(gr);
    let o=(cr+.12)*2.6;o=Math.max(0,Math.min(1,o))*Math.max(0,Math.min(1,(1-bord)*5))*(.72+.28*us)*(.82+.18*n);
    const p=(j*w+i)*4;d[p]=R;d[p+1]=V;d[p+2]=B;d[p+3]=o*255}
  x.putImageData(im,0,0);cache.set(k,cv);return cv}
return{fait,ENCRE}})();
