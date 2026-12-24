/* Le mur de photos : réduire une photo avant de l'envoyer ou de l'afficher. Le navigateur la redessine à la bonne taille et dans le bon sens :
   au passage, la position GPS et les autres renseignements cachés dans le fichier d'origine disparaissent. */
const IMAGE={
  /* des idées de photos : sur les places vides du mur, et sur le téléphone */
  IDEES:[['😜','Ta plus belle grimace'],['🥂','On trinque !'],['👨‍👩‍👧‍👦','Toute la famille'],['🕺','Le roi de la piste'],['🎄','Devant le sapin'],['😂','Le fou rire'],['🤳','Selfie à plusieurs'],['🍰','Le dessert, vite !'],['👟','Tes chaussures de fête'],['🤗','Le plus gros câlin'],['🎁','Le plus beau cadeau'],['👵','Trois générations'],['🧑‍🍳','Ceux qui cuisinent'],['🤪','Imite ton voisin'],['💃','Tous sur la piste'],['🐶','L’invité à quatre pattes']],
  async reduit(fichier,max=1600,q=.84){const url=URL.createObjectURL(fichier);try{const im=new Image();im.decoding='async';im.src=url;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;if(!W||!H)return null;
      const k=Math.min(1,max/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);
      const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));cv.width=cv.height=1;return blob?{blob,w,h}:null}catch(e){return null}finally{URL.revokeObjectURL(url)}},
  estJpeg:o=>o&&o.length>200&&o[0]===0xff&&o[1]===0xd8&&o[2]===0xff,
  propre:(t,l)=>String(t||'').replace(/[\u0000-\u001f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,l)};
