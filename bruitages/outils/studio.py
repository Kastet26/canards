"""Image d'accueil : un micro de studio devant un rideau de velours. ECH=1 SPP=96 python studio.py sortie.png"""
import sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',96));W,H=int(1920*ECH),int(1080*ECH)
vide()
velours=mat('velours','#6a0f17',ru=.95,sheen=1,bump=.2,bs=300)
chrome=mat('chrome','#d8d8dc',ru=.12,me=1)
sombre=mat('sombre','#111114',ru=.45,me=.6)
grille=mat('grille','#2a2a2e',ru=.35,me=1)
parquet=bois('parquet','#2a1a10','#4a2e1a',ru=.25,coat=.6,ech=.7,axe=1)
laiton=mat('laiton','#c9a04a',ru=.25,me=1)
# le rideau : une nappe à plis
n=420;m=2;V=[];F=[]
for i in range(n+1):
    x=-7+14*i/n;y=3+.2*math.sin(x*8.3)+.08*math.sin(x*21+1)+.05*math.sin(x*3.1)
    V+=[(x,y,-.02),(x,y+.05*math.sin(x*5),6)]
for i in range(n):F.append((2*i,2*i+2,2*i+3,2*i+1))
o=objet('rideau',V,F);pose(o,velours)
plan(0,0,0,16,12,parquet)
# le micro, sur son pied
MX=.3
with at(MX,0,18):
    cyl(0,0,0,.17,.03,sombre,n=64,bev=.012);cyl(0,0,.03,.016,1.24,chrome,n=24);cyl(0,0,1.26,.026,.05,laiton,n=24)
    tube([(-.115,0,1.44),(-.115,0,1.33),(0,0,1.3),(.115,0,1.33),(.115,0,1.44)],.011,chrome)           # l'étrier
    for s in(-1,1):cyl(s*.118,0,1.44,.018,.02,laiton,rot=(0,90,0),n=16)
    # la tête : une pilule chromée, striée de fentes sombres
    pr=[(0,0)]+[(.092*math.sin(a/8*PI/2),.092-.092*math.cos(a/8*PI/2)) for a in range(1,9)]+[(.092,.25)]+[(.092*math.cos(a/8*PI/2),.25+.092*math.sin(a/8*PI/2)) for a in range(1,9)]
    tour(pr,0,0,1.3,grille,n=64)
    for k in range(11):cyl(0,0,1.385+k*.0165,.0945,.007,chrome,n=64,bev=.002)
    for k in range(16):
        a=k/16*2*PI;tube([(.094*math.cos(a),.094*math.sin(a),1.39),(.094*math.cos(a),.094*math.sin(a),1.555)],.0045,chrome)
    cyl(0,0,1.372,.097,.014,laiton,n=64,bev=.004);cyl(0,0,1.553,.097,.014,laiton,n=64,bev=.004)
    tour([(.092*math.cos(a/8*PI/2)+.001,.092*math.sin(a/8*PI/2)) for a in range(0,9)],0,0,1.567,chrome,n=64)
ciel('#050305',.3)
lampe(-1.6,-2.2,3.6,900,'#ffd9a0',type='SPOT',cible=(MX,0,1.3)).data.spot_size=math.radians(38)
lampe(2.6,-1.5,2.4,260,'#ffb070',type='AREA',taille=1.5,cible=(MX,0,1.4))
lampe(-3,1.6,4.5,700,'#ff9a70',type='SPOT',cible=(-1.5,3,1.6)).data.spot_size=math.radians(60)
lampe(3.4,1.4,.4,160,'#ff6a50',type='AREA',taille=2,cible=(2,3,2))
rf=lampe(-2.5,-3,2,500,'#ffe6c0',type='AREA',taille=5,cible=(MX,0,1.4));rf.visible_diffuse=False
cam=camera((0,-3.1,1.32),(0,0,1.36),lens=50);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=3.1;cam.data.dof.aperture_fstop=2.0
rend(sys.argv[-1],W,H,SPP,expo=.3)
