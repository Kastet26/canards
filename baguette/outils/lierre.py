"""Les feuilles du lierre : quatre feuilles calculées (contour à cinq lobes, nervures en relief, lumière rasante, vernis), avec leur transparence.
     python3 baguette/outils/lierre.py      → baguette/img/lierre.webp (planche de 2 × 2)"""
import math
import numpy as np
from PIL import Image
R=np.random.default_rng(5);N=640;SORT=256
_f=np.fft.rfftfreq(N)[None]**2+np.fft.fftfreq(N)[:,None]**2
def flou(a,r):return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(math.pi*r)**2*_f),s=(N,N)).astype(np.float32)
def bruit(ech,oct=4):
    s=np.zeros((N,N),np.float32);p=1
    for o in range(oct):
        k=max(2,int(ech*2**o));s+=p*np.asarray(Image.fromarray(R.random((k,k)).astype(np.float32)).resize((N,N),Image.BICUBIC),np.float32);p*=.5
    return(s-s.min())/(s.max()-s.min())
yy,xx=np.mgrid[0:N,0:N].astype(np.float32);X=(xx/N-.5)*2.3;Y=(.62-yy/N)*2.3      # la queue de la feuille est en (0,0), la pointe vers le haut
def feuille(k):
    lobes=[(90,1.20+R.normal(0,.05),40),(90-56+R.normal(0,4),1.0+R.normal(0,.04),36),(90+56+R.normal(0,4),1.0+R.normal(0,.04),36),(90-116+R.normal(0,5),.70,40),(90+116+R.normal(0,5),.70,40)]
    dx=(bruit(5)-.5)*.06;dy=(bruit(5)-.5)*.06;x,y=X+dx,Y+dy
    th=np.degrees(np.arctan2(y,x));r=np.hypot(x,y);bord=np.full((N,N),.52,np.float32)
    for a,l,w in lobes:
        d=(th-a+540)%360-180;t=np.clip(1-np.abs(d)/w,0,1);t=t*t*(1.9-.9*t);t=np.maximum(t,np.clip(1-np.abs(d)/w,0,1)**1.35);bord=np.maximum(bord,.52+(l-.52)*t)
    d=(th+90+540)%360-180;bord=flou(bord,5);bord*=1-.66*np.exp(-(d/17)**2)                       # l'échancrure autour de la queue
    dist=(bord-r)*N/2.3;A=np.clip(dist/2.2+.5,0,1)
    # les nervures : une par lobe, et des secondaires qui en partent
    h=np.zeros((N,N),np.float32);claire=np.zeros((N,N),np.float32)
    def nerf(x0,y0,a,l,e,f):
        nonlocal h,claire
        ca,sa=math.cos(a),math.sin(a);u=(x-x0)*ca+(y-y0)*sa;v=-(x-x0)*sa+(y-y0)*ca+.05*f*np.sin(u*3.2+k);q=np.clip(1-u/l,0,1);w=e*(.35+.65*q);m=np.exp(-(v/w)**2)*(u>-.01)*(u<l);h=np.minimum(h,-m*e*2.0);claire=np.maximum(claire,m*(.45+.55*q))
    for a,l,w in lobes:
        ar=math.radians(a);nerf(0,0,ar,l*.97,.017,.5)
        for i in range(4):
            q=.2+.19*i
            for s in(-1,1):nerf(math.cos(ar)*l*q,math.sin(ar)*l*q,ar+s*math.radians(43),l*(.42-.07*i),.0085,s)
    bomb=np.sqrt(np.clip(dist/26,0,1))*.030;h=h+bomb+(bruit(9)-.5)*.055+(bruit(60,2)-.5)*.006;h=flou(h,1.6)
    gy,gx=np.gradient(h*N/2.3);nx,ny=-gx*.9,gy*.9;nz=np.ones_like(nx);q=np.sqrt(nx*nx+ny*ny+1);nx,ny,nz=nx/q,ny/q,nz/q
    L=np.array([-.52,.62,.59]);dif=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1);H=L+np.array([0,0,1]);H/=np.linalg.norm(H);sp=np.clip(nx*H[0]+ny*H[1]+nz*H[2],0,1)
    b1=np.array([[.055,.20,.075],[.075,.245,.07],[.045,.17,.08],[.15,.33,.09]][k]);b2=np.array([[.11,.33,.10],[.15,.38,.09],[.09,.28,.12],[.29,.49,.14]][k]);t=bruit(6)[...,None]
    c=b1*(1-t)+b2*t;c=c*(1-claire[...,None]*.62)+np.array([.50,.63,.38])*claire[...,None]*.62
    ourlet=np.clip(1-dist/9,0,1)[...,None]*.22;c=c*(1-ourlet)+np.array([.33,.42,.16])*ourlet
    c=c*(.30+1.05*dif[...,None])+np.array([.75,.9,.85])*(sp**46)[...,None]*.42+np.array([.55,.75,.7])*(sp**9)[...,None]*.07
    c=np.clip(c,0,1)**(1/1.18)
    im=np.dstack([c,A]);return Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8),'RGBA').resize((SORT,SORT),Image.LANCZOS)
P=Image.new('RGBA',(SORT*2,SORT*2))
for k in range(4):P.paste(feuille(k),((k%2)*SORT,(k//2)*SORT))
P.save('/home/user/canards/baguette/img/lierre.webp',quality=86,method=6);F=Image.new('RGBA',P.size,(70,80,96,255));F.alpha_composite(P);F.save('/tmp/lierre-vue.png')
