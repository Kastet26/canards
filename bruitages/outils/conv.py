"""Convertit les rendus d'un film en images du jeu. python conv.py dossier_des_rendus clé [../img]
   Écrit img/<clé>/fond.webp, un .webp par calque et calques.js (rectangles et repères lus par film.js)."""
import sys,os,json
from PIL import Image
src,cle=sys.argv[1],sys.argv[2];dst=os.path.join(sys.argv[3] if len(sys.argv)>3 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img'),cle);os.makedirs(dst,exist_ok=True)
J=json.load(open(os.path.join(src,'calques.json')))
Image.open(os.path.join(src,'fond.png')).convert('RGB').save(os.path.join(dst,'fond.webp'),quality=88,method=6)
for n,(x,y,l,h) in J['calques'].items():
    im=Image.open(os.path.join(src,n+'.png')).convert('RGBA')
    if im.size!=(l,h):im=im.resize((l,h),Image.LANCZOS)
    im.save(os.path.join(dst,n+'.webp'),quality=90,alpha_quality=100,method=6)
open(os.path.join(dst,'calques.js'),'w').write('/* écrit par outils/conv.py : rectangles [x, y, largeur, hauteur] des calques et repères, en pixels du décor (1920 × 1080) */\n(window.CALQUES=window.CALQUES||{}).'+cle+'='+json.dumps(J,separators=(',',':'))+';\n')
print(cle,len(J['calques']),'calques',sum(os.path.getsize(os.path.join(dst,f)) for f in os.listdir(dst))//1024,'Ko')
