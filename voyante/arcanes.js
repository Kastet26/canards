/* La voyante : les cartes. Dos doré, faces illustrées, 37 arcanes dessinés au trait (aucune image chargée).
   Chaque dessin tient dans un carré de -50 à 50. */
'use strict';
const ENCRE='#2a1636',OR1='#f2c94c',OR2='#d49a1f',IVOIRE='#fff4d6',ROUGE='#d9414e';
function P(c,d,fill,stroke,lw,regle){const p=typeof d==='string'?new Path2D(d):d;if(fill){c.fillStyle=fill;c.fill(p,regle||'nonzero')}if(stroke!==0){c.strokeStyle=stroke||ENCRE;c.lineWidth=lw||2.4;c.stroke(p)}return p}
function C(c,x,y,r,fill,stroke,lw){const p=new Path2D();p.arc(x,y,r,0,TAU);return P(c,p,fill,stroke,lw)}
function El(c,x,y,rx,ry,rot,fill,stroke,lw){const p=new Path2D();p.ellipse(x,y,rx,ry,rot||0,0,TAU);return P(c,p,fill,stroke,lw)}
function RR(c,x,y,w,h,r,fill,stroke,lw){const p=new Path2D();p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return P(c,p,fill,stroke,lw)}
function ET(c,x,y,r,fill,a){const p=new Path2D();for(let i=0;i<8;i++){const q=(a||0)+i*TAU/8,k=i%2?r*.3:r;p.lineTo(x+Math.cos(q)*k,y+Math.sin(q)*k)}p.closePath();return P(c,p,fill||IVOIRE,ENCRE,1.3)}
function PT(c,x,y,r,n,k,fill,stroke,lw,a){const p=new Path2D();for(let i=0;i<n*2;i++){const q=(a||0)-Math.PI/2+i*Math.PI/n,d=i%2?r*k:r;p.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}p.closePath();return P(c,p,fill,stroke,lw)}
function CO(c,x,y,s,fill,stroke,lw){c.save();c.translate(x,y);c.scale(s,s);P(c,'M0,32 C-42,6 -40,-30 -19,-30 C-7,-30 0,-20 0,-13 C0,-20 7,-30 19,-30 C40,-30 42,6 0,32 Z',fill||ROUGE,stroke,(lw||2.4)/s);c.restore()}
const NUAGE='M-32,-8 Q-42,-8 -42,-18 Q-42,-29 -30,-29 Q-26,-42 -11,-40 Q0,-46 10,-36 Q24,-40 28,-26 Q40,-24 38,-13 Q37,-6 28,-8 Z';

