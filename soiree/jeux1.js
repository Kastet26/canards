/* Jeux de soirée au sol, première série : Statues à thème, Le cercle de danse. */
'use strict';
/* un cadre doré de musée avec le mannequin sur son socle */
function cadreMusee(z,pose,saut){const fh=z.h*.96,fw=Math.min(fh*.72,z.w*.5),fx=z.cx-fw/2,fy=z.cy-fh/2,e=fw*.075;x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=m*.04;x.shadowOffsetY=m*.012;
  let gr=x.createLinearGradient(fx,fy,fx+fw,fy+fh);gr.addColorStop(0,'#f8e199');gr.addColorStop(.35,'#b98a2f');gr.addColorStop(.65,'#f3d57c');gr.addColorStop(1,'#96691c');x.fillStyle=gr;rr(x,fx,fy,fw,fh,e*.4);x.fill();x.restore();
  x.strokeStyle='rgba(90,60,10,.75)';x.lineWidth=e*.12;rr(x,fx+e*.36,fy+e*.36,fw-e*.72,fh-e*.72,e*.2);x.stroke();x.strokeStyle='rgba(255,240,190,.7)';x.lineWidth=e*.06;rr(x,fx+e*.16,fy+e*.16,fw-e*.32,fh-e*.32,e*.3);x.stroke();
  gr=x.createRadialGradient(z.cx,z.cy-fh*.12,fw*.08,z.cx,z.cy,fh*.62);gr.addColorStop(0,'#46705c');gr.addColorStop(1,'#1b3025');x.fillStyle=gr;x.fillRect(fx+e,fy+e,fw-2*e,fh-2*e);
  x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=e*.1;x.strokeRect(fx+e,fy+e,fw-2*e,fh-2*e);
  const sol=fy+fh-e-fh*.085;gr=x.createLinearGradient(0,sol,0,sol+fh*.06);gr.addColorStop(0,'#efe9dc');gr.addColorStop(1,'#a9a294');x.fillStyle=gr;rr(x,z.cx-fw*.3,sol-fh*.004,fw*.6,fh*.06,3);x.fill();
  mannequin(z.cx,sol,fh*.66,pose,{saut});return{fx,fy,fw,fh}}
/* taches de lumière colorées qui se promènent sur le sol */
function lumieres(z,f,cols=['#ff5a7a','#59c2ff','#ffd24a']){x.save();x.globalCompositeOperation='lighter';cols.forEach((c,i)=>{const a=now*(.35+i*.11)+i*2.1,px=z.cx+Math.cos(a)*z.w*.34,py=z.cy+Math.sin(a*1.3)*z.h*.34,r=m*.36,gr=x.createRadialGradient(px,py,0,px,py,r);
    gr.addColorStop(0,c+Math.round(clamp(f)*70).toString(16).padStart(2,'0'));gr.addColorStop(1,c+'00');x.fillStyle=gr;x.fillRect(px-r,py-r,2*r,2*r)});x.restore()}

