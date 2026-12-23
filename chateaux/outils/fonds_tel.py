"""Fonds flous du téléphone, tirés des paysages de l'écran : python3 fonds_tel.py [midi vent neige]"""
import sys,os
from PIL import Image,ImageFilter
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
for n in sys.argv[1:] or ['midi','vent','neige']:
    p=Image.open(f'{D}/paysage-{n}.webp').convert('RGBA');c=Image.open(f'{D}/ciel-{n}.jpg').convert('RGBA').resize((p.width,int(p.height*.55)));f=Image.new('RGBA',p.size,(120,150,190,255));f.paste(c,(0,0));f.alpha_composite(p);W,H=p.size
    h=int(H*.70);w=int(h*.62);y=int(H*.13);x=int(W*.5-w*.42);f.crop((x,y,x+w,y+h)).convert('RGB').resize((520,int(520*h/w)),3).filter(ImageFilter.GaussianBlur(2.2)).save(f'{D}/tel-{n}.jpg',quality=74)