const ICONES={
soleil(c){for(let i=0;i<16;i++){c.save();c.rotate(i*TAU/16);if(i%2===0)P(c,'M-6,-22 L0,-47 L6,-22 Z',OR1);else P(c,'M-5,-22 Q-9,-30 -2,-35 Q2,-38 0,-42 Q8,-36 4,-29 Q2,-25 5,-22 Z',OR2);c.restore()}
  C(c,0,0,23.5,OR1);C(c,0,0,18.5,'#ffe28e',ENCRE,1.4);
  P(c,'M-12,-3 Q-7.5,-8 -3,-3',null,ENCRE,2.2);P(c,'M3,-3 Q7.5,-8 12,-3',null,ENCRE,2.2);P(c,'M-7,5 Q0,12 7,5',null,ENCRE,2.2);
  C(c,-12,5,2.8,'rgba(232,112,82,.6)',0);C(c,12,5,2.8,'rgba(232,112,82,.6)',0)},
lune(c){c.save();c.rotate(-.45);const p=new Path2D();p.arc(0,0,31,54.4*RAD,305.6*RAD);p.arc(12.4,0,25.8,282.6*RAD,77.4*RAD,true);p.closePath();P(c,p,'#fff0c2');
  P(c,'M-24,-5 Q-20,-1 -16,-5',null,ENCRE,1.9);P(c,'M-22,8 Q-17,12 -13,8',null,ENCRE,1.9);C(c,-25,3,2.2,'rgba(232,150,110,.6)',0);c.restore();
  ET(c,20,-22,10,OR1);ET(c,31,6,5.5);ET(c,10,22,4.5);C(c,-2,-34,1.6,IVOIRE,0);C(c,34,-30,1.4,IVOIRE,0)},
etoile(c){for(let i=0;i<16;i++){const q=i*TAU/16+TAU/32;P(c,`M${Math.cos(q)*32},${Math.sin(q)*32} L${Math.cos(q)*45},${Math.sin(q)*45}`,null,OR2,2)}
  const p=new Path2D();for(let i=0;i<16;i++){const q=i*TAU/16-Math.PI/2,r=i%2?13:i%4===0?45:27;p.lineTo(Math.cos(q)*r,Math.sin(q)*r)}p.closePath();P(c,p,OR1);
  const k=new Path2D();for(let i=0;i<16;i++){const q=i*TAU/16-Math.PI/2,r=i%2?6:i%4===0?21:12;k.lineTo(Math.cos(q)*r,Math.sin(q)*r)}k.closePath();P(c,k,'#fff7d8',ENCRE,1.3)},
coeur(c){for(let i=0;i<18;i++){const q=i*TAU/18;P(c,`M${Math.cos(q)*38},${Math.sin(q)*38-2} L${Math.cos(q)*(i%2?44:48)},${Math.sin(q)*(i%2?44:48)-2}`,null,OR1,2.6)}
  CO(c,0,0,1);P(c,'M-25,-13 Q-23,-23 -13,-23',null,'rgba(255,255,255,.75)',3.2)},
cle(c){c.save();c.rotate(.7);P(c,'M-3.4,-10 L3.4,-10 L3.4,41 L-3.4,41 Z',OR1);P(c,'M3.4,21 L15,21 L15,27 L9.5,27 L9.5,31 L15,31 L15,38 L3.4,38 Z',OR1);
  const p=new Path2D();p.arc(0,-25,16,0,TAU);p.moveTo(8,-25);p.arc(0,-25,8,0,TAU,true);P(c,p,OR1,ENCRE,2.4,'evenodd');
  for(const a of[-1,0,1]){C(c,Math.sin(a*1.9)*16,-25-Math.cos(a*1.9)*16,3.2,IVOIRE,ENCRE,1.3)}RR(c,-6.5,-11,13,5.5,2,OR2);c.restore()},
oeil(c){for(let i=-4;i<=4;i++){const q=-Math.PI/2+i*.3;P(c,`M${Math.cos(q)*42},${Math.sin(q)*30+2} L${Math.cos(q)*54},${Math.sin(q)*43+2}`,null,OR1,2.8)}
  for(let i=-1;i<=1;i++)P(c,`M${i*14-2.5},${28-Math.abs(i)*5} L${i*14},${42-Math.abs(i)*5} L${i*14+2.5},${28-Math.abs(i)*5} Z`,OR1,ENCRE,1.3);
  const o='M-43,0 Q0,-37 43,0 Q0,37 -43,0 Z';P(c,o,IVOIRE);c.save();c.clip(new Path2D(o));C(c,0,0,17,'#2fa8a0');
  for(let i=0;i<14;i++){const q=i*TAU/14;P(c,`M${Math.cos(q)*8},${Math.sin(q)*8} L${Math.cos(q)*16},${Math.sin(q)*16}`,null,'rgba(10,60,70,.55)',1.2)}
  C(c,0,0,7.5,ENCRE,0);C(c,-4.5,-5,3.2,'#fff',0);c.restore();P(c,o,null,ENCRE,2.6);P(c,'M-43,0 Q0,-37 43,0',null,ENCRE,4)},
couronne(c){P(c,'M-32,16 L-39,-18 L-19,-2 L0,-28 L19,-2 L39,-18 L32,16 Z',OR1);P(c,'M-33,13 L33,13 L33,26 Q0,31 -33,26 Z',OR2);
  C(c,-39,-21,4.8,IVOIRE);C(c,0,-32,5.4,IVOIRE);C(c,39,-21,4.8,IVOIRE);C(c,-19,-5,3,IVOIRE,ENCRE,1.4);C(c,19,-5,3,IVOIRE,ENCRE,1.4);
  C(c,0,20,4.4,ROUGE,ENCRE,1.4);P(c,'M-19,15.5 L-14.5,20 L-19,24.5 L-23.5,20 Z','#3fc0b0',ENCRE,1.4);P(c,'M19,15.5 L23.5,20 L19,24.5 L14.5,20 Z','#3fc0b0',ENCRE,1.4);
  P(c,'M-25,6 L-28,-7',null,'rgba(255,255,255,.7)',2.6)},
chat(c){const N='#17101f',L='#9a7fd0';C(c,5,-10,35,'#ffe7a0',0);C(c,18,-22,5,'rgba(214,170,90,.35)',0);C(c,-12,-30,3.4,'rgba(214,170,90,.35)',0);C(c,24,4,3,'rgba(214,170,90,.35)',0);
  P(c,'M15,36 Q42,36 40,14 Q39,3 31,6',null,L,9.6);P(c,'M15,36 Q42,36 40,14 Q39,3 31,6',null,N,7);
  P(c,'M-20,40 C-27,20 -19,3 -8,-1 L8,-1 C19,3 27,20 20,40 Z',N,L,1.5);
  P(c,'M-17,-8 L-20,-31 L-7,-21 Q0,-23 7,-21 L20,-31 L17,-8 Q14,5 0,5 Q-14,5 -17,-8 Z',N,L,1.5);
  P(c,'M-13,-10 Q-8,-16 -3,-10 Q-8,-6 -13,-10 Z','#ffd84a',0);P(c,'M3,-10 Q8,-16 13,-10 Q8,-6 3,-10 Z','#ffd84a',0);P(c,'M-8,-13.5 L-8,-7.5 M8,-13.5 L8,-7.5',null,N,1.7);
  P(c,'M-2.2,-4 L2.2,-4 L0,-1.4 Z','#e58aa0',0);P(c,'M-5,-1 L-17,-3 M-5,1 L-16,3 M5,-1 L17,-3 M5,1 L16,3',null,'rgba(255,244,214,.75)',.9);
  P(c,'M-6,40 L-6,24 M6,40 L6,24',null,L,1.2)},
comete(c){P(c,'M18,-27 Q-14,-33 -46,6 Q-12,-15 22,-23 Z',OR2,ENCRE,1.8);P(c,'M22,-13 Q-2,-3 -30,40 Q1,11 27,-11 Z',OR1,ENCRE,1.8);P(c,'M24,-23 Q-8,-22 -45,27 Q-5,1 25,-17 Z','#fff0c2',ENCRE,1.8);
  PT(c,26,-20,18,5,.46,'#fff7d8');ET(c,-30,-28,5);ET(c,6,30,4.5);ET(c,38,16,5,OR1);C(c,-8,-38,1.6,IVOIRE,0)},
trefle(c){P(c,'M0,4 Q7,24 -7,43',null,ENCRE,7);P(c,'M0,4 Q7,24 -7,43',null,'#2d7a45',3.6);
  for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4+TAU/8);P(c,'M0,-2 C-21,-8 -23,-33 -9.5,-34 C-3,-34 0,-29 0,-24 C0,-29 3,-34 9.5,-34 C23,-33 21,-8 0,-2 Z','#3fa860');P(c,'M0,-7 L0,-22',null,'rgba(255,255,255,.4)',1.6);c.restore()}C(c,0,0,3,OR1,ENCRE,1.3)},
gateau(c){El(c,0,35,41,6,0,IVOIRE);P(c,'M-30,10 L30,10 L30,33 Q0,38 -30,33 Z','#f6d9a8');
  P(c,'M-30,10 L30,10 L30,17 Q26,24 22,17 Q18,12 14,18 Q10,26 6,18 Q2,12 -2,18 Q-6,25 -10,18 Q-14,12 -18,18 Q-22,25 -26,17 Q-28,14 -30,17 Z','#f08aa6');
  P(c,'M-19,-10 L19,-10 L19,10 L-19,10 Z','#f6d9a8');P(c,'M-19,-10 L19,-10 L19,-4 Q15,3 11,-4 Q7,-9 3,-3 Q-1,4 -5,-3 Q-9,-9 -13,-3 Q-16,2 -19,-4 Z','#fffaf0');
  for(const x of[-20,-10,0,10,20])C(c,x,28,2,'#fffaf0',0);
  P(c,'M-2.6,-27 L2.6,-27 L2.6,-10 L-2.6,-10 Z','#7fd0e8');C(c,0,-33,8,'rgba(255,214,120,.35)',0);P(c,'M0,-42 Q6.5,-34 0,-28.5 Q-6.5,-34 0,-42 Z','#ffb43c',ENCRE,1.6);
  C(c,-11,-13,3.8,ROUGE,ENCRE,1.5);C(c,11,-13,3.8,ROUGE,ENCRE,1.5)},
canape(c){const V='#2f9a94',V2='#1f6f6c',V3='#49bdb4';P(c,'M-28,30 L-32,39 M28,30 L32,39',null,ENCRE,5);
  RR(c,-37,-25,74,42,11,V2);for(const x of[-19,0,19])C(c,x,-11,2.1,OR1,ENCRE,1);RR(c,-35,4,34,19,5,V3);RR(c,1,4,34,19,5,V3);
  RR(c,-47,-8,15,37,7.5,V);RR(c,32,-8,15,37,7.5,V);RR(c,-35,22,70,8,3,V2);
  c.save();c.translate(-18,2);c.rotate(-.25);RR(c,-9,-9,18,18,4,'#f08aa6',ENCRE,1.6);P(c,'M-4,-4 L4,4 M4,-4 L-4,4',null,'rgba(255,255,255,.6)',1.3);c.restore()},
