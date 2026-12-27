"""Dernière étape des images : pieces.js (cachettes et échelles de lumière de chaque pièce) et une petite vue éclairée de chaque pièce pour les téléphones.
   python finition.py dossier_des_rendus ../img"""
import sys,json,os,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
D,S=sys.argv[1:3];o={}
for p in('salon','biblio','chambre','cave'):
    f=f'{D}/{p}_web.json'
    if not os.path.exists(f):continue
    o[p]=json.load(open(f))
    import melange
    t=melange.ton(melange.melange(D,p,dict(lune=2.2,feu=1.3,g0=.5,g1=.5,g2=.5))*1.5);im=Image.fromarray((t*255).astype('u1'));W,H=im.size
    if W/H>1.9:im=im.crop((int(W*.13),0,int(W*.87),H))
    im.resize((420,round(420*im.height/im.width)),Image.LANCZOS).save(f'{S}/{p}-mini.webp',quality=78,method=6)
open(S+'/pieces.js','w').write('/* Les pièces du manoir : cachettes (rectangle r et point d\'entrée p, en parts de l\'image) et échelles des lumières. Écrit par outils/finition.py */\nwindow.FANTOME_GEO='+json.dumps(o,separators=(',',':'),ensure_ascii=False)+';\n')
print({k:[x['k'] for x in v['o']] for k,v in o.items()})
