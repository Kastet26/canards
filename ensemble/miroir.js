/* Le miroir des commandes : ce qui permet à la télécommande de l'hôte d'appuyer sur n'importe quel bouton d'un écran sans s'en approcher.
   La page des écrans (ensemble.js) relève ici les commandes que montre une appli ou un jeu dans son cadre (boutons, cases, listes, curseurs,
   champs de texte), les envoie dans son état, et rejoue sur la vraie page ce que la télécommande a choisi.

     MIROIR.leve(fenêtre)            → [{k,n,g,r,…}] dans l'ordre de la page, MAXI au plus
        k  'b' bouton (p:1 s'il est enfoncé ou choisi)    'c' case (v:0|1)    's' liste (v, o:[[valeur,texte]…])
           'r' curseur ou nombre (v, mi, ma, st)           't' texte (v, ph)
        n  son nom, g  le titre sous lequel il se trouve, r  le texte de sa ligne (« Chansons par invité »)
     MIROIR.agit(fenêtre,{i,k,n,r,v,e})   appuie sur la commande numéro i si elle porte toujours ce nom (sinon sur la seule qui le porte) ;
                                          v : la valeur à donner, e:1 : valide le champ (touche Entrée). Rend vrai si c'est fait.
     MIROIR.touche(fenêtre,'ArrowRight')  une touche du clavier, comme si on l'avait frappée devant l'écran

   On ne relève que ce qu'une personne devant l'écran pourrait toucher : rien de caché, de grisé, ni de recouvert par un panneau. Les commandes
   rangées hors de l'image (la barre d'une appli, qui attend qu'on touche le mur) comptent. Jamais un mot de passe ni un choix de fichier.
   Un lien qui ouvre une autre fenêtre ou un autre site est laissé de côté : sans vrai geste, le navigateur le bloquerait. */