chaussette(c){c.save();c.rotate(-.1);const b='M-14,-30 L12,-30 L12,2 Q12,8 18,12 L30,20 Q41,27 35,36 Q29,43 18,40 L-6,32 Q-15,28 -14,16 Z';P(c,b,IVOIRE,0);
  c.save();c.clip(new Path2D(b));for(const y of[-21,-10,1]){c.fillStyle=ROUGE;c.fillRect(-22,y,40,5.5)}
  P(c,'M-20,12 Q-4,14 -2,36 L-22,36 Z',ROUGE,0);P(c,'M22,10 Q24,30 14,46 L46,46 L46,14 Z',ROUGE,0);c.restore();P(c,b,null,ENCRE,2.4);
  RR(c,-17.5,-41,33,12,3.5,ROUGE);for(const x of[-10,-3,4,11])P(c,`M${x},-38.5 L${x},-31.5`,null,'rgba(255,255,255,.45)',1.4);c.restore();ET(c,-32,10,5.5,OR1);ET(c,34,-22,7,OR1)},
note(c){El(c,-18,27,10.5,7.6,-.4,OR1);El(c,18,19,10.5,7.6,-.4,OR1);P(c,'M-11.5,25 L-11.5,-26 L-7.5,-27 L-7.5,24 Z',OR1);P(c,'M24.5,17 L24.5,-34 L28.5,-35 L28.5,16 Z',OR1);
  P(c,'M-11.5,-27 L28.5,-37 L28.5,-25 L-11.5,-15 Z',OR1);ET(c,-28,-20,7);ET(c,38,-8,5);ET(c,2,40,4)},
sablier(c){P(c,'M-17,-30 L17,-30 Q17,-8 3,0 Q17,8 17,30 L-17,30 Q-17,8 -3,0 Q-17,-8 -17,-30 Z','rgba(196,230,244,.6)');
  P(c,'M-13,-17 L13,-17 Q9,-6 2.2,-1 L-2.2,-1 Q-9,-6 -13,-17 Z',OR1,0);P(c,'M-15.5,30 Q-14,17 0,11 Q14,17 15.5,30 Z',OR1,0);P(c,'M0,-1 L0,13',null,OR1,1.7);
  P(c,'M-11,-26 Q-12,-14 -6,-7',null,'rgba(255,255,255,.7)',2.2);
  P(c,'M-21,-30 L-21,30 M21,-30 L21,30',null,ENCRE,5.4);P(c,'M-21,-30 L-21,30 M21,-30 L21,30',null,OR1,2.4);RR(c,-25,-39,50,9,3,OR2);RR(c,-25,30,50,9,3,OR2)},
plume(c){c.save();c.rotate(.55);P(c,'M0,-44 C17,-31 19,-4 8,19 L4,14 L5,23 L0,20 L-5,23 L-4,14 L-8,19 C-19,-4 -17,-31 0,-44 Z','#c4e6f0');
  for(let y=-30;y<=12;y+=7){P(c,`M0,${y} L${11+(y+30)*.05},${y-8} M0,${y} L${-11-(y+30)*.05},${y-8}`,null,'rgba(42,22,54,.4)',1.1)}
  P(c,'M0,-40 L0,38',null,ENCRE,2.2);P(c,'M-2,31 L2,31 L0,46 Z',OR1,ENCRE,1.4);c.restore();ET(c,-30,-24,6,OR1);ET(c,-34,22,4)},
coupe(c){P(c,'M-23,-28 L23,-28 Q23,4 0,8 Q-23,4 -23,-28 Z',OR1);El(c,0,-28,23,5.4,0,'#8f2340');P(c,'M-3.6,8 L3.6,8 L3.6,27 L-3.6,27 Z',OR2);El(c,0,16,6.4,3.2,0,OR1);El(c,0,31,20,5.6,0,OR1);
  C(c,0,-10,4.8,ROUGE,ENCRE,1.5);P(c,'M-16,-20 Q-16,-4 -7,2',null,'rgba(255,255,255,.65)',2.8);ET(c,15,-41,6.5);ET(c,-12,-43,4.5);ET(c,30,-24,4)},
cloche(c){C(c,0,-34,5,OR2);P(c,'M-29,22 Q-21,14 -20,-2 Q-19,-29 0,-30 Q19,-29 20,-2 Q21,14 29,22 Q0,29 -29,22 Z',OR1);P(c,'M-21.5,8 Q0,14 21.5,8',null,ENCRE,1.6);C(c,0,30,5.8,OR2);
  P(c,'M-12,-18 Q-14,-6 -13,4',null,'rgba(255,255,255,.7)',2.8);P(c,'M-36,-16 Q-43,-4 -38,10 M36,-16 Q43,-4 38,10',null,IVOIRE,2.6);P(c,'M-44,-22 Q-52,-4 -46,16 M44,-22 Q52,-4 46,16',null,'rgba(255,244,214,.6)',2.2)},
de(c){const f=(x,y,a,L)=>{c.save();c.translate(x,y);c.rotate(a);RR(c,-16,-16,32,32,6.5,IVOIRE);for(const[px,py]of L)C(c,px,py,3,ENCRE,0);c.restore()};
  f(-13,10,-.25,[[-7.5,-7.5],[7.5,7.5],[0,0],[-7.5,7.5],[7.5,-7.5]]);f(17,-15,.32,[[-7.5,-7.5],[0,0],[7.5,7.5]]);ET(c,-28,-26,6,OR1);ET(c,34,22,5,OR1)},
masque(c){const pl=(a,col)=>{c.save();c.translate(-30,-12);c.rotate(a);P(c,'M0,0 Q-13,-18 -3,-36 Q9,-20 4,-1 Z',col,ENCRE,1.8);P(c,'M0,-2 L-1,-30',null,'rgba(255,255,255,.45)',1.2);c.restore()};pl(-.75,'#8e5ad0');pl(-.25,'#3fc0b0');pl(.25,OR2);
  P(c,'M-42,-4 Q-51,6 -46,21 M42,-4 Q51,6 46,21',null,ROUGE,2.8);
  P(c,'M-43,-8 Q-22,-23 0,-10 Q22,-23 43,-8 Q47,12 24,16 Q8,16 0,2 Q-8,16 -24,16 Q-47,12 -43,-8 Z',OR1);
  P(c,'M-31,0 Q-20,-10 -8.5,0 Q-20,8 -31,0 Z','#1a0f26',ENCRE,1.6);P(c,'M31,0 Q20,-10 8.5,0 Q20,8 31,0 Z','#1a0f26',ENCRE,1.6);
  P(c,'M0,-8 L3.5,-3 L0,2 L-3.5,-3 Z',ROUGE,ENCRE,1.3);for(const x of[-34,-24,24,34])C(c,x,10.5-Math.abs(x)*.06,1.5,IVOIRE,0)},
