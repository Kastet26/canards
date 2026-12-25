"""Passe les rendus de machine.py au format du jeu.  python3 conv.py /chemin/rendus
Écrit ../img/fond.webp, ../img/pads.webp (les douze pads allumés, rangés en deux lignes de six), ../img/papier.webp
et ../img/reperes.js (où tombe chaque élément dans l'image, pour ecran.js)."""
import sys,os,json
from PIL import Image
src=sys.argv[1];ici=os.path.dirname(os.path.abspath(__file__));img=os.path.join(ici,'..','img');os.makedirs(img,exist_ok=True)
R=json.load(open(os.path.join(src,'reperes.json')))
Image.open(os.path.join(src,'fond.png')).convert('RGB').save(os.path.join(img,'fond.webp'),quality=88,method=6)
Image.open(os.path.join(src,'papier.png')).convert('RGB').save(os.path.join(img,'papier.webp'),quality=88,method=6)
l,h=R['zones'][0][2],R['zones'][0][3];A=Image.new('RGB',(l*6,h*2))
for i in range(12):
    p=Image.open(os.path.join(src,'pad-%d.png'%i)).convert('RGB');assert p.size==(l,h),p.size;A.paste(p,((i%6)*l,(i//6)*h))
A.save(os.path.join(img,'pads.webp'),quality=86,method=6)
arr=lambda v:[round(x,1) if isinstance(x,float) else x for x in v]
for k in('pads','scotch','pas','led','hp','vu','zones'):R[k]=[arr(v) for v in R[k]]
open(os.path.join(img,'reperes.js'),'w').write('/* Fabriqué par outils/conv.py : où tombe chaque élément de la machine dans img/fond.webp (pixels, y vers le bas). */\nconst REPERES='+json.dumps(R,separators=(',',':'))+';\n')
print({f:os.path.getsize(os.path.join(img,f)) for f in os.listdir(img)})
