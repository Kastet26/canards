"""Des rendus (PNG) aux images du site : img/<clé>.webp (720), img/p/<clé>.webp (300, pour les listes) et teintes.js (la couleur exacte du papier).
   python images.py <dossier des rendus> [dossier de secours]"""
import sys,os,json
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));SRC=[a.rstrip('/')+'/' for a in sys.argv[1:]];exec(open(ICI+'/cocktails.py',encoding='utf8').read())
os.makedirs(ICI+'/../img/p',exist_ok=True);T={}
for k in COCKTAILS:
    f=next((s+k+'.png' for s in SRC if os.path.exists(s+k+'.png')),None)
    if not f:print('manque',k);continue
    im=Image.open(f).convert('RGB');w=im.width;c=im.crop((0,0,w//12,w//12)).resize((1,1),Image.BOX).getpixel((0,0));T[k]='#%02x%02x%02x'%c
    im.resize((720,720),Image.LANCZOS).save(ICI+'/../img/'+k+'.webp',quality=84,method=6);im.resize((300,300),Image.LANCZOS).save(ICI+'/../img/p/'+k+'.webp',quality=80,method=6)
open(ICI+'/../teintes.js','w',encoding='utf8').write('/* La couleur du papier sous chaque verre, relevée sur la photo (outils/images.py) : la page la reprend, et la photo se fond dedans. */\nconst TEINTES='+json.dumps(T,indent=0).replace('\n','')+';\n')
print(len(T),'images')