hibou(c){const B='#9a6638',B2='#6b4226',V='#f6e3bd';P(c,'M-42,35 Q0,29 42,35',null,ENCRE,8);P(c,'M-42,35 Q0,29 42,35',null,'#7a4d2a',4.6);
  P(c,'M-20,-22 L-27,-39 L-9,-29 Z',B);P(c,'M20,-22 L27,-39 L9,-29 Z',B);P(c,'M0,-31 C-27,-31 -29,0 -25,16 C-20,33 20,33 25,16 C29,0 27,-31 0,-31 Z',B);
  El(c,0,13,14,16,0,V,ENCRE,1.6);P(c,'M-6,7 L-3,10 L0,7 L3,10 L6,7 M-6,15 L-3,18 L0,15 L3,18 L6,15',null,B2,1.6);
  P(c,'M-25,2 Q-31,15 -22,26',null,B2,3.2);P(c,'M25,2 Q31,15 22,26',null,B2,3.2);
  C(c,-11.5,-10,12.5,V,ENCRE,1.8);C(c,11.5,-10,12.5,V,ENCRE,1.8);C(c,-11.5,-10,7.4,'#ffcf40',ENCRE,1.4);C(c,11.5,-10,7.4,'#ffcf40',ENCRE,1.4);C(c,-11.5,-10,3.8,ENCRE,0);C(c,11.5,-10,3.8,ENCRE,0);C(c,-13,-11.8,1.4,'#fff',0);C(c,10,-11.8,1.4,'#fff',0);
  P(c,'M-3.6,-3 L3.6,-3 L0,5.5 Z','#f08a3c',ENCRE,1.5);P(c,'M-10,31 L-10,35 M-6,31 L-6,35 M6,31 L6,35 M10,31 L10,35',null,'#f08a3c',2.6)},
miroir(c){c.save();c.rotate(.3);P(c,'M-4.4,12 L4.4,12 L5.4,40 Q0,45 -5.4,40 Z',OR2);El(c,0,-12,24,28,0,OR1);El(c,0,-12,18,22,0,'#c2e9f4',ENCRE,1.8);
  P(c,'M-10,-20 L3,-31 M-13,-7 L9,-27',null,'rgba(255,255,255,.9)',3.2);C(c,0,-42,3.8,ROUGE,ENCRE,1.4);c.restore();ET(c,32,-26,7.5,OR1);ET(c,-34,4,5);ET(c,30,22,4)},
chapeau(c){const N='#33244a',L='#b59ae0';c.save();c.translate(18,-8);c.rotate(.85);RR(c,-3,-34,6,50,2,N,L,1.5);RR(c,-3,-34,6,10,2,IVOIRE,L,1.5);c.restore();
  El(c,0,23,37,9.5,0,N,L,1.8);P(c,'M-21,21 L-23,-22 Q0,-31 23,-22 L21,21 Q0,28 -21,21 Z',N,L,1.8);P(c,'M-21.5,9 Q0,16 21.5,9 L21,21 Q0,28 -21,21 Z',ROUGE,L,1.6);El(c,0,-23,23,5.4,0,'#4a3668',L,1.6);
  ET(c,-31,-32,8,OR1);ET(c,-38,-6,4.5);ET(c,40,-36,6,OR1);ET(c,6,-42,4)},
telephone(c){c.save();c.rotate(.12);RR(c,-18,-35,36,70,6.5,'#2a1e3c','#c9b6e6',2);RR(c,-14.5,-29,29,54,2.5,'#4fc3d9',ENCRE,1.4);P(c,'M-14.5,-6 L14.5,-22 L14.5,-29 L-3,-29 L-14.5,-22 Z','rgba(255,255,255,.22)',0);
  CO(c,0,-3,.36,ROUGE,ENCRE,1.4);C(c,0,30,2.3,'#c9b6e6',0);c.restore();ET(c,31,-30,7.5,OR1);P(c,'M-30,-14 Q-37,-6 -31,2 M-37,-20 Q-47,-6 -38,8',null,IVOIRE,2.4);ET(c,-30,28,4.5)},
fourchette(c){const A='#e6edf3';c.save();c.rotate(-.5);P(c,'M-3.2,-6 L3.2,-6 L3.8,40 Q0,45 -3.8,40 Z',A);El(c,0,-24,11.5,17.5,0,A);El(c,-3,-28,4,8,.2,'rgba(255,255,255,.7)',0);c.restore();
  c.save();c.rotate(.5);P(c,'M-3.2,-4 L3.2,-4 L3.8,40 Q0,45 -3.8,40 Z',A);P(c,'M-11,-43 L-11,-16 Q-11,-4 0,-4 Q11,-4 11,-16 L11,-43 L7,-43 L7,-18 L2,-18 L2,-43 L-2,-43 L-2,-18 L-7,-18 L-7,-43 Z',A);c.restore();ET(c,0,-38,5,OR1);ET(c,0,36,4,OR1)},
boussole(c){const a=new Path2D();a.arc(0,-43,5.5,0,TAU);P(c,a,null,ENCRE,5);P(c,a,null,OR1,2.2);C(c,0,0,38,OR1);C(c,0,0,31,IVOIRE,ENCRE,1.8);
  for(let i=0;i<16;i++){const q=i*TAU/16;P(c,`M${Math.cos(q)*26.5},${Math.sin(q)*26.5} L${Math.cos(q)*30},${Math.sin(q)*30}`,null,ENCRE,i%4?1:2)}
  for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4+TAU/8);P(c,'M0,-15 L3.6,0 L-3.6,0 Z',OR2,ENCRE,1.2);c.restore()}
  for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4);P(c,'M0,-25 L5.6,0 L0,0 Z',i===0?ROUGE:ENCRE,ENCRE,1.2);P(c,'M0,-25 L-5.6,0 L0,0 Z',i===0?'#f08a8a':'#fff',ENCRE,1.2);c.restore()}C(c,0,0,3.2,OR1,ENCRE,1.3)},
roue(c){C(c,0,0,36,OR1);C(c,0,0,28.5,'#3a245a',ENCRE,1.8);for(let i=0;i<8;i++){c.save();c.rotate(i*TAU/8);P(c,'M-2.6,-29 L2.6,-29 L2,-7 L-2,-7 Z',OR1,ENCRE,1.3);C(c,0,-39.5,4.6,i%2?IVOIRE:ROUGE,ENCRE,1.5);c.restore()}
  C(c,0,0,9.5,OR2);C(c,0,0,3.8,ROUGE,ENCRE,1.3);P(c,'M-4,47 L4,47 L0,39 Z',IVOIRE,ENCRE,1.4)},
