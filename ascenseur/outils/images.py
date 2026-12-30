"""Range les calculs de Blender dans img/ : python images.py <sortie de cabine.py>     écrit aussi places.js, les icônes et le manifeste
   Ordre complet : cabine.py <sortie> L puis P (fond allume lueur rouge) → images.py ; photos.py pour les étages ; sons.py pour les bruits."""
import sys,os,json
import numpy as np
from PIL import Image,ImageEnhance
C=sys.argv[1];ICI=os.path.dirname(os.path.abspath(__file__));IMG=os.path.join(ICI,'../img');os.makedirs(IMG,exist_ok=True);P={}
def sauve(i,nom,q,**k):i.save(f'{IMG}/{nom}.webp',quality=q,method=6,**k);print(nom,i.size,os.path.getsize(f'{IMG}/{nom}.webp')//1024,'Ko')
for f in 'LP':
    J=json.load(open(f'{C}/places_{f}.json'));sauve(Image.open(f'{C}/fond_{f}.png').convert('RGB'),f'fond_{f}',87);sauve(ImageEnhance.Brightness(Image.open(f'{C}/rouge_{f}.png').convert('RGB')).enhance(1.12),f'rouge_{f}',80)
    a=ImageEnhance.Color(Image.open(f'{C}/allume_{f}.png').convert('RGB')).enhance(1.75);sauve(a,f'allume_{f}',84)
    # la lumière qui entre : blanche, sa force dans la transparence ; la page lui donne la couleur de l'étage. Rien dans l'ouverture, la photo y est.
    l=np.asarray(Image.open(f'{C}/lueur_{f}.png').convert('L'),np.float32)/255;h,w=l.shape;x,y,b,c=J['porte'];m=.004;l[int((y-m)*h):int((y+c+m)*h)+1,int((x-m)*w):int((x+b+m)*w)+1]=0
    l=np.clip((l-.012)*1.28,0,.92);n=Image.fromarray((l*255).astype('uint8'));sauve(Image.merge('RGBA',(Image.new('L',n.size,255),)*3+(n,)),f'lueur_{f}',60,alpha_quality=78)
    P[f]={k:v for k,v in J.items() if k!='i_allume'};P[f]['panneau']=J['i_allume']
open(os.path.join(ICI,'../places.js'),'w').write("/* La place de chaque chose sur l'image de la cabine, en fractions [gauche, haut, largeur, hauteur]. Écrit par outils/images.py. */\n'use strict';\nconst PLACES="+json.dumps(P,separators=(',',':'))+";\n")
# l'icône : le bouton 13
J=P['L'];s=Image.open(f'{C}/fond_L.png').convert('RGB');W,H=s.size;x,y,b,c=J['b_13'];cx,cy,r=(x+b/2)*W,(y+c/2)*H,b*W*.62;D=os.path.join(ICI,'../icones');os.makedirs(D,exist_ok=True)
i=s.crop([int(v) for v in(cx-r,cy-r,cx+r,cy+r)])
for t in(192,512):i.resize((t,t),Image.LANCZOS).save(f'{D}/ascenseur-{t}.png',optimize=True)
r*=1.28;s.crop([int(v) for v in(cx-r,cy-r,cx+r,cy+r)]).resize((512,512),Image.LANCZOS).save(f'{D}/ascenseur-masque-512.png',optimize=True)
M=dict(id='/canards/ascenseur/',name="L'ascenseur",short_name='Ascenseur',description="On choisit un étage, les portes s'ouvrent sur une plage, un mariage, un mammouth. Ne surtout pas appuyer sur le 13.",lang='fr',start_url='./?appli=1',scope='./',display='fullscreen',orientation='any',background_color='#2a1509',theme_color='#2a1509',icons=[dict(src=f'icones/ascenseur-{n}.png',sizes=f'{t}x{t}',type='image/png',purpose=p) for n,t,p in(('192',192,'any'),('512',512,'any'),('masque-512',512,'maskable'))])
json.dump(M,open(os.path.join(ICI,'../manifest.webmanifest'),'w'),ensure_ascii=False,indent=2)
