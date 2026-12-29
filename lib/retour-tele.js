/* Le téléphone est venu ici depuis la télécommande de la soirée (?retour=<code>) : le bouton #retour l'y ramène. */
(()=>{const P=new URLSearchParams(location.search),c=P.get('retour'),b=document.getElementById('retour'),r=P.get('relais');if(!b||!/^[A-Z]{4}$/.test(c||''))return;
b.hidden=false;b.onclick=()=>location.replace('../ensemble/m.html?p='+c+(r?'&relais='+encodeURIComponent(r):''))})();