bougie(c){C(c,0,-28,21,'rgba(255,214,120,.3)',0);P(c,'M0,-45 Q10,-32 0,-21 Q-10,-32 0,-45 Z','#ffb43c');P(c,'M0,-36 Q4.5,-30 0,-24.5 Q-4.5,-30 0,-36 Z','#fff3c4',0);P(c,'M0,-21 L0,-14',null,ENCRE,2);
  P(c,'M-10.5,-14 L10.5,-14 L10.5,25 L-10.5,25 Z',IVOIRE);P(c,'M-10.5,-14 L10.5,-14 L10.5,-4 Q7.5,3 4.5,-4 Q2,-9 -1,-3 Q-4,7 -7,-2 Q-9,-6 -10.5,-1 Z','#fff',ENCRE,1.4);
  P(c,'M22,27 Q37,25 33,14 Q30,8 24,12',null,ENCRE,5.6);P(c,'M22,27 Q37,25 33,14 Q30,8 24,12',null,OR1,2.6);El(c,0,27,25,7.4,0,OR1);P(c,'M-13,26 Q0,32 13,26 L11,32 Q0,37 -11,32 Z',OR2)},
pieces(c){for(let i=0;i<4;i++){El(c,i%2?3:-2,37-i*6.5,22,7,0,i%2?OR1:OR2)}El(c,-2,17.5,15,4.2,0,null,'rgba(120,70,10,.5)',1.2);
  const p=(x,y,r,a,k)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(1,k);C(c,0,0,r,OR1);C(c,0,0,r*.72,null,'rgba(120,70,10,.55)',1.3);PT(c,0,0,r*.46,5,.45,OR2,0);c.restore()};
  p(-24,-18,12,-.3,.82);p(22,-28,10,.4,.6);p(8,-4,11,.1,.9);p(-6,-40,7.5,.2,.7);ET(c,34,-6,6);ET(c,-36,8,5);ET(c,-34,-40,4)},
facettes(c){P(c,'M0,-48 L0,-29',null,IVOIRE,1.8);const col=['#ff7ab8','#5fd4f0',OR1,'#b48cf0'];for(let i=0;i<8;i++){const q=i*TAU/8+.2;P(c,`M${Math.cos(q)*33},${Math.sin(q)*33} L${Math.cos(q)*46},${Math.sin(q)*46}`,null,col[i%4],2.8)}
  c.save();const b=new Path2D();b.arc(0,0,29,0,TAU);c.clip(b);const g=c.createRadialGradient(-9,-11,2,0,0,29);g.addColorStop(0,'#f4f8ff');g.addColorStop(.5,'#9fb2d6');g.addColorStop(1,'#465680');c.fillStyle=g;c.fillRect(-30,-30,60,60);
  const R=graine(9);for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const v=R();if(v>.3)continue;c.fillStyle=v<.12?'rgba(255,255,255,.85)':v<.2?'rgba(255,122,184,.6)':'rgba(95,212,240,.6)';const y=j*6.6,w=Math.sqrt(Math.max(0,29*29-y*y)),x=Math.sin(i*.36)*w;c.fillRect(x-2.4,y-3,5.4,6)}
  for(let j=-4;j<=4;j++)P(c,`M-30,${j*6.6+3.3} L30,${j*6.6+3.3}`,null,'rgba(30,36,70,.55)',1);for(let i=-4;i<=4;i++)El(c,0,0,Math.abs(Math.sin((i+.5)*.36))*29,29,0,null,'rgba(30,36,70,.55)',1);
  c.restore();C(c,0,0,29,null,ENCRE,2.4);ET(c,-13,-14,6,'#fff');ET(c,36,34,5,OR1);ET(c,-38,26,4)},
montgolfiere(c){const B='M0,-46 C-35,-46 -37,-9 -11,16 L11,16 C37,-9 35,-46 0,-46 Z';El(c,-34,24,10,4.6,0,'rgba(255,255,255,.85)',0);El(c,-28,20,7,4.6,0,'rgba(255,255,255,.85)',0);El(c,36,2,9,4,0,'rgba(255,255,255,.85)',0);El(c,31,-1,6,4,0,'rgba(255,255,255,.85)',0);
  P(c,B,ROUGE,0);c.save();c.clip(new Path2D(B));P(c,'M0,-46 C-13,-30 -13,0 -5,16 L5,16 C13,0 13,-30 0,-46 Z',IVOIRE,0);El(c,-25,-14,6.5,32,.2,OR1,0);El(c,25,-14,6.5,32,-.2,OR1,0);c.restore();P(c,B,null,ENCRE,2.4);
  P(c,'M-11,16 L11,16 L9,21 L-9,21 Z',OR2,ENCRE,1.6);P(c,'M-8,21 L-7,30 M8,21 L7,30 M0,21 L0,30',null,ENCRE,1.5);RR(c,-8.5,30,17,12,2.5,'#9a6a3a');P(c,'M-8.5,36 L8.5,36',null,ENCRE,1.2)},
vague(c){P(c,'M-46,38 L-46,10 C-34,-4 -18,-27 4,-33 C24,-38 39,-24 32,-9 C28,-18 16,-20 9,-13 C22,-6 32,12 46,16 L46,38 Z','#2f9ec0');
  P(c,'M-46,38 L-46,24 C-30,11 -10,7 6,13 C22,19 34,27 46,27 L46,38 Z','#63c8de',0);P(c,'M-36,10 C-26,-4 -12,-18 2,-23',null,'rgba(255,255,255,.5)',2.2);P(c,'M-46,38 L-46,10 C-34,-4 -18,-27 4,-33 C24,-38 39,-24 32,-9 C28,-18 16,-20 9,-13 C22,-6 32,12 46,16 L46,38',null,ENCRE,2.4);
  for(const[x,y,r]of[[3,-33,5],[13,-35,5.6],[23,-32,5.2],[31,-24,4.8],[33,-14,4.2]])C(c,x,y,r,IVOIRE,ENCRE,1.5);C(c,43,-28,2.4,IVOIRE,0);C(c,39,-38,1.9,IVOIRE,0);C(c,-6,-41,2.1,IVOIRE,0)},
eclipse(c){for(let i=0;i<24;i++){c.save();c.rotate(i*TAU/24);P(c,`M-2.6,-25 L0,${i%2?-37:-47} L2.6,-25 Z`,i%3?OR1:IVOIRE,0);c.restore()}C(c,0,0,27,'#fff0c2',0);C(c,0,0,23,'#150c20','#9a7fd0',1.6);
  C(c,-7,-6,5,'rgba(154,127,208,.14)',0);C(c,8,7,3.4,'rgba(154,127,208,.14)',0);C(c,17,-17,4.6,'#fff',0);ET(c,17,-17,9,'#fff')},