/* ---------- Statues à thème : dans la galerie du musée ---------- */
jeu('statues',{nom:'Statues à thème',emo:'🗿',tags:['Musique','Tout le groupe'],
 mot:'On danse dans la galerie du musée. La musique coupe : un thème s’affiche, le mannequin montre la pose, et plus personne ne bouge quand le gardien passe.',
 regles:['On danse sur la piste tant que la musique joue.','À la coupure, le thème s’affiche en haut et le mannequin du tableau montre la pose. Chacun la prend, à sa façon.','Quand le gardien passe avec sa lampe, plus un geste. Qui bouge s’assoit jusqu’à la statue suivante.','La musique repart toute seule et le jeu enchaîne les statues.'],
 musique:1,textes:1,defaut:{st_n:10,st_t:8},
 regl:[['st_n','Nombre de statues',[[6,'6'],[10,'10'],[15,'15']]],['st_t','Durée de la pose',[[6,'6 s'],[8,'8 s'],[12,'12 s']]]],
 /* dallage de marbre en damier, veiné, avec un cercle de laiton incrusté */
 peint(c){const n=Math.round(5*Math.max(W,H)/m),cw=Math.max(W,H)/n;for(let j=0;j*cw<H;j++)for(let i=0;i*cw<W;i++){const s=(i+j)%2;c.fillStyle=s?'#cfc8b8':'#f0eadd';c.fillRect(i*cw,j*cw,cw+1,cw+1);
     c.save();c.beginPath();c.rect(i*cw,j*cw,cw,cw);c.clip();for(let k=0;k<6;k++){c.strokeStyle='rgba('+(s?'88,80,72':'150,138,124')+','+rnd(.24,.06)+')';c.lineWidth=rnd(2.4,.5);let px=i*cw+rnd(cw),py=j*cw;c.beginPath();c.moveTo(px,py);for(let q=0;q<6;q++){px+=rnd(cw*.2,-cw*.2);py+=cw/6;c.lineTo(px,py)}c.stroke()}c.restore();
     c.strokeStyle='rgba(70,58,44,.55)';c.lineWidth=1.5;c.strokeRect(i*cw,j*cw,cw,cw)}
   grain(c,.7);const z=zone(),r=Math.min(z.w,z.h)*.49;c.strokeStyle='#a97c30';c.lineWidth=m*.014;c.beginPath();c.arc(z.cx,z.cy,r,0,TAU);c.stroke();c.strokeStyle='rgba(255,232,165,.7)';c.lineWidth=m*.004;c.beginPath();c.arc(z.cx,z.cy,r-m*.003,0,TAU);c.stroke();ombreBords(c,.5)},
 va(p){this.ph=p;this.t0=now},
 debut(){this.tire=this.tire||pioche(STATUES);this.n=0;this.danse()},
 danse(){this.va('danse');this.dur=rnd(22,13);this.pas=DANSE[['disco','twist','mains','rock','vague','saute'][rnd(6)|0]];MUS.style='disco';MUS.bpm=112;MUS.joue(true)},
 avance(){const d=now-this.t0;
   if(this.ph==='danse'&&d>this.dur){this.th=this.tire();this.de=this.vue;this.tl=lecture(this.th.t)+1.5;this.va('pose');MUS.joue(false);SON.cloche()}
   else if(this.ph==='pose'&&d>this.tl){this.va('fige');this.sec=-1}
   else if(this.ph==='fige'){const s=Math.ceil(REG.st_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}if(d>REG.st_t){this.n++;this.va('bravo');SON.bravo();confettis(W/2,zone().cy,90);if(this.n<REG.st_n)MUS.joue(true)}}
   else if(this.ph==='bravo'&&d>3.2){if(this.n>=REG.st_n){this.va('fin');MUS.joue(true)}else this.danse()}
   else if(this.ph==='fin'&&d>12){this.n=0;this.danse()}},
 image(en){const z=zone();x.drawImage(this.fond,0,0,W,H);
   if(!en){const th=STATUES[Math.floor(now/5)%STATUES.length];lumieres(z,.5);cadreMusee(z,th.p);haut({etq:'STATUE !',emo:th.e,txt:th.t,sous:'Prenez la pose du mannequin',c:'#ff9a5e'});bas(th.t,'#ff9a5e');return}
   this.avance();const d=now-this.t0,ph=this.ph,th=this.th,N=REG.st_n;
   if(ph==='danse'||ph==='fin'||ph==='bravo'){lumieres(z,1);const u=.5-.5*Math.cos(now*TAU*.95);this.vue=mixPose(this.pas[0],this.pas[1],lisse(u));cadreMusee(z,this.vue,Math.abs(Math.sin(now*TAU*.95))*z.h*.018)}
   else{/* la galerie s'assombrit ; pendant la pose, la lampe du gardien balaie le sol */
     x.fillStyle='rgba(8,12,28,'+(ph==='fige'?.5:.5*clamp(d*2))+')';x.fillRect(0,0,W,H);
     if(ph==='fige'){const u=d/REG.st_t*2,s=u<1?u:2-u,px=lerp(-.12,1.12,lisse(s))*W,py=z.cy+Math.sin(d*1.7)*z.h*.26,r=m*.3,gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(255,244,200,.5)');gr.addColorStop(.6,'rgba(255,236,170,.2)');gr.addColorStop(1,'rgba(255,236,170,0)');
       x.save();x.globalCompositeOperation='lighter';x.fillStyle=gr;x.fillRect(px-r,py-r,2*r,2*r);x.restore()}
     this.vue=mixPose(this.de||th.p,th.p,ph==='pose'?lisse(d/.8):1);const f=cadreMusee(z,this.vue);
     if(ph==='fige'){const r=Math.min(z.h*.17,(W-(f.fx+f.fw))*.3);anneau(f.fx+f.fw+r*1.7,z.cy,r,1-d/REG.st_t,'#ff5a4e',Math.max(1,Math.ceil(REG.st_t-d)))}}
   if(ph==='danse'){haut({etq:'STATUE '+(this.n+1)+' SUR '+N,txt:'Dansez !',sous:'La musique va se couper d’un moment à l’autre',a:d*2});bas('Dansez !')}
   else if(ph==='pose'){haut({etq:'STATUE !',emo:th.e,txt:th.t,sous:'Prenez la pose du mannequin',c:'#ff9a5e',prog:1-d/this.tl});bas(th.t,'#ff9a5e')}
   else if(ph==='fige'){haut({etq:'ON NE BOUGE PLUS',emo:th.e,txt:th.t,sous:'Le gardien passe avec sa lampe',c:'#ff5a4e'});bas('On ne bouge plus !','#ff5a4e')}
   else if(ph==='bravo'){haut({etq:'BRAVO',txt:'Relâchez tout !',sous:this.n<N?'La musique repart':'C’était la dernière statue',c:'#7be07f'});bas('Bravo !','#7be07f')}
   else{haut({etq:'FIN DE LA VISITE',txt:'Bravo les statues !',sous:'Une nouvelle partie commence dans un instant',c:'#7be07f'});bas('Bravo les statues !','#7be07f')}}});

