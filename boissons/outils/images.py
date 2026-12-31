"""Des rendus (PNG) aux images de la page : ../img/<clé>.webp (720) et ../img/p/<clé>.webp (300), puis TEINTES dans lib/cocktails.js : la couleur du papier sous
   chaque verre, relevée sur la photo, pour que la photo se fonde dans sa carte (celles du bar viennent de bar/teintes.js).   python images.py <dossier des rendus>"""
import sys,os,re,json
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__));SRC=sys.argv[1].rstrip('/')+'/';SITE=os.path.join(ICI,'../../')
exec(open(ICI+'/cocktails.py',encoding='utf8').read());os.makedirs(ICI+'/../img/p',exist_ok=True)
T=json.loads(re.search(r'const TEINTES=(\{.*?\});',open(SITE+'bar/teintes.js',encoding='utf8').read(),re.S).group(1))
for k in COCKTAILS:
    f=SRC+k+'.png'
    if not os.path.exists(f):print('manque',k);continue
    im=Image.open(f).convert('RGB');w=im.width;c=im.crop((0,0,w//12,w//12)).resize((1,1),Image.BOX).getpixel((0,0));T[k]='#%02x%02x%02x'%c
    im.resize((720,720),Image.LANCZOS).save(ICI+'/../img/'+k+'.webp',quality=84,method=6);im.resize((300,300),Image.LANCZOS).save(ICI+'/../img/p/'+k+'.webp',quality=80,method=6)
L=SITE+'lib/cocktails.js';s=open(L,encoding='utf8').read();s=re.sub(r'const TEINTES=\{.*?\};',lambda m:'const TEINTES='+json.dumps(T,separators=(',',':'))+';',s,count=1,flags=re.S);open(L,'w',encoding='utf8').write(s);print(len(T),'teintes')
