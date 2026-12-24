"""Les icônes de l'application, à partir d'un rendu de verre : python3 icones.py <dossier des rendus> [clé]
   icones/bar-192.png et bar-512.png (le verre de près), bar-masque-512.png (le verre dans la zone sûre, pour les icônes découpées d'Android)."""
import sys,os
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));src=sys.argv[1].rstrip('/')+'/';k=sys.argv[2] if len(sys.argv)>2 else 'sunrise'
im=Image.open(src+k+'.png').convert('RGB');w=im.width;os.makedirs(ICI+'/../icones',exist_ok=True)
pres=im.crop((int(w*.14),int(w*.04),int(w*.86),int(w*.76)))   # le verre de près, un peu de son ombre
for n in (192,512):pres.resize((n,n),Image.LANCZOS).save(ICI+'/../icones/bar-%d.png'%n)
im.crop((int(w*.03),0,int(w*.97),int(w*.94))).resize((512,512),Image.LANCZOS).save(ICI+'/../icones/bar-masque-512.png')
print('icônes faites avec',k)
