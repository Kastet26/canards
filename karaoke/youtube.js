/* YouTube côté écran : le lecteur officiel (iframe) et la recherche officielle (YouTube Data API v3, clé facultative gardée sur ce PC).
   Règles de YouTube suivies ici : rien par-dessus la vidéo, lecture seulement quand elle est visible, publicités laissées telles quelles. */
const YTB={
  /* ---------- lecteur ---------- */
  p:null,pret:false,api:null,sur:()=>{},id:'',joue:false,dp:-1,dw:0,
  charge(){return this.api||(this.api=new Promise((ok,ko)=>{if(window.YT&&YT.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{this.api=null;s.remove();ko()};document.head.append(s)}))},
  /* sur(evenement, detail) : 'joue', 'pause', 'fin', 'erreur' (code), 'bloque' */
  async lance(id){this.id=id;try{await this.charge()}catch(e){if(this.id===id)this.sur('erreur','reseau');return}
    if(this.id!==id)return;
    if(this.p){if(this.pret)this.p.loadVideoById(id);return}
    this.p=new YT.Player('lecteur',{width:'100%',height:'100%',videoId:id,playerVars:{autoplay:1,playsinline:1,rel:0,fs:0,iv_load_policy:3,origin:location.origin},events:{
      /* si la chanson a changé pendant le chargement, on prend la nouvelle ; si elle est finie, on ne lance rien */
      onReady:()=>{this.pret=true;if(!this.id)this.p.stopVideo();else if(this.id!==id)this.p.loadVideoById(this.id);else this.p.playVideo()},
      onStateChange:e=>{this.joue=e.data===1;if(this.id)this.sur({0:'fin',1:'joue',2:'pause'}[e.data]||'',e.data)},
      onError:e=>{if(this.id)this.sur('erreur',e.data)},
      onAutoplayBlocked:()=>{if(this.id)this.sur('bloque')}}})},
  stop(){this.id='';this.joue=false;if(this.pret)try{this.p.stopVideo()}catch(e){}},
  position(){try{return this.pret&&this.p.getCurrentTime?this.p.getCurrentTime()||0:0}catch(e){return 0}},
  duree(){try{return this.pret&&this.p.getDuration?this.p.getDuration()||0:0}catch(e){return 0}},
  /* le lecteur ne donne sa position que quelques fois par seconde : entre deux, on la prolonge à l'horloge (pour suivre les paroles) */
  temps(){const p=this.position(),t=performance.now()/1000;if(p!==this.dp){this.dp=p;this.dw=t}return this.joue?p+Math.min(1,t-this.dw):p},

  /* ---------- recherche ---------- */
  cle:localStorage.getItem('kr_cle')||'',memoire:new Map(),epuise:0,panne:'',
  get cherchable(){return!!this.cle&&Date.now()>this.epuise},
  async api3(chemin,q){const u=new URL('https://www.googleapis.com/youtube/v3/'+chemin);for(const k in q)u.searchParams.set(k,q[k]);u.searchParams.set('key',this.cle);
    let r,j;try{r=await fetch(u);j=await r.json()}catch(e){throw Error('reseau')}
    if(!r.ok){const m=j&&j.error&&j.error.errors&&j.error.errors[0]&&j.error.errors[0].reason||'';throw Error(/quota|rateLimit/i.test(m)||r.status===429?'quota':'cle')}return j},
  /* une clé acceptée répond à cette demande, qui n'entame pas les 100 recherches du jour */
  async essaie(cle){const avant=this.cle;this.cle=cle;try{await this.api3('videos',{part:'id',id:'dQw4w9WgXcQ'});localStorage.setItem('kr_cle',cle);this.epuise=0;this.panne='';return''}catch(e){this.cle=avant;return e.message}},
  oublie(){this.cle='';localStorage.removeItem('kr_cle')},
  secondes(iso){const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso||'');return m?(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0):0},
  texte(h){return new DOMParser().parseFromString(String(h||''),'text/html').documentElement.textContent},
  /* rend [{v, ti, ch, s, of}] dans l'ordre de YouTube : vidéos lisibles sur un autre site, de moins de dix minutes.
     orig = 0 : versions karaoké ; orig = 1 : la chanson d'origine (catégorie Musique), of : 1 pour une vidéo officielle (chaîne VEVO ou « Topic », « clip officiel ») */
  async cherche(q,orig){q=orig||/karaok/i.test(q)?q:q+' karaoké';const c=(orig?'o:':'k:')+q.toLowerCase();if(this.memoire.has(c))return this.memoire.get(c);
    try{const dem={part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',maxResults:20,safeSearch:'moderate',relevanceLanguage:'fr',regionCode:'FR',q};if(orig)dem.videoCategoryId='10';
      const a=await this.api3('search',dem),ids=(a.items||[]).map(i=>i.id&&i.id.videoId).filter(Boolean);let L=[];
      if(ids.length){const b=await this.api3('videos',{part:'snippet,contentDetails,status',id:ids.join()}),D=new Map((b.items||[]).map(i=>[i.id,i]));
        L=ids.map(i=>D.get(i)).filter(i=>i&&i.status.embeddable!==false&&i.snippet.liveBroadcastContent==='none').map(i=>({v:i.id,ti:this.texte(i.snippet.title).slice(0,90),ch:this.texte(i.snippet.channelTitle).slice(0,40),s:this.secondes(i.contentDetails.duration)})).filter(i=>i.s>30&&i.s<=600)
          .filter(i=>!orig||!/karaok|instrumental/i.test(i.ti)).map(i=>({...i,of:orig&&(/vevo$| - topic$/i.test(i.ch)||/\b(official|officiel|clip)\b/i.test(i.ti))?1:0}))}
      this.memoire.set(c,L);this.panne='';return L}
    catch(e){if(e.message==='quota'){this.epuise=Date.now()+3600e3}if(e.message!=='reseau')this.panne=e.message;throw e}}
};
