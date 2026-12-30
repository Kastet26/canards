/* Karaoké, version originale : les paroles viennent de LRCLIB (lrclib.net), une base ouverte et gratuite, sans compte ni clé.
   Elles s'affichent À CÔTÉ de la vidéo, jamais dessus. Rien n'est gardé : elles sont redemandées à chaque chanson.
   Une vidéo n'a pas toujours la durée du disque (introduction du clip) : on prend la version des paroles dont la durée est la plus proche,
   et l'hôte peut recaler d'un bouton (« 1re phrase maintenant », plus tôt, plus tard). */
const PAROLES={
  norme:t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),
  /* ce qu'on demande à la base : le titre de la vidéo sans ses mentions (« clip officiel », « remastered », « feat. … ») */
  demande(t){return String(t||'').replace(/[([][^)\]]*[)\]]/g,' ').replace(/\b(feat|ft)\b\.?.*$/i,' ').replace(/\b(official|officiel(le)?|clip|music|video|vid[ée]o|audio|lyrics?|paroles?|remaster(ed|is[ée])?|version|hd|hq|4k|\d{4})\b/gi,' ').replace(/[-–—|:•"«»*]+/g,' ').replace(/\s+/g,' ').trim()},
  async api(q){const u='https://lrclib.net/api/search?q='+encodeURIComponent(q);let r;
    /* la base demande aux programmes de se nommer ; si le navigateur refuse cet en-tête, on redemande sans */
    try{r=await fetch(u,{headers:{'Lrclib-Client':'Geogame karaoke 1.0'}})}catch(e){r=await fetch(u)}
    if(!r.ok)throw Error(r.status===429?'trop':'http');const j=await r.json();return Array.isArray(j)?j:[]},
  /* « [01:02.50] texte » → [[62.5,'texte'], …] ; une ligne vide marque un passage sans paroles */
  lrc(t){const L=[];for(const l of String(t||'').split('\n')){const m=/^\s*((?:\[\d+:\d+(?:[.:]\d+)?\])+)(.*)$/.exec(l);if(!m)continue;const x=m[2].replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim();
      for(const h of m[1].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g))L.push([+h[1]*60+ +h[2]+(h[3]?+('0.'+h[3]):0),x])}
    return L.sort((a,b)=>a[0]-b[0])},
  /* la part des mots de a qu'on retrouve dans b */
  part(a,b){const A=this.norme(a).split(' ').filter(m=>m.length>1),B=' '+this.norme(b)+' ';return A.length?A.filter(m=>B.includes(' '+m+' ')).length/A.length:0},
  /* les versions possibles pour une vidéo : [{nom, art, s, L (calées) ou T (texte seul), a (l'artiste est bien nommé)}] */
  async cherche(ti,q,chaine){const foin=[ti,q,chaine].join(' '),vus=new Set(),C=[];
    for(const d of[this.demande(ti),this.demande(q)]){if(!d||d.length<2||vus.has(d.toLowerCase()))continue;vus.add(d.toLowerCase());
      for(const r of await this.api(d)){if(!r||r.instrumental||this.part(r.trackName,foin)<.6)continue;const L=this.lrc(r.syncedLyrics),T=String(r.plainLyrics||'').split('\n').map(l=>l.trim());
        if(L.length>3||T.filter(Boolean).length>3)C.push({nom:String(r.trackName||''),art:String(r.artistName||''),s:+r.duration||0,L:L.length>3?L:null,T,a:this.part(r.artistName,foin)>=.5?1:0})}
      if(C.some(x=>x.a))break}
    return C},
  /* la meilleure version pour une vidéo de d secondes (0 = durée inconnue) : l'artiste d'abord, puis des paroles calées, puis la durée la plus proche.
     Rend {L, exact, nom, art} ; exact : même durée à deux secondes près, donc paroles en place sans réglage */
  choisit(C,d){if(!C.length)return null;const e=x=>d&&x.s?Math.abs(x.s-d):d?60:0,r=[...C].sort((x,y)=>y.a-x.a||(x.L?0:1)-(y.L?0:1)||e(x)-e(y))[0];
    if(r.L)return{L:r.L,exact:!!d&&e(r)<=2,nom:r.nom,art:r.art};
    /* texte seul : on répartit les lignes sur la chanson, c'est un simple repère */
    const T=r.T.filter((l,i)=>l||r.T[i-1]),n=T.length,D=d||r.s||200,t0=D*.07,pas=(D*.9-t0)/Math.max(1,n);return{L:T.map((l,i)=>[t0+i*pas,l]),exact:false,flou:true,nom:r.nom,art:r.art}}
};
