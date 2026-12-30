"""Les icônes de l'application : python icones.py     la main vue aux rayons, sur la plaque allumée"""
import os
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');a=Image.open(D+'/img/main.webp').convert('RGBA').getchannel('A')
def fait(n,t,k,rond):
    T=1024;y,x=np.mgrid[0:T,0:T]/T;r=np.clip(1-np.hypot(x-.5,y-.62)*1.35,0,1)[...,None];f=Image.fromarray((np.array([4,12,22])*(1-r)+np.array([22,88,150])*r).astype('uint8')).convert('RGBA');h=int(T*k);w=int(a.width*h/a.height);m=a.resize((w,h),Image.LANCZOS);X,Y=(T-w)//2,T-h
    l=np.asarray(m).astype(float)/255;l=np.clip(l*1.9,0,1);y0=int(h*.56);b=np.exp(-((np.arange(h)-y0)/90.)**2)[:,None];c=np.array([130,214,255])*(1-b[...,None])+np.array([255,255,255])*b[...,None]
    g=Image.fromarray(np.dstack([np.broadcast_to(c,(h,w,3)),l*255]).astype('uint8'),'RGBA');o=Image.new('RGBA',(T,T));o.paste(g,(X,Y));f.alpha_composite(o.filter(ImageFilter.GaussianBlur(22)));f.alpha_composite(o)
    ray=np.exp(-((np.arange(T)-(Y+y0))/7.)**2)+.35*np.exp(-((np.arange(T)-(Y+y0))/46.)**2);q=np.zeros((T,T,4));q[...,:3]=[215,245,255];q[...,3]=np.clip(ray,0,1)[:,None]*255;f.alpha_composite(Image.fromarray(q.astype('uint8'),'RGBA'))
    if rond:
        d=ImageDraw.Draw(f);d.rounded_rectangle((26,26,T-27,T-27),190,outline=(120,200,255,255),width=22);z=Image.new('L',(T,T),0);ImageDraw.Draw(z).rounded_rectangle((0,0,T-1,T-1),210,fill=255);f.putalpha(z)
    f.resize((t,t),Image.LANCZOS).save(f'{D}/icones/scanner-{n}.png',optimize=True)
fait('192',192,.90,True);fait('512',512,.90,True);fait('masque-512',512,.80,False)
