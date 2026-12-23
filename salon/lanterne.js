/* Une lanterne en papier posée sur l'eau, vue de dessus : la même au sol (salon/index.html) et sur le téléphone (salon/m.html). */
const LANTERNE=(()=>{
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mel=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)),rgb=(c,a=1)=>`rgba(${c.join()},${a})`;
const CREME=[255,244,214];
const toile=(n)=>{const c=document.createElement('canvas');c.width=c.height=n;return c};
/* papier : fibres claires et sombres, à peine visibles */
function fibres(x,n,a){x.save();x.globalAlpha=a;for(let i=0;i<n*1.2;i++){const X=Math.random()*n,Y=Math.random()*n,l=n*(.02+Math.random()*.06),t=Math.random()*6.3;x.strokeStyle=i&1?'#fff':'#3a2010';x.lineWidth=Math.random()*1.2+.2;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(t)*l*.5+l*.15,Y+Math.sin(t)*l*.5,X+Math.cos(t)*l,Y+Math.sin(t)*l);x.stroke()}x.restore()}
/* la couleur du papier éclairé de l'intérieur : le noir et le marron resteraient éteints, on les éclaircit */
function lueur(couleur){let c=hex(couleur);const l=c[0]*.3+c[1]*.59+c[2]*.11;if(l<110)c=mel(c,[255,214,150],(110-l)/190);return c}
function dessine(couleur,n){const cv=toile(n),x=cv.getContext('2d'),c=lueur(couleur),m=n/2,a=n*.33,b=n*.2,P=[[-1,-1],[1,-1],[1,1],[-1,1]];
  /* deux paires de bambous croisés qui portent la lanterne */
  const canne=(X,Y,l,h,v)=>{x.save();x.translate(X,Y);if(v)x.rotate(Math.PI/2);x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=n*.02;x.shadowOffsetY=n*.008;const g=x.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#5b3d20');g.addColorStop(.35,'#a47a45');g.addColorStop(1,'#2c1a0c');x.fillStyle=g;x.beginPath();x.roundRect(-l/2,-h/2,l,h,h*.4);x.fill();x.shadowColor='transparent';x.fillStyle='rgba(30,16,6,.55)';for(const k of[-.42,-.14,.14,.42])x.fillRect(l*k,-h/2,h*.18,h);x.restore()};
  for(const s of[-1,1])canne(m,m+s*a*.62,n*.84,n*.036,false);for(const s of[-1,1])canne(m+s*a*.62,m,n*.84,n*.036,true);
  /* on regarde dans la lanterne : les parois montent vers nous, plus claires au fond, près de la flamme */
  x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=n*.05;x.shadowOffsetY=n*.012;x.fillStyle=rgb(mel(c,[0,0,0],.45));x.beginPath();x.roundRect(m-a,m-a,a*2,a*2,n*.022);x.fill();x.restore();
  x.save();x.beginPath();x.roundRect(m-a,m-a,a*2,a*2,n*.022);x.clip();
  for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],X=(p[0]+q[0])/2,Y=(p[1]+q[1])/2,o=[.02,.12,.0,.07][i],g=x.createLinearGradient(m+X*a,m+Y*a,m+X*b,m+Y*b);
    g.addColorStop(0,rgb(mel(c,[10,4,8],.34+o)));g.addColorStop(.35,rgb(mel(mel(c,CREME,.06),[10,4,8],.08+o)));g.addColorStop(.8,rgb(mel(c,CREME,.42-o)));g.addColorStop(1,rgb(mel(c,CREME,.7-o)));
    x.fillStyle=g;x.beginPath();x.moveTo(m+p[0]*a*1.01,m+p[1]*a*1.01);x.lineTo(m+q[0]*a*1.01,m+q[1]*a*1.01);x.lineTo(m+q[0]*b*.98,m+q[1]*b*.98);x.lineTo(m+p[0]*b*.98,m+p[1]*b*.98);x.closePath();x.fill();
    /* les plis du papier */
    x.strokeStyle='rgba(40,10,0,.1)';x.lineWidth=n*.004;for(let k=1;k<6;k++){const t=k/6,e=(u,r)=>[m+(p[0]+(q[0]-p[0])*u)*r,m+(p[1]+(q[1]-p[1])*u)*r];x.beginPath();x.moveTo(...e(t,a));x.lineTo(...e(t,b));x.stroke()}}
  /* arêtes adoucies et bord du papier */
  x.lineWidth=n*.012;for(const p of P){const g=x.createLinearGradient(m+p[0]*a,m+p[1]*a,m+p[0]*b,m+p[1]*b);g.addColorStop(0,'rgba(50,20,6,.6)');g.addColorStop(1,'rgba(90,40,10,.1)');x.strokeStyle=g;x.beginPath();x.moveTo(m+p[0]*a,m+p[1]*a);x.lineTo(m+p[0]*b,m+p[1]*b);x.stroke()}
  /* le fond, éclairé par la bougie */
  const f=x.createRadialGradient(m,m,0,m,m,b*1.42);f.addColorStop(0,'#fff6d0');f.addColorStop(.3,'#ffd98a');f.addColorStop(.75,rgb(mel(c,[214,130,44],.55)));f.addColorStop(1,rgb(mel(c,[120,56,16],.6)));x.fillStyle=f;x.fillRect(m-b,m-b,b*2,b*2);
  fibres(x,n,.07);x.restore();
  x.strokeStyle=rgb(mel(c,CREME,.62),.85);x.lineWidth=n*.009;x.beginPath();x.roundRect(m-a,m-a,a*2,a*2,n*.022);x.stroke();
  /* la bougie, sa mare de cire et la flamme */
  x.fillStyle='#f3dfae';x.beginPath();x.arc(m,m,n*.062,0,7);x.fill();x.fillStyle='#ffedb8';x.beginPath();x.arc(m,m,n*.05,0,7);x.fill();
  const k=x.createRadialGradient(m,m,0,m,m,b*1.5);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.1,'rgba(255,250,222,.95)');k.addColorStop(.28,'rgba(255,226,140,.5)');k.addColorStop(1,'rgba(255,190,90,0)');x.globalCompositeOperation='lighter';x.fillStyle=k;x.beginPath();x.arc(m,m,b*1.5,0,7);x.fill();
  return cv}
function halo(couleur,n){const cv=toile(n),x=cv.getContext('2d'),c=lueur(couleur),g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,rgb(mel(c,CREME,.4),.62));g.addColorStop(.26,rgb(c,.3));g.addColorStop(.55,rgb(c,.09));g.addColorStop(1,rgb(c,0));x.fillStyle=g;x.fillRect(0,0,n,n);return cv}
const garde=new Map();
return{lueur,image(couleur,n=256){const k=couleur+n;if(!garde.has(k))garde.set(k,{corps:dessine(couleur,n),halo:halo(couleur,n)});return garde.get(k)},fibres}
})();