(()=>{
const SEL='button,select,textarea,input,a[href],summary,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=option],[role=menuitem]',
  TITRES='h1,h2,h3,h4,legend,[role=heading]',CHAMPS=/^(INPUT|SELECT|TEXTAREA)$/,TEXTES=/^(text|search|tel|url|email|)$/,MAXI=80,OCTETS=9000,
  PLEIN=/^(plein écran|quitter le plein écran)$/i; // le navigateur n'obéit à ce bouton que sous un vrai doigt
const net=(s,n=60)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
const visible=(el,opaque)=>{try{return el.checkVisibility?el.checkVisibility({checkVisibilityCSS:true,checkOpacity:!!opaque}):el.getClientRects().length>0}catch(e){return false}};
/* le texte d'un élément, sans celui des commandes qu'il contient */
function sans(n){let s='';for(const c of n.childNodes){if(c.nodeType===3)s+=c.nodeValue;else if(c.nodeType===1&&!c.hidden&&!c.matches(SEL+',script,style,svg'))s+=' '+sans(c)}return s}
function nom(el){const t=el.tagName;let n=net(el.getAttribute('aria-label'));
  if(!n&&t==='INPUT'&&/^(button|submit|reset)$/.test(el.type))n=net(el.value);
  if(!n&&!CHAMPS.test(t))n=net(el.innerText||el.textContent)||net(el.title)||net(el.querySelector('img[alt]')?.alt);
  if(!n&&el.labels&&el.labels.length)n=net([...el.labels].map(sans).join(' '));
  return n||net(el.placeholder||el.title)}
/* le texte de la ligne où se trouve la commande : on remonte jusqu'au premier parent qui dit quelque chose ; une phrase entière n'est pas une étiquette */
function rang(el,racine){let p=el.parentElement;for(let i=0;i<4&&p&&p!==racine&&!p.matches('dialog,form,main,body,section,[role=tabpanel],[role=dialog]');i++,p=p.parentElement){
    let s='';if(p.tagName==='LABEL')s=sans(p);else for(const c of p.childNodes){if(c.nodeType===3)s+=c.nodeValue;else if(c.nodeType===1&&!c.contains(el)&&!c.matches(SEL+','+TITRES+',script,style')&&!c.querySelector(SEL)&&visible(c,true))s+=' '+(c.innerText||'')}
    s=s.replace(/\s+/g,' ').trim();if(s)return s.length>110?'':s}
  return''}
/* une personne devant l'écran pourrait-elle la toucher ? */
function atteint(el,win){const doc=win.document,cs=e=>win.getComputedStyle(e);let r=el.getBoundingClientRect(),moi=el;
  if((r.width<2||r.height<2)&&el.labels&&el.labels[0]){moi=el.labels[0];r=moi.getBoundingClientRect()}
  if(r.width<1||r.height<1)return false;
  const W=win.innerWidth,H=win.innerHeight,cx=r.left+r.width/2,cy=r.top+r.height/2,dans=(x,a,b)=>Math.min(Math.max(x,a),b);let fixe=cs(moi).position==='fixed';
  for(let p=moi.parentElement;p&&p!==doc.documentElement&&!fixe;p=p.parentElement){const s=cs(p),o=s.overflowX+' '+s.overflowY;
    if(/auto|scroll|hidden|clip/.test(o)){const q=p.getBoundingClientRect();
      if(cx<q.left||cx>q.right||cy<q.top||cy>q.bottom){if(!/auto|scroll/.test(o))return false;
        /* plus bas dans un panneau qui défile : elle compte si le panneau lui-même est à portée */
        const x=dans((Math.max(q.left,0)+Math.min(q.right,W))/2,0,W-1),y=dans((Math.max(q.top,0)+Math.min(q.bottom,H))/2,0,H-1),h=doc.elementFromPoint(x,y);return!!h&&p.contains(h)}}
    if(s.position==='fixed')fixe=true}
  if(cx<0||cy<0||cx>=W||cy>=H)return true;
  const h=doc.elementFromPoint(cx,cy);return!!h&&(moi.contains(h)||el.contains(h)||h.closest(SEL)===el||(h.closest('label')?.control===el))}
function decrit(el,win){const t=el.tagName,ty=(el.getAttribute('type')||'').toLowerCase();
  if(t==='INPUT'){if(ty==='checkbox'||ty==='radio')return{k:'c',v:el.checked?1:0};
    if(ty==='range'||(ty==='number'&&el.min!==''&&el.max!==''))return{k:'r',v:+el.value||0,mi:+el.min||0,ma:el.max===''?100:+el.max,st:+el.step||1};
    if(ty==='number')return{k:'t',v:String(el.value).slice(0,40),nb:1};
    if(ty==='button'||ty==='submit'||ty==='reset')return{k:'b'};
    return TEXTES.test(ty)?{k:'t',v:String(el.value).slice(0,200),ph:net(el.placeholder,50)}:null}
  if(t==='TEXTAREA')return{k:'t',v:String(el.value).slice(0,200),ph:net(el.placeholder,50)};
  if(t==='SELECT'){if(el.multiple)return null;return{k:'s',v:el.value,o:[...el.options].filter(o=>!o.disabled).slice(0,40).map(o=>[o.value,net(o.textContent,50)])}}
  if(t==='A'){let u;try{u=new URL(el.href,win.location.href)}catch(e){return null}if(u.origin!==win.location.origin||(el.target&&el.target!=='_self')||el.hasAttribute('download'))return null}
  const o={k:'b'},a=n=>el.getAttribute(n);
  if(a('aria-pressed')==='true'||a('aria-selected')==='true'||a('aria-checked')==='true'||a('aria-current')==='true'||a('aria-current')==='page')o.p=1;return o}
/* la liste, et les éléments dans le même ordre */
function tout(win){const doc=win.document,L=[],E=[];if(!doc||!doc.body)return{L,E};
  const M=[...doc.querySelectorAll('dialog[open]')].filter(d=>{try{return d.matches(':modal')}catch(e){return false}}),racine=M.length?M[M.length-1]:doc.documentElement;
  const tw=doc.createTreeWalker(racine,1,{acceptNode:n=>n.hidden||n.inert||n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='svg'?2:1});const T=[];let poids=0;
  for(let el=tw.nextNode();el&&L.length<MAXI;el=tw.nextNode()){
    if(el.matches(TITRES)){if(visible(el,true)){const t=net(sans(el),70);if(t)T.push([el.parentElement,t])}continue}
    if(!el.matches(SEL)||el.matches(':disabled')||el.getAttribute('aria-disabled')==='true'||el.closest('[inert]'))continue;
    /* une case dessinée par-dessus sa vraie case invisible reste une case */
    if(!visible(el,el.tagName!=='INPUT')||!atteint(el,win))continue;
    const o=decrit(el,win);if(!o)continue;o.n=nom(el);if(o.k==='b'&&PLEIN.test(o.n))continue;
    /* le titre qui la coiffe : le dernier dont le bloc la contient */
    while(T.length&&!(T[T.length-1][0]&&T[T.length-1][0].contains(el)))T.pop();const g=T.length?T[T.length-1][1]:'';const r=rang(el,racine);if(r&&r!==o.n&&r!==g)o.r=net(r,90);if(g)o.g=g;
    if(!o.n&&!o.r)continue;poids+=JSON.stringify(o).length+1;if(poids>OCTETS)break;L.push(o);E.push(el)}
  return{L,E}}
const signe=(el,v)=>{for(const k of v)el.dispatchEvent(new Event(k,{bubbles:true}))};
function agit(win,q){let L,E;try{({L,E}=tout(win))}catch(e){return false}
  const pareil=o=>o&&o.k===q.k&&o.n===q.n&&(o.r||'')===(q.r||'');let i=q.i|0;
  if(!pareil(L[i])){const C=L.map((o,j)=>pareil(o)?j:-1).filter(j=>j>=0);if(C.length!==1)return false;i=C[0]}
  const el=E[i],o=L[i];try{
    if(o.k==='b'||o.k==='c')el.click();
    else if(o.k==='s'){const v=String(q.v);if(!o.o.some(x=>x[0]===v))return false;el.value=v;signe(el,['input','change'])}
    else if(o.k==='r'){const v=Math.min(o.ma,Math.max(o.mi,+q.v));if(!isFinite(v))return false;el.value=v;signe(el,['input','change'])}
    else if(o.k==='t'){if(typeof q.v==='string'){el.focus({preventScroll:true});el.value=q.v.slice(0,200);signe(el,['input','change'])}
      if(q.e){if(el.form&&el.form.requestSubmit)el.form.requestSubmit();else touche(win,'Enter',el)}}
    return true}catch(e){return false}}
const TOUCHES={ArrowLeft:37,ArrowRight:39,ArrowUp:38,ArrowDown:40,Enter:13,' ':32,Escape:27};
function touche(win,k,sur){if(!(k in TOUCHES))return false;try{const doc=win.document,a=sur||(doc.activeElement&&doc.activeElement!==doc.body&&!CHAMPS.test(doc.activeElement.tagName)?doc.activeElement:doc.body),
    o={key:k,code:k===' '?'Space':k,keyCode:TOUCHES[k],which:TOUCHES[k],bubbles:true,cancelable:true,composed:true,view:win};
  a.dispatchEvent(new win.KeyboardEvent('keydown',o));a.dispatchEvent(new win.KeyboardEvent('keyup',o));return true}catch(e){return false}}
window.MIROIR={leve:win=>{try{return tout(win).L}catch(e){return[]}},agit,touche,MAXI};
})();
