/* La tablette du mur, sur la télécommande de l'hôte : ce qu'elle montre, « surprise suivante », garder celle-ci, choisir une surprise ou un moment de la
   soirée, régler les heures. Les ordres sont décrits en tête de ensemble/tablette.js. Ce fichier s'ajoute à tele.js (TELE) sans rien y changer. */
(()=>{
const va=()=>{const TE=window.TELE,S=window.SURPRISES;if(!TE||!S||document.getElementById('sTab'))return;const{el,bouton,dit}=TE,{L,MOMENTS}=S,moyen=s=>s.replace(/^L’/,'l’').replace(/^La /,'la ').replace(/^Le /,'le ');
  const st=el('style');st.textContent=`#taEtat b{display:block;font:800 21px/1.15 "Bricolage",sans-serif;font-stretch:84%}#taEtat span{display:block;margin-top:3px;color:#d8c9cf;font-size:15.5px}
#sTab h3{margin:4px 0 -4px;font:700 14.5px/1.2 "Bricolage",sans-serif;color:#c9b9c0}#taHeures summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}
#taHeures{border-top:1px solid #ffffff1f;padding-top:4px}#taHeures label{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:54px}
#taHeures input{min-height:46px;padding:0 12px;border-radius:14px;border:2px solid #5a4551;background:#1d1418;color:inherit;font:800 19px/1 "Bricolage",sans-serif}#taSouci{color:#ffd23f}`;document.head.append(st);
  const s=el('section'),carte=el('div','carte'),etat=el('div'),eNom=el('b'),eQuoi=el('span'),lCmd=el('div','ligne cmd'),
    bSuite=bouton('Surprise suivante ▶',()=>envoie({q:'suite'},'Le rideau se ferme, la suivante arrive.'),'vif'),bGarde=bouton('Garder celle-ci',()=>{const t=tb();if(t)envoie({q:'garde',v:t.g?0:1},t.g?'Les surprises défilent de nouveau.':'La tablette reste sur '+moyen(nom(t.s))+'.')}),
    lSur=el('div','ligne'),lMom=el('div','ligne'),bPrevu=bouton('Revenir aux heures prévues',()=>envoie({q:'prevu'},'La tablette suit de nouveau les heures prévues.')),
    plus=el('details'),aide=el('p','aide','Elle ne change jamais sous les doigts de quelqu’un : elle attend deux minutes sans que personne la touche. Tes ordres d’ici passent tout de suite.'),souci=el('p','aide');
  s.id='sTab';s.hidden=true;etat.id='taEtat';etat.append(eNom,eQuoi);lCmd.append(bSuite,bGarde);plus.id='taHeures';souci.id='taSouci';souci.hidden=true;
  const bSur=Object.keys(L).map(k=>{const b=bouton(L[k].n.replace(/^(La |Le |L’)/,'').replace(/^./,c=>c.toUpperCase()),()=>envoie({q:'va',v:k},'Le rideau se ferme : '+moyen(L[k].n)+' arrive.'),'pt');lSur.append(b);return[k,b]}),
    bMom=MOMENTS.map((m,i)=>{const b=bouton(m.n,()=>envoie({q:'moment',v:i},'On passe à '+moyen(m.n)+'.'),'pt');lMom.append(b);return b}),
    iH=MOMENTS.map((m,i)=>{const l=el('label'),e=el('input');e.type='time';e.onchange=()=>{const t=tb(),v=S.mn(e.value);if(!t||v<0)return;const p=S.heures(t.p).slice();p[i]=v;envoie({q:'heures',v:p},m.n+' commence maintenant à '+S.dit(v)+'.')};l.append(el('span','',m.n),e);plus.append(l);return e});
  plus.prepend(el('summary','','Régler les heures'));
  carte.append(etat,lCmd,souci,el('h3','','Montrer tout de suite'),lSur,el('h3','','Le moment de la soirée'),lMom,bPrevu,plus,aide);s.append(el('h2','','La tablette du mur'),carte);
  const apres=document.getElementById('ecrans').closest('section');apres.after(s);

  let V=[];const mur=()=>V.filter(x=>x.e.r==='mur'&&x.e.tb),tb=()=>(mur()[0]||{e:{}}).e.tb,nom=k=>(L[k]||{n:'la surprise'}).n;
  function envoie(o,mot){const M=mur();if(!M.length)return dit('La tablette ne répond pas.');for(const x of M)TE.ordre(x.e.id,{c:'tablette',...o});if(mot)dit(mot)}
  function peint(A){V=A;const M=mur();s.hidden=!M.length;if(s.hidden)return;const x=M[0],t=x.e.tb,D=t.d||[],m=MOMENTS[t.m]||MOMENTS[0],su=t.su&&MOMENTS[t.su[0]]?'Ensuite, '+moyen(MOMENTS[t.su[0]].n)+' à '+S.dit(t.su[1])+'.':'';
    eNom.textContent=x.e.v&&x.e.v.j?'Un jeu : '+x.e.v.t:t.r?'Le rideau change…':t.s?nom(t.s):'La première surprise arrive…';
    eQuoi.textContent=(t.g?'Tu la gardes : plus rien ne change.':t.vi===2?'Montrée à ta demande, un quart d’heure. Puis '+moyen(m.n)+' reprend.':t.vi===1?'Une courte apparition pendant '+moyen(m.n)+'.':m.n+(t.h?', choisi par toi':'')+'. '+su)+(t.o?' Quelqu’un s’en sert en ce moment.':'');
    bGarde.setAttribute('aria-pressed',String(!!t.g));bGarde.textContent=t.g?'Gardée':'Garder celle-ci';bSuite.disabled=D.length<2;bGarde.disabled=!t.s;
    for(const[k,b]of bSur){b.hidden=!D.includes(k);b.setAttribute('aria-pressed',String(k===t.s))}
    bMom.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===t.m)));bPrevu.hidden=!t.h&&t.vi!==2;
    const H=S.heures(t.p);iH.forEach((e,i)=>{if(document.activeElement!==e)e.value=S.hm(H[i])});
    const P=[];if(!x.e.plein)P.push('Touche la tablette une fois : elle prendra tout l’écran.');if(!x.e.son)P.push('Ses sons restent coupés tant que personne ne l’a touchée.');souci.hidden=!P.length;souci.textContent=P.join(' ')}
  TE.peints.push(peint)};
if(window.TELE)va();else document.addEventListener('tele-prete',va,{once:true});
})();