tempete(c){P(c,NUAGE,'#cfd6e6');P(c,'M-26,-14 Q-20,-10 -14,-14 M4,-14 Q10,-10 16,-14',null,ENCRE,2);El(c,-2,-2,5.5,3.6,0,ENCRE,0);
  const s=d=>{P(c,d,null,ENCRE,6);P(c,d,null,IVOIRE,3)};s('M-4,8 Q14,6 28,12 Q40,18 34,27 Q29,33 23,27');s('M-34,20 Q-12,14 6,24 Q16,30 10,37 Q6,41 1,36');s('M-30,36 Q-18,32 -10,40');
  P(c,'M32,38 Q40,32 44,40 Q38,45 32,38 Z','#e08a3a',ENCRE,1.4);P(c,'M-40,6 Q-34,0 -28,7 Q-35,12 -40,6 Z','#3fa860',ENCRE,1.4)},
levres(c){P(c,'M-35,0 Q-21,-21 -8,-12 Q0,-7 8,-12 Q21,-21 35,0 Q0,8 -35,0 Z',ROUGE);P(c,'M-35,0 Q0,8 35,0 Q17,25 0,25 Q-17,25 -35,0 Z','#ea5c6c');P(c,'M-35,0 Q0,8 35,0',null,ENCRE,2);
  P(c,'M-11,15 Q0,19 11,15',null,'rgba(255,255,255,.7)',2.8);CO(c,30,-30,.3);CO(c,-30,-30,.22,'#f08aa6');CO(c,38,22,.18,'#f08aa6');ET(c,-36,22,5,OR1)},
laurier(c){const F=new Path2D('M0,0 Q6.5,-5.8 14.5,0 Q6.5,5.8 0,0 Z');
  for(const s of[-1,1]){c.save();c.scale(s,1);const tige=new Path2D();tige.arc(0,0,33,Math.PI/2-.14,-1.02,true);P(c,tige,null,ENCRE,3.8);P(c,tige,null,OR2,1.6);
    for(let i=0;i<7;i++){const q=Math.PI/2-(.3+i*.31),k=1-i*.04;for(const d of[1,-1]){c.save();c.translate(Math.cos(q)*33,Math.sin(q)*33);c.rotate(q-Math.PI/2+d*.6);c.scale(k,k);P(c,F,d>0?OR1:OR2,ENCRE,1.5);P(c,'M2.5,0 L10.5,0',null,'rgba(42,22,54,.4)',1);c.restore()}}
    c.save();c.translate(Math.cos(-1.02)*33,Math.sin(-1.02)*33);c.rotate(-1.02-Math.PI/2);c.scale(.72,.72);P(c,F,OR1,ENCRE,1.5);c.restore();c.restore()}
  PT(c,0,-3,18,5,.46,OR1,ENCRE,2);PT(c,0,-3,8,5,.46,'#fff3c4',0);
  P(c,'M-3,34 L-15,47 L-8.5,44.5 L-6,49 L1,37 Z',ROUGE,ENCRE,1.5);P(c,'M3,34 L15,47 L8.5,44.5 L6,49 L-1,37 Z',ROUGE,ENCRE,1.5);RR(c,-5.5,29.5,11,8,2.5,ROUGE,ENCRE,1.5)},
eclair(c){P(c,NUAGE,'#cfd6e6');P(c,'M-30,-16 Q-22,-22 -14,-18',null,'rgba(255,255,255,.8)',2.6);P(c,'M4,-12 L-15,17 L-2,17 L-11,44 L19,8 L5,8 L15,-12 Z',OR1);CO(c,29,28,.26);CO(c,-30,26,.2,'#f08aa6')},
};

/* fonds des vignettes */
const FONDS={nuit:['#24348a','#0b1238'],prune:['#6a3190','#2a1040'],sarcelle:['#23929a','#0d3a4a'],ambre:['#eaa848','#a04e1a'],rose:['#d6608a','#6a1f48'],vert:['#35a068','#0f4030'],ciel:['#69b8e6','#24508a'],bordeaux:['#a02c46','#3d0d1c'],encre:['#2a1846','#07040f']};
const ARCANES={
  soleil:{nom:'Le Soleil',fond:'ciel'},lune:{nom:'La Lune',fond:'nuit'},etoile:{nom:'L’Étoile',fond:'prune'},coeur:{nom:'Le Cœur',fond:'sarcelle'},cle:{nom:'La Clé',fond:'bordeaux'},
  oeil:{nom:'L’Œil',fond:'prune'},trefle:{nom:'Le Trèfle',fond:'ambre'},gateau:{nom:'Le Gâteau',fond:'sarcelle'},canape:{nom:'Le Canapé',fond:'ambre'},chaussette:{nom:'La Chaussette',fond:'nuit'},
  note:{nom:'La Chanson',fond:'prune'},sablier:{nom:'Le Sablier',fond:'bordeaux'},plume:{nom:'La Plume',fond:'vert'},coupe:{nom:'La Coupe',fond:'nuit'},cloche:{nom:'La Cloche',fond:'sarcelle'},
  de:{nom:'Les Dés',fond:'vert'},masque:{nom:'Le Masque',fond:'bordeaux'},hibou:{nom:'Le Hibou',fond:'nuit'},miroir:{nom:'Le Miroir',fond:'rose'},chapeau:{nom:'Le Magicien',fond:'ambre'},
  telephone:{nom:'Le Téléphone',fond:'rose'},fourchette:{nom:'Le Festin',fond:'bordeaux'},boussole:{nom:'La Boussole',fond:'sarcelle'},roue:{nom:'La Roue',fond:'vert'},bougie:{nom:'La Bougie',fond:'nuit'},
  chat:{nom:'Le Chat noir',fond:'nuit'},comete:{nom:'La Comète',fond:'nuit'},couronne:{nom:'La Couronne',fond:'prune'},eclair:{nom:'Le Coup de foudre',fond:'nuit'},pieces:{nom:'La Pluie d’or',fond:'bordeaux'},
  facettes:{nom:'La Danse',fond:'prune'},montgolfiere:{nom:'Le Grand Voyage',fond:'ciel'},vague:{nom:'La Vague',fond:'nuit'},eclipse:{nom:'L’Éclipse',fond:'encre'},tempete:{nom:'La Tempête',fond:'sarcelle'},
  levres:{nom:'Les Bisous',fond:'prune'},laurier:{nom:'La Gloire',fond:'bordeaux'}};
const ROMAINS=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV','XXVI','XXVII','XXVIII','XXIX','XXX','XXXI','XXXII','XXXIII','XXXIV','XXXV','XXXVI','XXXVII'];
Object.keys(ARCANES).forEach((k,i)=>{ARCANES[k].cle=k;ARCANES[k].num=ROMAINS[i]});
/* la carte de la grande prédiction finale, pour toute la table */
ICONES.bonne=c=>{c.save();c.scale(.86,.86);ICONES.etoile(c);c.restore();ET(c,-34,-34,7,OR1);ET(c,36,-30,5.5);ET(c,-38,30,5);ET(c,34,36,7,OR1);C(c,-44,-2,1.6,IVOIRE,0);C(c,44,4,1.6,IVOIRE,0)};
ARCANES.bonne={cle:'bonne',nom:'La Bonne Étoile',fond:'nuit',num:'XL'};

