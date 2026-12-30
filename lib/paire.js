/* Relier deux images projetées sans rien demander : le téléphone de l'hôte ouvre la télécommande de la hotte (hotte/m.html) et celle de la table (nappe/m.html), dans l'ordre qu'il veut.
   Chacune note ici l'adresse de son écran ; dès que les deux sont connues, le téléphone donne à la table l'adresse de la hotte. Les deux pages se parlent ensuite sans lui (hotte/pont.js, nappe/visite.js).
   PAIRE.note('hotte',code,clé) puis PAIRE.lis('table') → {c,k} ou null. */
'use strict';
const PAIRE=(()=>{const n=q=>'pont_'+q,bon=v=>v&&/^[A-Z]{4}$/.test(v.c||'')&&/^[A-Z]{10}$/.test(v.k||'');
return{note(q,c,k){try{localStorage.setItem(n(q),JSON.stringify({c,k,t:Date.now()}))}catch(e){}},lis(q){try{const v=JSON.parse(localStorage.getItem(n(q)));return bon(v)?v:null}catch(e){return null}},bon}})();
