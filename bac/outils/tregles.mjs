/* Vérifie les règles : node tregles.mjs */
import fs from 'fs';import vm from 'vm';import path from 'path';import {fileURLToPath} from 'url';
const d=path.dirname(fileURLToPath(import.meta.url))+'/../',{B,C}=vm.runInNewContext(['regles.js','dico.js','categories.js'].map(f=>fs.readFileSync(d+f,'utf8')).join('\n')+';({B:BAC,C:CATS})');
let rate=0,n=0;const v=(a,b,q)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){rate++;console.log('RATÉ',q,':',JSON.stringify(a),'au lieu de',JSON.stringify(b))}};
const cat=x=>C.classique.find(c=>c.n===x),e=(t,l,x)=>B.juge(t,l,cat(x)||{n:x}).etat;
for(const[t,l,x,a]of[['Le Havre','L','Ville','ok'],['Le Havre','H','Ville','ok'],['Havre','H','Ville','ok'],['Le chat','L','Animal','lettre'],['un éléphant','E','Animal','ok'],['Elephan','E','Animal','ok'],['Écureuils','E','Animal','ok'],
  ["l'ours",'O','Animal','ok'],['Œuf','O','Plat ou dessert','ok'],['Léa','L','Prénom','ok'],['Jean-Pierre','J','Prénom','ok'],['Zblurg','Z','Animal','vote'],['chien','D','Animal','lettre'],['','D','Animal','vide'],['  ','D','Animal','vide'],['Les Simpson','L','Film ou série','vote'],
  ['Les Simpson','S','Film ou série','vote'],['De Gaulle','D','Célébrité','vote'],["Côte d’Ivoire",'C','Pays ou région','ok'],['etats unis','E','Pays ou région','ok'],['Lyon','L','Ville','ok'],['saint etienne','S','Ville','ok'],['La','L','Verbe d’action','vote'],['!!!','A','Animal','vide']])v(e(t,l,x),a,t+' en '+l+' ('+x+')');
const P=(L,n,f)=>B.points(L,n,f).map(x=>x.pts);
v(P([{k:'chat',bon:1},{k:'chat',bon:1},{k:'chien',bon:1}],3),[5,5,10],'doublon');v(P([{k:'chat',bon:1},{k:'',bon:0},{k:'',bon:0}],3),[15,0,0],'seul');v(P([{k:'chat',bon:1},{k:'',bon:0}],2),[10,0],'seul à deux');v(P([{k:'a',bon:1,coeurs:2},{k:'b',bon:1}],4,2),[30,20],'cœur et double');
v([B.refuse(1,1),B.refuse(1,2),B.refuse(2,2),B.refuse(2,4),B.refuse(3,4),B.refuse(0,0)],[true,false,true,false,true,false],'majorité');
for(const l of B.LETTRES)console.log(l,C.classique.filter(c=>c.d&&B.combien(c.d,l)>=4).length,'catégories jouables',C.classique.filter(c=>c.d&&B.combien(c.d,l)<4).map(c=>c.n).join(', '));
console.log(n-rate+' / '+n);process.exit(rate?1:0);