const GRAIN_PAPIER=grain(128,26,17);
function icone(x,cle,cx,cy,t){x.save();x.translate(cx,cy);x.scale(t/100,t/100);x.lineJoin='round';x.lineCap='round';ICONES[cle](x);x.restore()}
function texteAjuste(x,txt,cx,y,large,taille,police){let t=taille;do{x.font=police.replace('$',t.toFixed(1));if(x.measureText(txt).width<=large)break;t*=.96}while(t>taille*.4);x.fillText(txt,cx,y);return t}

/* ---------- face d'une carte ---------- */
function fabFace(a,w,h,proph){
  const c=toile(w,h),x=c.getContext('2d'),r=w*.07;x.lineJoin='round';
  x.save();rectRond(x,0,0,w,h,r);x.clip();
  let g=x.createLinearGradient(0,0,w,h);if(proph){g.addColorStop(0,'#7c152c');g.addColorStop(.5,'#5a0d20');g.addColorStop(1,'#330611')}else{g.addColorStop(0,'#fdf3da');g.addColorStop(.55,'#f4e6c4');g.addColorStop(1,'#e6d2a6')}
  x.fillStyle=g;x.fillRect(0,0,w,h);
  x.globalCompositeOperation='multiply';x.globalAlpha=proph?.5:.75;x.fillStyle=x.createPattern(GRAIN_PAPIER,'repeat');x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  g=x.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,h*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,proph?'rgba(10,0,4,.5)':'rgba(128,84,30,.3)');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.restore();
  const or=dorure(x,0,0,w,h),trait=proph?or:'#3a2244';
  x.strokeStyle=trait;x.lineWidth=w*.014;rectRond(x,w*.04,w*.04,w-w*.08,h-w*.08,r*.7);x.stroke();
  x.strokeStyle=or;x.lineWidth=w*.007;rectRond(x,w*.062,w*.062,w-w*.124,h-w*.124,r*.5);x.stroke();
  /* fenêtre en arche */
  const wx=w*.125,ww=w*.75,wy=h*.128,wh=h*.615,cx=w/2,cy=wy+wh*.54;
  const arche=()=>{x.beginPath();x.moveTo(wx,wy+wh);x.lineTo(wx,wy+ww/2);x.arc(cx,wy+ww/2,ww/2,Math.PI,0);x.lineTo(wx+ww,wy+wh);x.closePath()};
  x.save();arche();x.clip();const f=FONDS[proph?'encre':a.fond];g=x.createRadialGradient(cx,cy,0,cx,cy,wh*.72);g.addColorStop(0,f[0]);g.addColorStop(1,f[1]);x.fillStyle=g;x.fillRect(wx,wy,ww,wh);
  x.translate(cx,cy);for(let i=0;i<12;i++){x.rotate(TAU/12);x.fillStyle=proph?'rgba(240,200,110,.075)':'rgba(255,255,255,.065)';x.beginPath();x.moveTo(0,0);x.lineTo(-wh*.12,-wh);x.lineTo(wh*.12,-wh);x.fill()}
  x.setTransform(1,0,0,1,0,0);const R=graine(a.num.length*31+a.nom.length*7);for(let i=0;i<26;i++){const px=wx+R()*ww,py=wy+R()*wh,d=Math.hypot(px-cx,py-cy);if(d<ww*.36)continue;x.fillStyle=proph?'rgba(246,214,130,.7)':'rgba(255,255,255,.6)';x.beginPath();x.arc(px,py,w*(.003+R()*.005),0,TAU);x.fill()}
  g=x.createLinearGradient(0,wy,0,wy+wh*.25);g.addColorStop(0,'rgba(0,0,0,.38)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(wx,wy,ww,wh*.25);
  x.restore();
  icone(x,a.cle,cx,cy,ww*.86);
  x.strokeStyle=proph?'#1a0409':'#3a2244';x.lineWidth=w*.02;arche();x.stroke();x.strokeStyle=or;x.lineWidth=w*.008;arche();x.stroke();
  /* numéro, ou sceau pour une prophétie */
  x.textAlign='center';x.textBaseline='middle';
  if(proph){x.fillStyle=or;x.font=`700 ${w*.058}px Cinzel,Georgia,serif`;try{x.letterSpacing=(w*.016)+'px'}catch(e){}x.fillText('PROPHÉTIE',cx+w*.008,h*.083);try{x.letterSpacing='0px'}catch(e){}}
  else{x.fillStyle='#3a2244';x.font=`700 ${w*.078}px Cinzel,Georgia,serif`;x.fillText(a.num,cx,h*.086);const l=x.measureText(a.num).width/2+w*.05;
    for(const s of[-1,1]){x.beginPath();x.moveTo(cx+s*l,h*.083-w*.014);x.lineTo(cx+s*(l+w*.014),h*.083);x.lineTo(cx+s*l,h*.083+w*.014);x.lineTo(cx+s*(l-w*.014),h*.083);x.closePath();x.fillStyle=OR2;x.fill()}}
  /* nom */
  const nom=a.nom.toUpperCase(),mots=nom.split(' '),pol='900 $px Cinzel,Georgia,serif';x.fillStyle=proph?or:'#2a1636';
  x.font=pol.replace('$',w*.105);
  if(x.measureText(nom).width>w*.8&&mots.length>2){const k=Math.ceil(mots.length/2),l1=mots.slice(0,k).join(' '),l2=mots.slice(k).join(' ');texteAjuste(x,l1,cx,h*.812,w*.8,w*.088,pol);texteAjuste(x,l2,cx,h*.892,w*.8,w*.088,pol)}
  else{texteAjuste(x,nom,cx,h*.845,w*.8,w*.112,pol);
    x.strokeStyle=proph?or:OR2;x.lineWidth=w*.008;x.beginPath();x.moveTo(w*.3,h*.912);x.lineTo(w*.46,h*.912);x.moveTo(w*.54,h*.912);x.lineTo(w*.7,h*.912);x.stroke();x.fillStyle=proph?or:OR2;x.beginPath();x.moveTo(cx,h*.912-w*.016);x.lineTo(cx+w*.016,h*.912);x.lineTo(cx,h*.912+w*.016);x.lineTo(cx-w*.016,h*.912);x.fill()}
  if(proph){ // sceau de cire
    const sx=w*.84,sy=h*.74,sr=w*.085;x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=w*.02;x.shadowOffsetY=w*.008;x.fillStyle='#c22335';x.beginPath();for(let i=0;i<=30;i++){const q=i*TAU/30,d=sr*(1+.07*Math.sin(q*5+1));x.lineTo(sx+Math.cos(q)*d,sy+Math.sin(q)*d)}x.fill();x.restore();
    g=x.createRadialGradient(sx-sr*.3,sy-sr*.3,0,sx,sy,sr);g.addColorStop(0,'rgba(255,150,150,.6)');g.addColorStop(1,'rgba(80,0,10,.3)');x.fillStyle=g;x.beginPath();x.arc(sx,sy,sr*.72,0,TAU);x.fill();
    x.fillStyle='rgba(70,0,10,.75)';etoile(x,sx,sy,sr*.46,5,.45);x.fill()}
  return c}

