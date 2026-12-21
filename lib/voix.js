/* Voix des jeux : la plus naturelle des voix françaises du navigateur, à vitesse normale.
   Edge propose des voix « Natural » très humaines, Chrome une voix Google correcte, Windows seul des voix robot. */
(function(){
const syn=window.speechSynthesis;try{syn&&syn.getVoices()}catch(e){}
const VOIX=window.VOIX={
  note(x){const n=x.name;let q=/^fr[-_]fr/i.test(x.lang)?20:0;
    if(/natural|neural/i.test(n))q+=100;else if(/premium|enhanced|améliorée|siri/i.test(n))q+=80;else if(/google/i.test(n))q+=60;
    else if(/desktop|hortense|julie|\bpaul\b|caroline|claude|espeak|festival|pico/i.test(n))q-=40;else q+=40;
    if(/vivienne|denise/i.test(n))q+=6;if(/eloise|éloïse/i.test(n))q-=10;return q},
  liste(){let v=[];try{v=syn?syn.getVoices():[]}catch(e){}return v.filter(x=>/^fr/i.test(x.lang)).map(x=>({v:x,q:this.note(x)})).sort((a,b)=>b.q-a.q)},
  choix(){return this.liste()[0]||null},
  naturelle(){const e=this.choix();return !!e&&e.q>=40},
  /* robot=true : parler même si le navigateur n'a qu'une voix robot */
  dit(s,robot){if(!syn)return;try{const tous=syn.getVoices(),e=this.choix();if(tous.length&&!e)return;if(e&&e.q<40&&!robot)return;
      const u=new SpeechSynthesisUtterance(s);u.lang='fr-FR';if(e){u.voice=e.v;u.lang=e.v.lang}u.rate=e&&e.q<40?1:1.04;u.pitch=1;if(syn.speaking||syn.pending)syn.cancel();syn.speak(u)}catch(e){}},
  tais(){try{syn&&syn.cancel()}catch(e){}}};
})();
