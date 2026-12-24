/* Spotify piloté par les jeux du site : connexion PKCE (sans secret), pause, lecture, morceau suivant, file d'attente.
   Le Client ID et le jeton restent dans ce navigateur (localStorage) et servent à toutes les pages du site.
   Une seule adresse de retour à déclarer chez Spotify : celle de la page statues/, qui renvoie ensuite vers la page d'où l'on vient. */
(function(){
const LS=localStorage,RETOUR=new URL('../statues/',location.href).href;
/* ce que le site demande à Spotify : écouter et piloter le lecteur, et (juke-box) remplir une playlist. Un accord donné avant le juke-box
   n'a pas les droits de playlist : SPOT.peut('playlist-modify-private') le dit, et SPOT.connecte() les redemande en une fois. */
const DROITS='user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-modify-private playlist-modify-public';
const lis=()=>{try{return JSON.parse(LS.getItem('st_tok')||'null')}catch{return null}};
const SPOT=window.SPOT={cid:LS.getItem('st_cid')||'',tok:lis(),etat:'',prefere:null,m:null,voulu:true,fil:Promise.resolve(),retour:RETOUR,frein:0,
  get on(){return !!(this.tok&&this.tok.refresh)},
  peut(d){return this.on&&(' '+(this.tok.droits||'')+' ').includes(' '+d+' ')},
  b64(buf){return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  /* page = dossier du site où revenir après l'accord de Spotify (« musique », « blindtest ») ; plus = droits en plus (le juke-box qui joue lui-même la musique) */
  async connecte(cid,page,plus){cid=(cid||'').trim();if(!/^[0-9a-f]{32}$/i.test(cid))return false;
    this.cid=cid;LS.setItem('st_cid',cid);const v=this.b64(crypto.getRandomValues(new Uint8Array(48))),ch=this.b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
    sessionStorage.setItem('st_ver',v);LS.setItem('st_ver',v); /* gardé deux fois : une appli installée peut revenir de Spotify dans une autre fenêtre */
    /* dans un cadre de ensemble/, c'est toute la fenêtre qui part chez Spotify : sa page refuse de s'afficher dans un cadre */
    (window!==parent?top:window).location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({response_type:'code',client_id:cid,
      scope:DROITS+(plus?' '+plus:''),code_challenge_method:'S256',code_challenge:ch,redirect_uri:RETOUR,state:page||''});return true},
  garde(j){this.tok={access:j.access_token,refresh:j.refresh_token||this.tok?.refresh,exp:Date.now()+j.expires_in*1000,droits:j.scope||this.tok?.droits||''};LS.setItem('st_tok',JSON.stringify(this.tok))},
  async jetonVers(body){const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});
    if(!r.ok)throw new Error('jeton '+r.status);this.garde(await r.json())},
  async jeton(){if(!this.on)return null;if(Date.now()>this.tok.exp-60000){if(!this.rafr)this.rafr=this.jetonVers({grant_type:'refresh_token',refresh_token:this.tok.refresh,client_id:this.cid})
      .catch(e=>{console.warn(e);this.etat='perdu';this.tok=null;LS.removeItem('st_tok')}).finally(()=>this.rafr=null);await this.rafr}return this.tok?.access||null},
  async api(m,chemin,corps){if(m!=='GET'&&window.PRISE)PRISE.note(chemin);try{for(let essai=0;essai<2;essai++){const t=await this.jeton();if(!t)return null;
      const r=await fetch('https://api.spotify.com/v1'+chemin,{method:m,headers:{Authorization:'Bearer '+t,...(corps?{'Content-Type':'application/json'}:{})},body:corps?JSON.stringify(corps):undefined});
      if(r.status===401){this.tok.exp=0;continue}
      if(r.status===404){this.etat='aucun';return r}
      if(r.status===403){const j=await r.clone().json().catch(()=>null);if(j&&j.error&&j.error.reason==='PREMIUM_REQUIRED')this.etat='premium';return r}
      if(r.status===429){this.etat='trop';this.frein=Date.now()+1000*Math.min(600,Math.max(3,+r.headers.get('Retry-After')||8));return r}
      if(r.ok)this.etat='ok';return r}}catch(e){console.warn(e);this.etat='reseau'}return null},
  /* les ordres partent l'un après l'autre, jamais en même temps */
  suite(f){return this.fil=this.fil.then(f).catch(()=>null)},
  ordre(m,chemin){return this.suite(()=>this.api(m,chemin))},
  /* aucun appareil actif : on prend l'application Spotify ouverte (ordinateur d'abord) et on la réveille */
  async appareils(){const r=await this.api('GET','/me/player/devices');if(!r||r.status!==200)return null;const j=await r.json().catch(()=>null);return(j&&j.devices||[]).filter(d=>d.id&&!d.is_restricted)},
  /* l'appareil choisi dans le juke-box (prefere : {id, nom}) ; son identifiant peut changer, pas son nom */
  choisi(L){const p=this.prefere;return p&&(L.find(d=>d.id===p.id)||L.find(d=>d.name===p.nom))||null},
  /* '' : rien à changer, le bon appareil joue déjà (ou aucun n'a été choisi) */
  async vise(actuel){if(!this.prefere||actuel&&actuel===this.prefere.id)return'';const L=await this.appareils(),d=L&&this.choisi(L);return d&&!d.is_active?d.id:''},
  async appareil(){const L=await this.appareils();if(!L)return null;
    const d=this.choisi(L)||L.find(d=>d.is_active)||L.find(d=>d.type==='Computer')||L[0];if(!d)this.etat='aucun';return d?d.id:null},
  pause(){return this.on?this.ordre('PUT','/me/player/pause'):null},
  joue(){return this.on?this.suite(async()=>{let r=await this.api('PUT','/me/player/play');
    if(r&&r.status===404){const id=await this.appareil();if(id)r=await this.api('PUT','/me/player/play?device_id='+encodeURIComponent(id))}return r}):null},
  suivant(){return this.on?this.ordre('POST','/me/player/next'):null},
  avance(ms){return this.on?this.ordre('PUT','/me/player/seek?position_ms='+Math.max(0,Math.round(ms))):null},
  /* le jeu dit s'il veut de la musique ; Spotify n'est appelé que quand cela change */
  veut(b){if(!this.on)return;b=!!b;if(b===this.voulu)return;this.voulu=b;b?this.joue():this.pause()},
  lance(){if(!this.on)return;this.voulu=true;this.joue()},
  libre(){let f=null;if(this.on&&this.voulu===false){this.voulu=true;f=this.joue()}Promise.resolve(f).then(()=>window.PRISE&&PRISE.rend())},
  piste(it){return it&&it.name?{id:it.id||it.uri||it.name,nom:it.name,art:(it.artists||it.show&&[it.show]||[]).map(a=>a.name).join(', '),art1:it.artists&&it.artists[0]?it.artists[0].name:'',
    img:((it.album&&it.album.images)||it.images||[]).map(i=>i.url)[0]||'',duree:it.duration_ms||0}:null},
  async morceau(){const r=await this.api('GET','/me/player/currently-playing');if(!r)return null;if(r.status===204){this.m=null;this.etat='rien';return null}
    if(r.status!==200)return null;const j=await r.json().catch(()=>null),p=this.piste(j&&j.item);if(p){p.pos=j.progress_ms||0;p.joue=!!j.is_playing}this.m=p;return p},
  async file(){const r=await this.api('GET','/me/player/queue');if(!r||r.status!==200)return[];const j=await r.json().catch(()=>null);return(j&&j.queue||[]).map(x=>this.piste(x)).filter(Boolean)},
  texte(){if(!this.on)return this.etat==='refus'?'La connexion à Spotify a été refusée ou annulée.':this.etat==='perdu'?'La connexion à Spotify a expiré : reconnecte-toi.':'Spotify n’est pas connecté.';
    return{aucun:'Spotify est connecté, mais son application n’est ouverte nulle part. Ouvre Spotify sur cet ordinateur ou sur ton téléphone et lance ta playlist.',rien:'Spotify est connecté, mais rien ne joue. Lance ta playlist dans Spotify.',
      premium:'Spotify demande un compte Premium pour être piloté par le jeu.',reseau:'Spotify ne répond pas : vérifie la connexion internet.',trop:'Spotify demande de ralentir : patiente quelques secondes.'}[this.etat]
      ||'Spotify est connecté'+(this.m?' : '+this.m.nom+' · '+this.m.art:'.')},
  deco(){this.tok=null;LS.removeItem('st_tok');this.etat='';this.m=null}};
/* un jeu qui prend la musique prévient le juke-box de la tablette (lib/prise.js) */
if(!window.MAISON){const s=document.createElement('script');s.src=new URL('prise.js',document.currentScript.src).href;document.head.append(s)}
/* retour de la page statues/ après l'accord */
const q=new URLSearchParams(location.search);if(q.get('spotify')){SPOT.etat=q.get('spotify')==='ok'?'ok':'refus';q.delete('spotify');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:''))}
})();
