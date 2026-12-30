"""Tapis d'Orient et parquets dessinés avec PIL (motifs symétriques)."""
from PIL import Image,ImageDraw,ImageFilter
import math,random
def tapis(f,w,h,fond,bord,or_,clair,seed=1):
    r=random.Random(seed);W,H=w*2,h*2;im=Image.new('RGB',(W,H),bord);d=ImageDraw.Draw(im);u=min(W,H)/100
    def cadre(m,c,e=None):d.rectangle([m*u,m*u,W-m*u,H-m*u],fill=c)
    cadre(2,or_);cadre(3,bord);cadre(13,or_);cadre(14,clair);cadre(15.5,bord);cadre(16.5,fond)
    def fleur(x,y,s,c1,c2,n=8):
        for i in range(n):
            a=i/n*math.tau;d.ellipse([x+math.cos(a)*s*.62-s*.3,y+math.sin(a)*s*.62-s*.3,x+math.cos(a)*s*.62+s*.3,y+math.sin(a)*s*.62+s*.3],fill=c1)
        d.ellipse([x-s*.36,y-s*.36,x+s*.36,y+s*.36],fill=c2)
    for L,hor in((W,1),(H,0)):
        n=round(L/(u*9));
        for i in range(n+1):
            t=8*u+(L-16*u)*i/n
            for o in(8*u,(H if hor else W)-8*u):
                x,y=(t,o) if hor else(o,t);fleur(x,y,2.7*u,or_ if i%2 else clair,fond)
                if i<n:
                    q=t+(L-16*u)/n/2;x,y=(q,o) if hor else(o,q);d.ellipse([x-u*.8,y-u*.8,x+u*.8,y+u*.8],fill=or_)
    el=[]
    for k in range(int(W*H/(u*u)/90)):el.append((r.uniform(20*u,W/2),r.uniform(20*u,H/2),r.uniform(1.1,2.6)*u,r.choice([or_,clair,bord]),r.randrange(5,9)))
    for x,y,s,c,n in el:
        for X in(x,W-x):
            for Y in(y,H-y):fleur(X,Y,s,c,fond,n)
    cx,cy=W/2,H/2
    for k,(s,c) in enumerate([(30,or_),(28.6,bord),(22,or_),(21,clair),(19.5,fond),(11,or_),(10,bord)]):
        a=min(W,H)/100*s*(1 if True else 1);ex=min(1.5,W/H);p=[]
        for i in range(160):
            t=i/160*math.tau;q=a*(1+.09*math.cos(16*t));p.append((cx+math.cos(t)*q*ex,cy+math.sin(t)*q))
        d.polygon(p,fill=c)
    ex=min(1.5,W/H)
    for i in range(16):
        t=i/16*math.tau;fleur(cx+math.cos(t)*25*u*ex,cy+math.sin(t)*25*u,1.9*u,clair,or_);fleur(cx+math.cos(t)*15*u*ex,cy+math.sin(t)*15*u,1.8*u,or_,bord)
    fleur(cx,cy,6*u,or_,clair,12)
    px=Image.effect_noise((W,H),26).convert('L').filter(ImageFilter.GaussianBlur(1));im=Image.composite(im,Image.eval(im,lambda v:int(v*.72)),px.point(lambda v:min(255,int(v*1.6))))
    im.resize((w,h),Image.LANCZOS).save(f)
if __name__=='__main__':
    tapis('t_rouge.png',1500,1000,'#6d1420','#2a1230','#c4964a','#e8d3a8',3)
    tapis('t_bleu.png',1500,1000,'#1c3350','#5a1a22','#c79a52','#e6d8b8',5)
    tapis('t_vert.png',1500,1000,'#1f4034','#3a1a1c','#bf9850','#e2d4ac',8)
    tapis('t_rond.png',1200,1200,'#5c1626','#1d2440','#cda055','#ecdcb4',11)
    tapis('t_rose.png',1500,1000,'#7a3f52','#3a2340','#d0a868','#f0dfc4',13)
