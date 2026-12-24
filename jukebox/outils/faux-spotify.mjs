/* Un faux Spotify pour les essais : recherche, playlists et lecteur, avec le temps qui passe. FIGE=1 : le lecteur garde l'ordre de la playlist tel
   qu'il était au lancement (le pire cas), sinon il suit les changements. */
const N=[['Dancing Queen','ABBA','#2a6ad8','#f4c542'],['Billie Jean','Michael Jackson','#c8b48a','#3a2a1c'],['Alexandrie Alexandra','Claude François','#e0407a','#ffd0a0'],['Voyage voyage','Desireless','#1fa7a0','#f0e6d0'],['One More Time','Daft Punk','#1b1b3a','#e8a020'],['Alors on danse','Stromae','#e84a2a','#fff0c0'],['September','Earth, Wind & Fire','#d89a1a','#5a1a6a'],['Les démons de minuit','Images','#5a2aa8','#ff6ad0'],['Freed from Desire','Gala','#d83030','#30a0e0'],['Magic in the Air (feat. Chawki)','Magic System, Chawki','#20a050','#ffe040'],['Pour que tu m’aimes encore','Céline Dion','#8a9ab8','#f8f0f0'],['Je danse le Mia','IAM','#c87030','#204060'],['Bohemian Rhapsody - Remastered 2011','Queen','#101010','#c02030'],['La grenade','Clara Luciani','#c02060','#ffb0c0'],['Djadja','Aya Nakamura','#f0a0c0','#6030a0']];
const ident=i=>('T'+String(i).padStart(3,'0')+'abcdefghijklmnopqrstuv').slice(0,22),hach=(i,t)=>({64:'ab67616d00004851',300:'ab67616d00001e02',640:'ab67616d0000b273'})[t]+String(i).padStart(3,'0');
export function fauxSpotify({fige=false,duree=36,auto=true}={}){
  const CAT=N.map(([name,ar,a,b],i)=>({type:'track',id:ident(i),uri:'spotify:track:'+ident(i),name,artists:ar.split(', ').map(n=>({name:n})),explicit:i===14,is_playable:true,duration_ms:duree*1000,album:{name:'Album '+i,images:[640,300,64].map(t=>({url:'https://i.scdn.co/image/'+hach(i,t),width:t,height:t}))},coul:[a,b]}));
  const F={CAT,PL:new Map(),J:[],nPl:0,refusPl:false,sansAppareil:false,lim:0,
    /* lecteur : liste (uris), rang, départ, pause */
    P:null,T:()=>Date.now()/1000};
  const parUri=u=>CAT.find(t=>t.uri===u),ordre=()=>F.P.ctx&&!fige&&F.PL.get(F.P.ctx)?F.PL.get(F.P.ctx).L:F.P.L;
  F.avance=()=>{const p=F.P;if(!p||!p.joue)return;while(p&&p.joue&&F.T()-p.t0>=duree){const L=ordre(),i=L.indexOf(p.u);if(p.q.length){p.u=p.q.shift();p.t0+=duree}else if(i>=0&&i<L.length-1){p.u=L[i+1];p.t0+=duree}else if(auto){p.ctx=null;p.L=[CAT[4].uri,CAT[1].uri,CAT[4].uri];p.u=p.L[0];p.t0+=duree;p.radio=true}else{p.joue=false;p.pos=0;p.u=L[0]}F.J.push('joue '+parUri(p.u).name)}};
  F.suivant=()=>{F.avance();const L=ordre(),i=L.indexOf(F.P.u);return[...F.P.q,...L.slice(i+1)]};
  F.vers=async r=>{const q=r.request(),u=new URL(q.url()),m=q.method(),c=u.pathname.replace('/v1',''),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},rep=(s,j)=>r.fulfill({status:s,headers:{...H,'content-type':'application/json'},body:j===undefined?'':JSON.stringify(j)});
    if(u.hostname==='i.scdn.co'){const k=+u.pathname.slice(-3),t=CAT[k];if(!t)return r.fulfill({status:404,headers:H});const[a,b]=t.coul,f=k%4,d=['<circle cx="320" cy="320" r="190" fill="'+b+'"/><circle cx="320" cy="320" r="90" fill="'+a+'"/>','<path d="M0 640L640 0V640Z" fill="'+b+'"/><circle cx="200" cy="210" r="110" fill="'+b+'"/>',[0,1,2,3,4].map(i=>'<rect x="'+(60+i*110)+'" y="'+(120+i*50)+'" width="70" height="'+(420-i*60)+'" fill="'+b+'"/>').join(''),'<path d="M320 90L540 520H100Z" fill="'+b+'"/><rect y="560" width="640" height="26" fill="'+b+'"/>'][f];return r.fulfill({headers:{...H,'content-type':'image/svg+xml'},body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="'+a+'"/>'+d+'</svg>'})}
    if(m==='OPTIONS')return rep(200);if(u.hostname==='accounts.spotify.com')return rep(200,{access_token:'A2',refresh_token:'R2',expires_in:3600,scope:'user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-modify-private playlist-modify-public'});
    F.J.push(m+' '+c+(u.search?u.search.slice(0,60):''));if(F.lim>0){F.lim--;return r.fulfill({status:429,headers:{...H,'retry-after':'2','access-control-expose-headers':'retry-after'},body:'{"error":{"status":429,"reason":"QUOTA_EXCEEDED"}}'})}
    const B=q.postData()?JSON.parse(q.postData()):{};let x;
    if(c==='/search'){const s=n=>n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),w=s(u.searchParams.get('q')).split(' ');return rep(200,{tracks:{items:CAT.filter(t=>w.some(k=>k.length>1&&s(t.name+' '+t.artists.map(a=>a.name).join(' ')).includes(k))).slice(0,+u.searchParams.get('limit')||5)}})}
    if(x=/^\/tracks\/(\w+)$/.exec(c)){const t=CAT.find(t=>t.id===x[1]);return t?rep(200,t):rep(404,{error:{status:404}})}
    if(c==='/me/playlists'&&m==='POST'){if(F.refusPl)return rep(403,{error:{status:403,message:'Forbidden'}});const id='PL'+(++F.nPl);F.PL.set(id,{id,name:B.name,public:B.public,L:[],v:1});return rep(201,{id,name:B.name,uri:'spotify:playlist:'+id,external_urls:{spotify:'https://open.spotify.com/playlist/'+id},snapshot_id:'s1'})}
    if(x=/^\/playlists\/(\w+)(\/items)?$/.exec(c)){const p=F.PL.get(x[1]);if(!p)return rep(404,{error:{status:404,message:'Not found'}});const v=()=>rep(200,{snapshot_id:'s'+(++p.v)});
      if(!x[2]){if(m==='PUT'){Object.assign(p,B);return rep(200)}return rep(200,{id:p.id,name:p.name,snapshot_id:'s'+p.v})}
      if(m==='GET'){const o=+u.searchParams.get('offset')||0;return rep(200,{items:p.L.slice(o,o+50).map(k=>({item:parUri(k)})),next:p.L.length>o+50?'x':null})}
      if(m==='POST'){if(!B.uris.every(parUri))return rep(400,{});p.L.splice(B.position??p.L.length,0,...B.uris);return v()}
      if(m==='DELETE'){const D=B.items.map(i=>i.uri);p.L=p.L.filter(k=>!D.includes(k));return v()}
      if(m==='PUT'){const{range_start:s,insert_before:i}=B,[k]=p.L.splice(s,1);p.L.splice(i>s?i-1:i,0,k);return v()}}
    F.avance();
    if(c==='/me/player'&&m==='GET'){if(!F.P||F.sansAppareil)return rep(204);const p=F.P;return rep(200,{device:{name:F.dev==='SDK'?F.sdk:'PC',id:F.dev||'D1',volume_percent:F.vol??60,supports_volume:true},is_playing:p.joue,progress_ms:Math.round((p.joue?F.T()-p.t0:p.pos)*1000),context:p.ctx?{uri:'spotify:playlist:'+p.ctx}:null,item:parUri(p.u)})}
    if(c==='/me/player/devices')return rep(200,{devices:F.sansAppareil?[]:[{id:'D1',name:'PC',type:'Computer',is_active:!!F.P&&F.dev!=='SDK',is_restricted:false},...(F.sdk?[{id:'SDK',name:F.sdk,type:'Computer',is_active:F.dev==='SDK',is_restricted:false}]:[])]});
    if(c==='/me/player'&&m==='PUT'){F.dev=B.device_ids[0];return rep(204)}
    if(c==='/me/player/volume'){F.vol=+u.searchParams.get('volume_percent');return rep(204)}
    if(c==='/me/player/queue'&&m==='GET')return rep(200,{queue:F.P?F.suivant().slice(0,20).map(parUri):[]});
    if(c==='/me/player/play'){if(F.sansAppareil||(!F.P&&!u.searchParams.get('device_id')))return rep(404,{error:{status:404,reason:'NO_ACTIVE_DEVICE'}});
      if(B.context_uri){const id=B.context_uri.split(':').pop(),p=F.PL.get(id);if(!p||!p.L.includes(B.offset.uri))return rep(404,{error:{status:404,message:'offset'}});F.P={ctx:id,L:p.L.slice(),u:B.offset.uri,t0:F.T()-(B.position_ms||0)/1000,joue:true,q:[]}}
      else if(B.uris)F.P={ctx:null,L:B.uris,u:B.uris[0],t0:F.T()-(B.position_ms||0)/1000,joue:true,q:[]};else if(F.P&&!F.P.joue){F.P.joue=true;F.P.t0=F.T()-F.P.pos}F.J.push('joue '+parUri(F.P.u).name);return rep(204)}
    if(c==='/me/player/pause'){if(F.P&&F.P.joue){F.P.pos=F.T()-F.P.t0;F.P.joue=false}return rep(204)}
    if(c==='/me/player/next'){if(F.P){const s=F.suivant()[0];if(s){F.P.u=s;F.P.t0=F.T()}}return rep(204)}
    if(/shuffle|repeat/.test(c))return rep(204);return rep(404,{error:{status:404}})};
  return F}
