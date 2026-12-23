"""Dernière étape des images : scene.js (géométrie des trois plans), masque des cuves, logo resserré.
   python finition.py dossier_des_rendus ../img [dossier de secours pour les plans pas encore calculés]"""
import sys,json,os
from PIL import Image
D,S=sys.argv[1:3];R=[D]+sys.argv[3:]
o={}
for p in('face','large','finale'):
    for d in R:
        if os.path.exists(f'{d}/{p}_web.json'):o[p]=json.load(open(f'{d}/{p}_web.json'));break
open(S+'/scene.js','w').write('/* Géométrie des trois plans du studio, écrite par outils/finition.py */\nwindow.SCENE='+json.dumps(o,separators=(',',':'))+';\n')
Image.open(D+'/masque.png').convert('L').save(S+'/finale-masque.webp',quality=80,method=6)
# les deux lignes du logo sont rapprochées, puis l'image est coupée au ras du dessin
im=Image.open(D+'/logo.png').convert('RGBA');a=im.getchannel('A').point(lambda v:255 if v>8 else 0);W,H=im.size
r=[a.crop((0,y,W,y+1)).getbbox() is not None for y in range(H)];y0=r.index(True);y1=y0+r[y0:].index(False);y2=y1+r[y1:].index(True);y3=H-r[::-1].index(True)
haut,bas=im.crop((0,y0,W,y1)),im.crop((0,y2,W,y3));k=int((y2-y1)*.26);n=Image.new('RGBA',(W,haut.height+k+bas.height));n.alpha_composite(bas,(0,haut.height+k));n.alpha_composite(haut,(0,0));n=n.crop(n.getbbox());n=n.resize((1400,round(1400*n.height/n.width)),Image.LANCZOS);n.save(S+'/logo.webp',quality=88,method=6);print({k:list(v) for k,v in o.items()},n.size)
