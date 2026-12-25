/* La boîte à rythmes : copie de ../bruitages/capte.js (la prise de son dans le fil audio du téléphone). */
/* Le karaoké des bruitages : la prise de son, dans le fil audio du téléphone. Elle regroupe les échantillons du micro par blocs
   d'environ 40 ms et les passe à la page, avec le numéro du premier échantillon (pour savoir à quel instant il a été capté). */
class Capte extends AudioWorkletProcessor{
  constructor(){super();this.t=new Float32Array(2048);this.n=0;this.f=0}
  process(entrees){const c=entrees[0]&&entrees[0][0];if(!c)return true;
    if(!this.n)this.f=currentFrame;
    this.t.set(c,this.n);this.n+=c.length;
    if(this.n+c.length>this.t.length){const s=this.t.slice(0,this.n);this.port.postMessage({f:this.f,s},[s.buffer]);this.n=0}
    return true}
}
registerProcessor('capte',Capte);
