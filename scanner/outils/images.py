"""Range les calculs de Blender dans img/ : python images.py <console> <corps>     écrit aussi places.js
   Ordre complet : corps.py <base.obj de MakeHuman> <corps> → console.py <console> L puis P (fond vert rouge ambre) → images.py"""
import sys,os,json
import numpy as np
from PIL import Image
CON,COR=sys.argv[1:3];ICI=os.path.dirname(os.path.abspath(__file__));IMG=os.path.join(ICI,'../img');os.makedirs(IMG,exist_ok=True)
def sauve(i,nom,q,**k):i.save(f'{IMG}/{nom}.webp',quality=q,method=6,**k);print(nom,i.size,os.path.getsize(f'{IMG}/{nom}.webp')//1024,'Ko')
P={}
for f in 'LP':
    J=json.load(open(f'{CON}/places_{f}.json'));sauve(Image.open(f'{CON}/fond_{f}.png').convert('RGB'),f'fond_{f}',88)
    for c in('vert','rouge','ambre'):
        i=Image.open(f'{CON}/{c}_{f}.png').convert('RGB');w,h=i.size;i=i.resize((w*3//4,h*3//4),Image.LANCZOS);w,h=i.size
        # les bords fondent : la même plaque, une autre couleur d'anneau, posée sur l'image de base sans couture
        x=np.minimum(np.arange(w),np.arange(w)[::-1])/(w*.11);y=np.minimum(np.arange(h),np.arange(h)[::-1])/(h*.09);a=np.clip(np.minimum(x[None],y[:,None]),0,1);a=a*a*(3-2*a)
        i.putalpha(Image.fromarray((a*255).astype('uint8')));sauve(i,f'{c}_{f}',80,alpha_quality=70)
    J['halo']=J['i_vert'];P[f]={k:J[k] for k in('ecran','plaque','halo','utile','ar')}
# le corps qui tourne : trente-six vues, en gris (la page les teinte)
w,h,n=250,425,36;a=Image.new('L',(w*6,h*6))
for i in range(n):a.paste(Image.open(f'{COR}/corps_{i:02d}.png').convert('L').resize((w,h),Image.LANCZOS),(i%6*w,i//6*h))
fil=lambda g:Image.merge('RGBA',(Image.new('L',g.size,255),)*3+(g,))   # blanc, l'image dans la transparence : la page la teinte
sauve(fil(a),'corps',60,alpha_quality=72)
m=Image.open(f'{COR}/main_a.png').convert('L');b=m.point(lambda v:255 if v>10 else 0).getbbox();m=m.crop((max(0,b[0]-16),max(0,b[1]-16),min(900,b[2]+16),900));sauve(fil(m),'main',60,alpha_quality=80);P['main']=round(m.width/m.height,4)
open(os.path.join(ICI,'../places.js'),'w').write("/* La place de chaque chose sur l'image de la console, en fractions [gauche, haut, largeur, hauteur]. Écrit par outils/images.py. */\n'use strict';\nconst PLACES="+json.dumps(P,separators=(',',':'))+';\n')
