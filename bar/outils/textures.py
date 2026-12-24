"""Textures des garnitures, dessinées ici : rondelles d'agrumes et de concombre, feuille de menthe, paille rayée.
   python textures.py <dossier de sortie>"""
import sys,math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=sys.argv[1].rstrip('/')+'/';N=1024;rng=np.random.default_rng(5);R=random.Random(5)
hexa=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32);X=(xx-N/2)/(N/2);Y=(yy-N/2)/(N/2);RR=np.hypot(X,Y);TH=np.arctan2(Y,X)
def bruit(e,o=4):
    s=np.zeros((N,N),np.float32);a=1.;t=0
    for i in range(o):
        n=max(2,int(e*2**i));im=Image.fromarray((rng.random((n,n))*255).astype(np.uint8)).resize((N,N),Image.BICUBIC);s+=a*np.asarray(im,np.float32)/255;t+=a;a*=.5
    return s/t
def lisse(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def agrume(nom,zeste,moelle,pulpe,clair,k=10,pep=6):
    r=RR+.012*(bruit(5)-.5);img=np.ones((N,N,3),np.float32)*hexa(moelle);img+=(bruit(60)-.5)[...,None]*16
    dec=.05*np.sin(TH*2+1)+.04*np.sin(TH*3);a=((TH+dec)/(2*math.pi)*k)%1;d=np.minimum(a,1-a)*2*math.pi/k*np.maximum(r,.02) # distance à la cloison
    fib=np.zeros((N,N),np.float32) # les petites poches de pulpe, étirées vers le bord
    u=((TH/(2*math.pi)+.5)*N*3)%N;v=(r*N*.42)%N;b=bruit(64,3);ii=np.clip(v,0,N-1).astype(int);jj=np.clip(u,0,N-1).astype(int);fib=b[ii,jj]
    bord=.83+.02*bruit(8);coin=np.clip(d/.05,0,1);m=lisse(.012,.03,d)*(1-lisse(bord-.03-.05*(1-coin),bord-.05*(1-coin),r))*lisse(.07,.12,r)
    p=hexa(pulpe)*(1-fib[...,None])+hexa(clair)*fib[...,None];p=p*(1.12-.25*r[...,None]);img=img*(1-m[...,None])+p*m[...,None]
    z=lisse(.925,.945,r)[...,None];img=img*(1-z)+hexa(zeste)*z
    for _ in range(pep): # quelques pépins, ou leur creux
        t=(R.randrange(k)+.5+R.uniform(-.15,.15))/k*2*math.pi;q=R.uniform(.24,.34);cx,cy=q*math.cos(t),q*math.sin(t);e=np.hypot(((X-cx)*math.cos(t)+(Y-cy)*math.sin(t))/.05,(-(X-cx)*math.sin(t)+(Y-cy)*math.cos(t))/.022);s=(1-lisse(.8,1.05,e))[...,None];img=img*(1-s*.8)+hexa('#f3e6bd')*s*.8
    Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(D+nom+'.png')
agrume('citron','#f2c21a','#fbf6dc','#f0d75c','#fbf0a8',9,5)
agrume('vert','#3f9a1f','#eef7c8','#a6d83c','#dcf08c',9,2)
agrume('orange','#f08a1c','#fdf0d4','#f59a26','#ffc765',10,3)
agrume('pample','#f0a04a','#fdeedd','#ee6a55','#ff9c84',11,3)
# concombre
img=np.ones((N,N,3),np.float32)*hexa('#dcebb4');n=bruit(20);img+=(n-.5)[...,None]*30;c=(1-lisse(.40,.52,RR+.06*np.cos(3*TH)))[...,None];img=img*(1-c*.6)+hexa('#eef5cf')*c*.6
for i in range(46):
    s3=i%3;t=s3*2*math.pi/3+R.uniform(-.75,.75);q=R.uniform(.28,.5);cx,cy=q*math.cos(t),q*math.sin(t);e=np.hypot(((X-cx)*math.cos(t)+(Y-cy)*math.sin(t))/.055,(-(X-cx)*math.sin(t)+(Y-cy)*math.cos(t))/.021);s=(1-lisse(.75,1.05,e))[...,None];img=img*(1-s*.75)+hexa('#f7f6da')*s*.75;s=(1-lisse(0,.12,abs(e-1)))[...,None];img=img*(1-s*.3)+hexa('#a9c47a')*s*.3
z=lisse(.86,.97,RR)[...,None];img=img*(1-z)+hexa('#8fbc55')*z;z=lisse(.965,.98,RR)[...,None];img=img*(1-z)+hexa('#2f5f25')*z;Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(D+'concombre.png')
# menthe : x = largeur (-1..1), y = de la tige (bas) à la pointe (haut)
H=Image.new('L',(N,N),0);d=ImageDraw.Draw(H)
for i in range(9):
    y=N*(.93-.095*i);l=N*.47
    for s in(-1,1):
        P=[(N/2+s*l*t,y-N*.17*t**1.25-N*.02*t) for t in np.linspace(0,1,24)];d.line(P,fill=255,width=9)
        for j in range(3,22,3):
            a=P[j];d.line([a,(a[0]+s*22,a[1]-46)],fill=110,width=4)
d.line([(N/2,0),(N/2,N)],fill=255,width=17);V=np.asarray(H.filter(ImageFilter.GaussianBlur(5)),np.float32)/255;W=np.asarray(H.filter(ImageFilter.GaussianBlur(26)),np.float32)/255
img=hexa('#4fa83a')*(1-.3*(1-W[...,None]))+(bruit(28)-.5)[...,None]*34;img=img*(1-V[...,None]*.55)+hexa('#9ccf6a')*V[...,None]*.55
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(D+'menthe.png');Image.fromarray(np.clip(140+90*(bruit(40)-.5)-120*V+40*W,0,255).astype(np.uint8)).save(D+'menthe_h.png')
# ananas : la chair, fibres vers le bord
fib=bruit(40);u=((TH/(2*math.pi)+.5)*N*4)%N;v=(RR*N*.3)%N;f=fib[np.clip(v,0,N-1).astype(int),np.clip(u,0,N-1).astype(int)][...,None];img=hexa('#f3c63a')*(1-f)+hexa('#fdeb8c')*f;Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(D+'ananas.png')
print('ok')
