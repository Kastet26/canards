/* Les surprises de la tablette du mur : leur liste et les moments de la soirée. Lu par l'écran (tablette.js) et par la télécommande (tablette-tele.js).

   POUR AJOUTER UNE SURPRISE : une ligne dans L (h : son dossier, n : son nom, inv : 1 si elle peut faire une courte apparition pendant un autre moment),
   puis sa clé dans le moment qui lui va. Une page absente du site est laissée de côté.
   Ce que sa page peut dire à la tablette, facultatif :  window.SURPRISE={occupe(){…}}  vrai tant que quelqu'un joue : on ne la change pas.

   Les heures se comptent en minutes depuis midi : 19 h = 420, 2 h du matin = 840. Une soirée va d'un midi à l'autre. */
window.SURPRISES=(()=>{
/* le scanner ne passe plus tout seul (le devin a pris sa place le 31/12), il reste au choix sur la télécommande */
const L={devin:{h:'devin/',n:'Le devin dans sa boule',inv:1},scanner:{h:'scanner/',n:'Le scanner corporel',inv:0},bestiole:{h:'bestiole/',n:'La bestiole',inv:1},distributeur:{h:'distributeur/',n:'Le distributeur automatique',inv:1},
  bouton:{h:'bouton/',n:'Le bouton interdit',inv:1},ascenseur:{h:'ascenseur/',n:'L’ascenseur',inv:0},
  /* la liste des boissons ne passe pas toute seule : au choix sur la télécommande (« Garder celle-ci » pour qu'elle reste) */
  boissons:{h:'boissons/',n:'Les boissons',inv:0}};
/* s : ce qui passe. Plusieurs surprises : elles se relaient toutes les TOUR minutes */
const MOMENTS=[{k:'arrivee',n:'L’arrivée',h:420,s:['devin']},{k:'repas',n:'Le repas',h:510,s:['bestiole']},{k:'fete',n:'La fête',h:630,s:['distributeur','bouton']},{k:'nuit',n:'La fin de nuit',h:840,s:['ascenseur']}];
/* minutes : relais entre les surprises d'un même moment, entre deux apparitions, durée d'une apparition, durée minimale d'un moment choisi à la main ; TRANQUILLE : secondes sans y toucher */
const R={TOUR:12,ENTRE:15,VISITE:3,CHOISI:45,TRANQUILLE:120};
const depuisMidi=t=>{const d=new Date(t);return((d.getHours()*60+d.getMinutes()+d.getSeconds()/60)+720)%1440},jour=t=>{const d=new Date(t-12*3600e3);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const mn=s=>{const m=/^(\d\d?):(\d\d)$/.exec(s);return m?((+m[1]%24)*60+ +m[2]+720)%1440:-1},hm=m=>{m=((Math.round(m)+720)%1440+1440)%1440;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},dit=m=>hm(m).replace(/^0/,'').replace(':',' h ').replace(' h 00',' h');
/* les heures de départ réglées (une par moment), remises dans l'ordre si l'une passe devant la suivante */
const heures=p=>MOMENTS.map((m,i)=>p&&p[i]>=0&&p[i]<1440?+p[i]:m.h);
/* quel moment est-il ? main : {i, t} le moment choisi à la main et l'heure du choix : il dure au moins CHOISI minutes, les suivants attendent leur tour.
   Rend {i, main, suiv, h} : le moment, s'il est choisi à la main, l'indice du suivant et son heure (-1 s'il n'y en a plus) */
function moment(t,p,main){const H=heures(p),x=depuisMidi(t);let i=0,h=H.slice(),m=null;
  if(main&&main.i>=0&&main.i<MOMENTS.length&&jour(main.t)===jour(t)){m=main;const x0=depuisMidi(main.t);h=h.map((v,k)=>k<main.i?-1:k===main.i?0:Math.max(v,x0+R.CHOISI*(k-main.i)))}
  for(let k=1;k<h.length;k++)if(h[k]<0||(h[k]<=x&&h[k]>=h[i]))i=k;if(m&&i<m.i)i=m.i;
  const s=h.findIndex((v,k)=>k>i&&v>x);return{i,main:!!m&&i===m.i,suiv:s,h:s<0?-1:h[s]}}
return{L,MOMENTS,R,moment,heures,mn,hm,dit,depuisMidi,jour}})();