/* ---------- Le cercle de danse : sur la scène, sous le projecteur ---------- */
const COTES=[{nom:'rouge',c:'#ff5a4e',a:-Math.PI/2},{nom:'bleu',c:'#4fb4ff',a:0},{nom:'vert',c:'#5fd67a',a:Math.PI/2},{nom:'jaune',c:'#ffd24a',a:Math.PI}];
jeu('cercle',{nom:'Le cercle de danse',emo:'💃',tags:['Musique','Tout le groupe'],
 mot:'La musique joue et tout le monde entoure la scène. Le projecteur choisit qui vient danser au centre, et dans quel style.',
 mur:{mot:'La musique joue et tout le monde fait face à l’écran. Le projecteur choisit qui vient danser devant, et dans quel style.',regles:['Tout le monde se place face à l’écran : le côté gauche de la salle est jaune, le côté droit est bleu.','Le projecteur tourne, puis appelle un côté de la salle ou une famille de danseurs, par exemple « ceux qui portent du bleu ».','Les appelés viennent au milieu, devant l’écran, et dansent dans le style imposé, que le mannequin montre. Les autres tapent dans leurs mains.','Une fois sur cinq, tout le monde est appelé.']},
 regles:['Tout le monde se place autour de la piste : chaque bord a sa couleur.','Le projecteur tourne, puis appelle un côté de la piste ou une famille de danseurs, par exemple « ceux qui portent du bleu ».','Les appelés viennent au centre et dansent dans le style imposé, que le mannequin montre. Les autres tapent dans leurs mains.','Une fois sur cinq, tout le monde est appelé au centre.'],
 musique:1,textes:1,defaut:{ce_t:20,ce_qui:'mix',ce_suiv:0},
 regl:[['ce_t','Durée d’une danse',[[15,'15 s'],[20,'20 s'],[30,'30 s']]],['ce_qui','Qui danse',[['mix','Côtés et familles'],['cotes','Côtés seulement']]],['ce_suiv','Nouveau morceau à chaque danse',[[0,'Non'],[1,'Oui']]]],
 /* plancher de scène sombre, croix de marquage au centre, un liseré de couleur par bord */
 peint(c){parquet(c,{n:15,teinte:22,clair:17,sat:30});const z=zone();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=m*.006;c.lineCap='round';const e=m*.03;c.beginPath();c.moveTo(z.cx-e,z.cy-e);c.lineTo(z.cx+e,z.cy+e);c.moveTo(z.cx+e,z.cy-e);c.lineTo(z.cx-e,z.cy+e);c.stroke();
   ombreBords(c,.75,.3);const t=m*.014;COTES.forEach((k,i)=>{if(MUR&&!(i%2))return;c.fillStyle=k.c;c.globalAlpha=.85;if(i===0)c.fillRect(0,0,W,t);else if(i===1)c.fillRect(W-t,0,t,H);else if(i===2)c.fillRect(0,H-t,W,t);else c.fillRect(0,0,t,H)});c.globalAlpha=1},
 va(p){this.ph=p;this.t0=now},
 debut(){this.tStyle=this.tStyle||pioche(STYLES);this.tQui=this.tQui||pioche(QUI);this.tCote=this.tCote||pioche(MUR?[1,3]:[0,1,2,3]);this.n=0;MUS.style='disco';MUS.bpm=112;MUS.joue(true);this.tirage()},
 tirage(){this.va('tirage');this.st=this.tStyle();this.ci=-1;this.cran=-1;
   if(this.n%5===4){this.qui='Tout le monde !';this.cq='#ffcf50'}else if(REG.ce_qui==='mix'&&Math.random()<.55){this.qui=this.tQui();this.cq='#ffcf50'}else{this.ci=this.tCote();this.qui=MUR?'Le côté '+(this.ci===1?'droit':'gauche')+' de la salle':'Le côté '+COTES[this.ci].nom;this.cq=COTES[this.ci].c}
   this.a1=(this.ci<0?rnd(TAU):COTES[this.ci].a)+TAU*3;this.tq=lecture(this.qui)+.5;this.ts=lecture(this.st.t)+1.5},
 avance(){const d=now-this.t0;
   if(this.ph==='tirage'&&d>3.4){this.va('qui');SON.cloche()}
   else if(this.ph==='qui'&&d>this.tq)this.va('style');
   else if(this.ph==='style'&&d>this.ts){this.va('danse');this.sec=-1;SON.bip()}
   else if(this.ph==='danse'){const s=Math.ceil(REG.ce_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}if(d>REG.ce_t){this.va('bravo');SON.bravo();confettis(W/2,zone().cy,80);this.n++}}
   else if(this.ph==='bravo'&&d>3){if(REG.ce_suiv)MUS.suivant();this.tirage()}},
 /* faisceau du projecteur : une tache chaude au sol */
 spot(px,py,r,f=1){const gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(255,240,205,'+.42*f+')');gr.addColorStop(.7,'rgba(255,225,160,'+.2*f+')');gr.addColorStop(1,'rgba(255,225,160,0)');x.save();x.globalCompositeOperation='lighter';x.fillStyle=gr;x.fillRect(px-r,py-r,2*r,2*r);x.restore();
   x.strokeStyle='rgba(255,240,200,'+.35*f+')';x.lineWidth=m*.004;x.beginPath();x.arc(px,py,r*.72,0,TAU);x.stroke()},
 /* le bord désigné s'allume et des chevrons pointent vers le centre */
 bord(i,f){if(MUR&&!(i%2))return;const k=COTES[i],z=zone(),t=m*.03;x.save();x.globalAlpha=f;x.shadowColor=k.c;x.shadowBlur=m*.05;x.fillStyle=k.c;if(i===0)x.fillRect(0,ZH.y+ZH.h+g*.3,W,t);else if(i===1)x.fillRect(W-t,0,t,H);else if(i===2)x.fillRect(0,H-t,W,t);else x.fillRect(0,0,t,H);x.shadowBlur=0;
   const dx=Math.cos(k.a),dy=Math.sin(k.a),L=(i%2?z.w:z.h)*.5;for(let q=0;q<3;q++){const u=((now*.9+q/3)%1),px=z.cx+dx*L*(.92-u*.55),py=z.cy+dy*L*(.92-u*.55),e=m*.035;x.globalAlpha=f*Math.sin(u*Math.PI);x.strokeStyle=k.c;x.lineWidth=m*.012;x.lineCap='round';x.lineJoin='round';
     x.beginPath();x.moveTo(px-dy*e+dx*e*.6,py+dx*e+dy*e*.6);x.lineTo(px-dx*e*.4,py-dy*e*.4);x.lineTo(px+dy*e+dx*e*.6,py-dx*e+dy*e*.6);x.stroke()}x.restore()},
 image(en){const z=zone(),R=Math.min(z.w,z.h);x.drawImage(this.fond,0,0,W,H);
   const danseur=(st,f)=>{const v=st.v||1,P=DANSE[st.d],u=.5-.5*Math.cos(now*TAU*.9*v),hm=Math.min(z.h*.56,z.w*.36),px=z.x+hm*.49+g*.2;mannequin(px,z.cy+hm*.5,hm,mixPose(P[0],P[1],lisse(u)),{saut:Math.abs(Math.sin(now*TAU*.9*v))*hm*(st.d==='saute'?.07:.02)*f})};
   if(!en){const st=STYLES[Math.floor(now/5)%STYLES.length];this.spot(z.cx,z.cy,R*.42);danseur(st,1);haut({etq:'STYLE IMPOSÉ',emo:st.e,txt:st.t,sous:MUR?'Le côté droit de la salle danse devant l’écran':'Le côté rouge danse au centre',c:COTES[MUR?1:0].c});bas(st.t,COTES[0].c);return}
   this.avance();const d=now-this.t0,ph=this.ph,st=this.st,c=this.cq;
   if(ph==='tirage'){const u=clamp(d/3.2),a=lerp(this.a1-TAU*3-1,this.a1,1-Math.pow(1-u,3)),cr=Math.floor(a/(Math.PI/2)+.5);if(cr!==this.cran){this.cran=cr;SON.tic(2)}this.spot(z.cx+Math.cos(a)*z.w*.34,z.cy+Math.sin(a)*z.h*.34,R*.24);
     bord(((cr%4)+4)%4);haut({etq:'DANSE '+(this.n+1),txt:'Qui vient danser ?',sous:'Le projecteur choisit…',a:d*2.5});bas('Qui vient danser ?')}
   else{const k=ph==='qui'?lisse(d/.9):1,a=this.a1,sx=lerp(z.cx+Math.cos(a)*z.w*.34,z.cx,k),sy=lerp(z.cy+Math.sin(a)*z.h*.34,z.cy,k),bat=ph==='danse'?1+.04*Math.sin(now*TAU*1.8):1;this.spot(sx,sy,R*lerp(.24,.42,k)*bat,ph==='bravo'?1.3:1);
     if(this.ci>=0&&ph!=='bravo')this.bord(this.ci,1);else if(ph!=='bravo'&&this.qui==='Tout le monde !')for(let i=0;i<4;i++)this.bord(i,.8);
     if(ph!=='qui')danseur(st,ph==='danse'?1:.5);
     if(ph==='danse'){const r=Math.min(z.h*.16,z.w*.1);anneau(z.x+z.w-r*1.5,z.cy,r,1-d/REG.ce_t,c,Math.max(1,Math.ceil(REG.ce_t-d)))}
     if(ph==='qui'){haut({etq:MUR?'DEVANT L’ÉCRAN':'AU CENTRE DE LA PISTE',txt:this.qui,sous:MUR?'Avancez au milieu, devant l’écran':'Avancez sous le projecteur',c,prog:1-d/this.tq,a:d*3});bas(this.qui,c)}
     else if(ph==='style'){haut({etq:'STYLE IMPOSÉ',emo:st.e,txt:st.t,sous:(MUR?'Devant l’écran : ':'Au centre : ')+this.qui.toLowerCase(),c,prog:1-d/this.ts});bas(st.t,c)}
     else if(ph==='danse'){haut({etq:'DANSEZ !',emo:st.e,txt:st.t,sous:'Les autres tapent dans leurs mains',c});bas(st.t,c)}
     else{haut({etq:'BRAVO',txt:'On applaudit les danseurs !',sous:'Le projecteur repart',c:'#7be07f'});bas('Bravo !','#7be07f')}}
   function bord(i){if(MUR&&!(i%2))return;const k=COTES[i],t=m*.03;x.save();x.globalAlpha=.9;x.shadowColor=k.c;x.shadowBlur=m*.05;x.fillStyle=k.c;if(i===0)x.fillRect(0,ZH.y+ZH.h+g*.3,W,t);else if(i===1)x.fillRect(W-t,0,t,H);else if(i===2)x.fillRect(0,H-t,W,t);else x.fillRect(0,0,t,H);x.restore()}}});
