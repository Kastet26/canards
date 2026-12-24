/* Le mur de photos : l'album. Les photos sont rangées dans ce navigateur (IndexedDB), jamais sur Internet : elles restent là si la page se ferme,
   si l'appareil s'éteint ou si la soirée dure trois jours. Un nouvel album n'efface pas l'ancien ; seul « Supprimer » le fait.
   Deux rangements : « fiches » (qui, quand, la légende, une petite image pour le mur) et « images » (la photo entière). */
const ALBUM=(()=>{
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
let db=null,E={courant:'',albums:[],retirees:{}};const F=new Map();
try{E={...E,...JSON.parse(ls('ph_etat')||'{}')}}catch(e){}
const garde=()=>ls('ph_etat',JSON.stringify(E)),req=r=>new Promise((ok,non)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>non(r.error)}),
  fini=t=>new Promise((ok,non)=>{t.oncomplete=()=>ok();t.onerror=t.onabort=()=>non(t.error)});
const nomDuJour=()=>'Soirée du '+new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
function cree(al,nom){al=al||'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);if(!E.albums.some(a=>a.al===al))E.albums.push({al,nom:nom||nomDuJour(),t:Date.now()});E.courant=al;garde();return al}
async function ouvre(){if(!db){const r=indexedDB.open('geogame-photos',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('fiches',{keyPath:'id'}).createIndex('al','al');d.createObjectStore('images')};db=await req(r);db.onversionchange=()=>db.close()}
  if(!E.albums.some(a=>a.al===E.courant))cree();return charge()}
async function charge(){for(const f of F.values())if(f.url)URL.revokeObjectURL(f.url);F.clear();const L=await req(db.transaction('fiches').objectStore('fiches').index('al').getAll(E.courant));
  for(const f of L.sort((a,b)=>a.t-b.t)){f.url=f.mini?URL.createObjectURL(f.mini):'';F.set(f.id,f)}return[...F.values()]}
/* le navigateur garde mieux ce qu'on lui demande de garder */
const tiens=()=>{try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}};
async function ajoute(f,image,mini){if(F.has(f.id)||retiree(f.id))return null;const fiche={...f,al:E.courant,mini,co:f.co||[]},t=db.transaction(['fiches','images'],'readwrite');t.objectStore('fiches').put(fiche);t.objectStore('images').put(image,f.id);await fini(t);
  fiche.url=URL.createObjectURL(mini);F.set(f.id,fiche);tiens();return fiche}
const sansUrl=f=>{const o={...f};delete o.url;return o};
async function modifie(f){await fini((t=>{t.objectStore('fiches').put(sansUrl(f));return t})(db.transaction('fiches','readwrite')))}
const image=id=>req(db.transaction('images').objectStore('images').get(id));
const retiree=id=>(E.retirees[E.courant]||[]).includes(id);
async function retire(id){const R=E.retirees[E.courant]||(E.retirees[E.courant]=[]);if(!R.includes(id)){R.push(id);if(R.length>600)R.shift();garde()}const f=F.get(id);if(f&&f.url)URL.revokeObjectURL(f.url);F.delete(id);
  const t=db.transaction(['fiches','images'],'readwrite');t.objectStore('fiches').delete(id);t.objectStore('images').delete(id);await fini(t)}
async function efface(al){const ids=await req(db.transaction('fiches').objectStore('fiches').index('al').getAllKeys(al)),t=db.transaction(['fiches','images'],'readwrite');for(const id of ids){t.objectStore('fiches').delete(id);t.objectStore('images').delete(id)}await fini(t);
  E.albums=E.albums.filter(a=>a.al!==al);delete E.retirees[al];garde();if(al===E.courant){cree();await charge()}}
const compte=al=>req(db.transaction('fiches').objectStore('fiches').index('al').count(al));
async function passe(al,nom){if(al===E.courant){const a=E.albums.find(a=>a.al===al);if(a&&nom&&a.nom!==nom){a.nom=nom;garde()}return false}cree(al,nom);await charge();return true}

/* ---------- l'album en un seul fichier .zip (les photos sont déjà compressées : on les range telles quelles) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c}return t})();
const crc=o=>{let c=-1;for(let i=0;i<o.length;i++)c=CRC[(c^o[i])&255]^(c>>>8);return(c^-1)>>>0};
const propre=s=>String(s||'').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();
async function zip(al,surAvance){const L=(await req(db.transaction('fiches').objectStore('fiches').index('al').getAll(al))).sort((a,b)=>a.t-b.t),a=E.albums.find(a=>a.al===al),dossier=propre('Mur de photos - '+(a?a.nom:'album')),enc=new TextEncoder(),parts=[],centre=[];let pos=0,n=0;
  const tete=(sig,nom,c,taille,d,plus)=>{const b=new DataView(new ArrayBuffer(plus?46:30));let p=0;const u16=v=>{b.setUint16(p,v,true);p+=2},u32=v=>{b.setUint32(p,v,true);p+=4};
    const dt=new Date(d),heure=dt.getHours()<<11|dt.getMinutes()<<5|dt.getSeconds()>>1,jour=(dt.getFullYear()-1980)<<9|(dt.getMonth()+1)<<5|dt.getDate();
    u32(sig);if(plus)u16(20);u16(20);u16(0x800);u16(0);u16(heure);u16(jour);u32(c);u32(taille);u32(taille);u16(nom.length);u16(0);if(plus){u16(0);u16(0);u16(0);u32(0);u32(plus.pos)}return new Uint8Array(b.buffer)};
  for(const f of L){const im=await image(f.id);if(!im)continue;const o=new Uint8Array(await im.arrayBuffer()),c=crc(o);n++;
    const nom=enc.encode(dossier+'/'+String(n).padStart(3,'0')+' '+propre(f.n||'Invité')+(f.leg?' - '+propre(f.leg).slice(0,60):'')+'.jpg'),h=tete(0x04034b50,nom,c,o.length,f.t);
    parts.push(h,nom,o);centre.push(tete(0x02014b50,nom,c,o.length,f.t,{pos}),nom);pos+=h.length+nom.length+o.length;if(surAvance)surAvance(n/L.length)}
  const tc=centre.reduce((s,x)=>s+x.length,0),fin=new DataView(new ArrayBuffer(22));fin.setUint32(0,0x06054b50,true);fin.setUint16(8,n,true);fin.setUint16(10,n,true);fin.setUint32(12,tc,true);fin.setUint32(16,pos,true);
  return{blob:new Blob([...parts,...centre,fin.buffer],{type:'application/zip'}),/* sans accent : certains appareils refusent un nom de fichier accentué et l'appellent « download » */
    nom:dossier.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ._-]/g,'').trim()+'.zip',n}}
return{ouvre,charge,ajoute,modifie,image,retire,retiree,efface,compte,passe,zip,nouveau:async nom=>{cree('',nom);return charge()},F,get courant(){return E.courant},get nom(){return(E.albums.find(a=>a.al===E.courant)||{}).nom||''},
  renomme(nom){const a=E.albums.find(a=>a.al===E.courant);if(a&&nom){a.nom=nom;garde()}},get albums(){return E.albums},get retirees(){return E.retirees[E.courant]||[]},
  retireAussi(ids){const R=E.retirees[E.courant]||(E.retirees[E.courant]=[]);let neuf=[];for(const id of ids)if(!R.includes(id)){R.push(id);neuf.push(id)}if(neuf.length)garde();return neuf}}})();
