"""Le fond d'ardoise de la page : la pierre, ses veines, et la craie mal effacée.   python ardoise.py   (numpy, pillow) → ../img/ardoise.webp"""
import os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
W,H=1920,1200;r=np.random.default_rng(31)
def bruit(gx,gy,f=1):
    im=Image.fromarray((r.random((gy,gx))*255).astype('uint8')).resize((W,H),Image.BICUBIC);return np.asarray(im,float)/255-.5
pierre=bruit(9,6)*.5+bruit(26,17)*.3+bruit(90,40)*.16+bruit(420,60)*.14+bruit(960,600)*.10
# des traces de chiffon : de larges coups obliques, très pâles
c=Image.new('L',(W,H),0);d=ImageDraw.Draw(c)
for _ in range(46):
    x,y=r.uniform(-200,W),r.uniform(-60,H);L=r.uniform(320,980);a=r.normal(-.16,.16);n=int(r.uniform(5,12))
    for i in range(n):
        o=i*r.uniform(7,13);d.line([(x,y+o),(x+L*np.cos(a),y+o+L*np.sin(a))],fill=int(r.uniform(16,70)),width=int(r.uniform(2,9)))
craie=np.asarray(c.filter(ImageFilter.GaussianBlur(7)),float)/255+np.asarray(c.filter(ImageFilter.GaussianBlur(38)),float)/255*1.2
grain=r.normal(0,1,(H,W));poudre=np.clip(craie*(1+.35*grain),0,1)
Y,X=np.mgrid[0:H,0:W];coin=((X/W-.5)**2*1.1+(Y/H-.46)**2*1.5)
base=np.array([37,43,44],float);im=base+pierre[...,None]*np.array([22,24,25])+grain[...,None]*1.5+poudre[...,None]*np.array([74,78,77])*.42
im*=(1.10-coin*.95)[...,None]
Image.fromarray(np.clip(im,0,255).astype('uint8')).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img/ardoise.webp'),quality=80,method=6)
