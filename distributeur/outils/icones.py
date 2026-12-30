"""Les icônes de l'application : python icones.py     le canard de conseil sur la laque de la machine"""
import os
import numpy as np
from PIL import Image,ImageFilter
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');c=Image.open(D+'/img/g_canard.webp').convert('RGBA')
def fait(n,t,k,rond):
    T=1024;y,x=np.mgrid[0:T,0:T]/T;r=np.clip(1-np.hypot(x-.42,y-.36)*1.1,0,1)[...,None];f=Image.fromarray((np.array([7,52,56])*(1-r)+np.array([26,142,146])*r).astype('uint8')).convert('RGBA');h=int(T*k);i=c.resize((int(c.width*h/c.height),h),Image.LANCZOS);X,Y=(T-i.width)//2,(T-h)//2
    o=Image.new('RGBA',(T,T));o.paste((0,0,0,130),(X+10,Y+34),i.getchannel('A'));f.alpha_composite(o.filter(ImageFilter.GaussianBlur(26)));f.alpha_composite(i,(X,Y))
    if rond:
        m=Image.new('L',(T,T),0);from PIL import ImageDraw;ImageDraw.Draw(m).rounded_rectangle((0,0,T-1,T-1),210,fill=255);f.putalpha(m)
    f.resize((t,t),Image.LANCZOS).save(f'{D}/icones/distributeur-{n}.png',optimize=True)
fait('192',192,.80,True);fait('512',512,.80,True);fait('masque-512',512,.62,False)