/* ---------- dos des cartes : bleu nuit et dorure ---------- */
function fabDos(w,h){
  const c=toile(w,h),x=c.getContext('2d'),r=w*.07,cx=w/2,cy=h/2;x.lineJoin='round';x.lineCap='round';
  x.save();rectRond(x,0,0,w,h,r);x.clip();
  let g=x.createRadialGradient(cx,cy,0,cx,cy,h*.7);g.addColorStop(0,'#22308a');g.addColorStop(.6,'#131c58');g.addColorStop(1,'#090e34');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.globalCompositeOperation='overlay';x.globalAlpha=.6;x.fillStyle=x.createPattern(GRAIN_PAPIER,'repeat');x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over';x.globalAlpha=1;
  const or=dorure(x,0,0,w,h);
  /* treillis */
  x.save();rectRond(x,w*.1,w*.1,w-w*.2,h-w*.2,r*.4);x.clip();x.strokeStyle=or;x.globalAlpha=.3;x.lineWidth=w*.005;const pas=w*.115;
  for(let k=-h;k<w+h;k+=pas){x.beginPath();x.moveTo(k,0);x.lineTo(k+h,h);x.moveTo(k,0);x.lineTo(k-h,h);x.stroke()}
  x.globalAlpha=.55;x.fillStyle=or;for(let j=0;j*pas/2<h;j++)for(let i=-1;i*pas<w+pas;i++){x.beginPath();x.arc(i*pas+(j%2?pas/2:0)+w*.04,j*pas/2,w*.007,0,TAU);x.fill()}
  x.restore();
  /* médaillon central */
  const Rm=w*.33;x.fillStyle='#0a0f38';x.beginPath();x.arc(cx,cy,Rm,0,TAU);x.fill();x.strokeStyle=or;x.lineWidth=w*.016;x.stroke();x.lineWidth=w*.006;x.beginPath();x.arc(cx,cy,Rm*.9,0,TAU);x.stroke();
  x.fillStyle=or;for(let i=0;i<24;i++){const q=i*TAU/24,r1=Rm*.5,r2=Rm*(i%2?.72:.86),d=TAU/110;x.beginPath();x.moveTo(cx+Math.cos(q-d*2)*r1,cy+Math.sin(q-d*2)*r1);x.lineTo(cx+Math.cos(q)*r2,cy+Math.sin(q)*r2);x.lineTo(cx+Math.cos(q+d*2)*r1,cy+Math.sin(q+d*2)*r1);x.fill()}
  x.beginPath();x.arc(cx,cy,Rm*.44,0,TAU);x.fillStyle='#0a0f38';x.fill();x.strokeStyle=or;x.lineWidth=w*.01;x.stroke();
  x.save();x.translate(cx-Rm*.04,cy);x.rotate(-.5);x.fillStyle=or;x.beginPath();x.arc(0,0,Rm*.3,54.4*RAD,305.6*RAD);x.arc(Rm*.12,0,Rm*.25,282.6*RAD,77.4*RAD,true);x.fill();x.restore();
  x.fillStyle=or;etoile(x,cx+Rm*.16,cy-Rm*.02,Rm*.1,5,.45);x.fill();
  /* haut et bas : étoiles en miroir */
  for(const s of[-1,1]){const y=cy+s*h*.36;x.fillStyle=or;etincelle(x,cx,y,w*.07);x.fill();etincelle(x,cx-w*.17,y+s*w*.02,w*.035);x.fill();etincelle(x,cx+w*.17,y+s*w*.02,w*.035);x.fill();
    x.strokeStyle=or;x.lineWidth=w*.007;x.beginPath();x.arc(cx,cy+s*h*.5,h*.215,s>0?Math.PI*1.2:Math.PI*.2,s>0?Math.PI*1.8:Math.PI*.8);x.stroke()}
  for(const[px,py]of[[0,0],[w,0],[w,h],[0,h]]){x.strokeStyle=or;x.lineWidth=w*.008;for(const k of[.2,.26]){x.beginPath();x.arc(px,py,w*k,0,TAU);x.stroke()}}
  x.restore();
  x.strokeStyle=or;x.lineWidth=w*.02;rectRond(x,w*.045,w*.045,w-w*.09,h-w*.09,r*.65);x.stroke();x.lineWidth=w*.007;rectRond(x,w*.078,w*.078,w-w*.156,h-w*.156,r*.45);x.stroke();
  x.strokeStyle='rgba(4,6,30,.9)';x.lineWidth=w*.012;rectRond(x,w*.006,w*.006,w-w*.012,h-w*.012,r);x.stroke();
  return c}

/* ombre douce d'une carte, à poser dessous */
function fabOmbre(w,h){const m=w*.5,c=toile(w+2*m,h+2*m),x=c.getContext('2d');x.shadowColor='rgba(0,0,0,.95)';x.shadowBlur=w*.16;x.shadowOffsetX=c.width*2;x.fillStyle='#000';rectRond(x,m-c.width*2,m,w,h,w*.07);x.fill();c.marge=m;return c}
/* médaillon du panneau de texte : l'arcane dans un anneau d'or */
function fabMedaillon(a,t,proph){const c=toile(t,t),x=c.getContext('2d'),m=t/2,f=FONDS[proph?'encre':a.fond];
  let g=x.createRadialGradient(m,m,0,m,m,m);g.addColorStop(0,f[0]);g.addColorStop(1,f[1]);x.fillStyle=g;x.beginPath();x.arc(m,m,m*.9,0,TAU);x.fill();
  x.save();x.beginPath();x.arc(m,m,m*.9,0,TAU);x.clip();x.translate(m,m);for(let i=0;i<12;i++){x.rotate(TAU/12);x.fillStyle='rgba(255,255,255,.06)';x.beginPath();x.moveTo(0,0);x.lineTo(-m*.14,-m);x.lineTo(m*.14,-m);x.fill()}x.restore();
  icone(x,a.cle,m,m,t*.66);x.strokeStyle='#170a22';x.lineWidth=t*.05;x.beginPath();x.arc(m,m,m*.91,0,TAU);x.stroke();x.strokeStyle=dorure(x,0,0,t,t);x.lineWidth=t*.032;x.beginPath();x.arc(m,m,m*.93,0,TAU);x.stroke();x.lineWidth=t*.01;x.beginPath();x.arc(m,m,m*.85,0,TAU);x.stroke();return c}
