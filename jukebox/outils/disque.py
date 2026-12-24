"""Le disque vinyle du mur : lumière et sillons seulement (transparent), posé sur la couleur de l'invité."""
import numpy as np
from PIL import Image
N=1000;S=2;M=N*S//2*2
rng=np.random.default_rng(7)
y,x=np.mgrid[0:M,0:M].astype(np.float32);c=(M-1)/2;x=(x-c)/c;y=(y-c)/c
r=np.hypot(x,y);a=np.arctan2(y,x)
# profil radial : sillons fins, plages, bord
R=4096;pr=rng.normal(0,1,R).astype(np.float32);k=np.exp(-np.linspace(-3,3,9)**2);pr=np.convolve(pr,k/k.sum(),'same');pr/=pr.std()
gros=np.convolve(rng.normal(0,1,R),np.hanning(60)/30,'same');gros/=gros.std()
rr=np.linspace(0,1,R);plages=np.zeros(R)
for p in (.405,.49,.585,.66,.755,.85,.935):plages+=np.exp(-((rr-p)/.0028)**2)
lisse=((rr>.965)|(rr<.40)).astype(np.float32)
ir=np.clip(r*(R-1),0,R-1).astype(np.int32)
s=pr[ir]*(1-lisse[ir]);g=gros[ir]*(1-lisse[ir]);pl=plages[ir]*(1-lisse[ir])
# reflets anisotropes : deux lobes en sablier, plus un second jeu plus faible
def lobe(a0,l,p):
    d=np.abs(np.angle(np.exp(1j*(a-a0)*2)))/2
    return np.exp(-(d/l)**p)
L=lobe(-.95,.20,1.5)*1.0+lobe(-.62,.10,1.6)*.35+lobe(.55,.13,1.6)*.38
# la lumière varie d'un sillon à l'autre
hi=L*(.42+.16*s+.12*g)*(1-.35*pl);hi*=np.clip((r-.36)/.06,0,1)
hi+=.055*(1+.8*s)*(1-lisse[ir])                       # brillance diffuse des sillons
hi+=.30*np.exp(-((r-.985)/.006)**2)*(.35+L)            # bord poli
hi+=.10*lisse[ir]*L*(r<.4)
hi=np.clip(hi,0,.95)
om=.03+.15*np.clip(-s*.5+.5,0,1)*(1-lisse[ir])+.30*pl+.10*np.clip((r-.9)/.1,0,1)
om+=.20*(1-L)*np.clip((r-.36)/.4,0,1)*.6
om=np.clip(om,0,.8)
bord=np.clip((1-r)*c/1.2,0,1)
# composition d'un voile : noir (om) puis blanc (hi) -> une couche gris+alpha équivalente
al=1-(1-om)*(1-hi);v=np.where(al>0,hi/np.maximum(al,1e-4),0)
al*=bord
im=np.stack([np.clip(v,0,1),np.clip(v,0,1),np.clip(v,0,1),al],-1)
im=(im*255).astype(np.uint8);im=Image.fromarray(im,'RGBA').resize((N,N),Image.LANCZOS)
import sys;im.save(sys.argv[1],quality=72,alpha_quality=55,method=6)
fond=Image.new('RGBA',(N*3,N),(60,40,70,255))
for i,co in enumerate([(232,66,58),(255,210,58),(24,24,28)]):
    d=Image.new('RGBA',(N,N),(0,0,0,0));from PIL import ImageDraw
    ImageDraw.Draw(d).ellipse((2,2,N-3,N-3),fill=co+(255,));d.alpha_composite(im);fond.alpha_composite(d,(i*N,0))
fond.convert('RGB').resize((1500,500)).save(sys.argv[2],quality=90)
