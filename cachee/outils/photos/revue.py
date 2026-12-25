"""Revue en grand des photos retenues, au cadrage final : planches de 12 (4 x 3) avec leur réponse.
   python revue.py [retirées séparées par des virgules]"""
import os;OI=os.environ.get('OI','oi')   # dossier de travail (métadonnées d'Open Images, photos brutes, planches)
import json,os,sys
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from choix import CHOIX
C={**json.load(open(OI+'/cadres.json')),**json.load(open(OI+'/cadres2.json'))}
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
TW,TH,NC,NL=384,256,4,3;os.makedirs(OI+'/revue',exist_ok=True)
for f in os.listdir(OI+'/revue'):os.remove(OI+'/revue/'+f)
L=[c for c in CHOIX if c[0] in C];print(len(L),'photos ; clés inconnues :',[c[0] for c in CHOIX if c[0] not in C])
for p in range(0,len(L),NC*NL):
    S=Image.new('RGB',(NC*(TW+4),NL*(TH+28)),(16,16,20));d=ImageDraw.Draw(S)
    for i,(k,r,cat,n) in enumerate(L[p:p+NC*NL]):
        c=C[k];q=c['q'];x=(i%NC)*(TW+4);y=(i//NC)*(TH+28)
        im=Image.open(OI+'/brut/'+c['id']+'.jpg').convert('RGB').crop((q[0],q[1],q[0]+q[2],q[1]+q[3])).resize((TW,TH),Image.LANCZOS);S.paste(im,(x,y+26))
        d.text((x+4,y+3),f'{k}  {r}  ({n})',fill=(255,220,90),font=F)
    S.save(f'{OI}/revue/r{p//(NC*NL):02d}.jpg',quality=84)
print(len(os.listdir(OI+'/revue')),'planches')
