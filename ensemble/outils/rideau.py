"""Le rideau de velours de la tablette du mur (ensemble/tablette.js), calculé avec Blender : python rideau.py <sortie.png>     ECH=48
   Un seul pan, celui de gauche : la page le retourne pour l'autre côté. Le fond est transparent, le bord droit est l'ourlet du milieu, un galon et des franges d'or en bas."""
import sys,os,math
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../oscars/outils'))
from kit import*
import kit
kit.R.seed(9);R=kit.R;vide();L,H=6.0,8.0;NX,NZ=900,60
# des plis serrés et irréguliers, qui s'ouvrent un peu vers le bas
P=[0.];
while P[-1]<L+1:P.append(P[-1]+.40+.26*R.random())
A=[.13+.09*R.random() for _ in P];D=[(R.random()-.5)*.16 for _ in P]
def pli(x,z):
    t=1-z/H;y=0
    for i in range(len(P)-1):
        a=P[i]+D[i]*t;b=P[i+1]+D[i+1]*t
        if a<=x<b:
            u=(x-a)/(b-a);y=-A[i]*(.75+.45*t)*math.sin(PI*u)**1.25+.03*math.sin(6*u+4*z*.6+i);break
    return y
V=[];F=[]
for j in range(NZ+1):
    z=H*j/NZ
    for i in range(NX+1):
        x=L*i/NX;V.append((x+.018*math.sin(z*1.7+x*2),pli(x,z)-(.05 if i>NX-10 else 0),z))
for j in range(NZ):
    for i in range(NX):
        a=j*(NX+1)+i;F.append((a,a+1,a+NX+2,a+NX+1))
vel=mat('velours','#5c0512',.8,sheen=.55,bump=.10,bs=160);vel.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=(1,.32,.30,1);vel.node_tree.nodes['Principled BSDF'].inputs['Sheen Roughness'].default_value=.35
pose(objet('pan',V,F),vel)
or_=mat('or','#d79a35',.34,.9,bump=.12,bs=90)
def galon(z0,z1,dy,m,n=NX):
    v=[];f=[]
    for z in(z0,z1):
        for i in range(n+1):x=L*i/n;v.append((x+.018*math.sin(z*1.7+x*2),pli(x,z)-dy,z))
    for i in range(n):f.append((i,i+1,i+n+2,i+n+1))
    pose(objet('g',v,f),m)
galon(.62,.70,.035,or_);galon(.40,.55,.035,or_)
# les franges : des fils d'or torsadés
for i in range(300):
    x=L*(i+.5)/300;y=pli(x,.4)-.03;tube([(x,y,.42),(x+(R.random()-.5)*.01,y,.2),(x+(R.random()-.5)*.02,y+.005,.03+.03*R.random())],.0085,or_,res=2)
camera((L/2,-20,H/2),(L/2,0,H/2),ortho=H)
ciel('#1a1014',.25)
lampe(L*.9,-5,-1.5,190,'#ffb890',.8,'AREA',3,cible=(L*.7,0,3));lampe(L*.1,-5,-1.5,110,'#ffb890',.8,'AREA',3,cible=(L*.3,0,3))
lampe(-3,-6,9,300,'#fff0e0',1,'AREA',2,cible=(L*.5,0,4));lampe(L+5,-2.4,6,330,'#ff8a80',1,'AREA',2,cible=(L*.6,0,4))
rend(sys.argv[1],900,1200,int(os.environ.get('ECH',48)),.0,alpha=True)
