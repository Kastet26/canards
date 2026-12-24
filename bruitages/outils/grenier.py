"""Film « L'école des fantômes » : deux fantômes dans le grenier d'un vieux manoir, la nuit.
   ECH=1 SPP=128 QUOI=tout|fond|calques [NOMS=a,b] python grenier.py dossier_de_sortie"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=.95
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide();Rg=random.Random(4)

# ---------- matières ----------
planche=[bois('pl'+str(i),a,b,ru=.62,coat=.05,ech=.8,axe=1) for i,(a,b) in enumerate([('#4a3323','#6b4a30'),('#3f2b1e','#5d4029'),('#523a27','#755236')])]
lambris=bois('lambris','#3b2a1f','#54392a',ru=.75,coat=0,ech=.7,axe=1)
poutre=bois('poutre','#2c1f17','#44301f',ru=.8,coat=0,ech=.6)
poutreH=bois('poutreH','#2c1f17','#44301f',ru=.8,coat=0,ech=.6,axe=1)
drap=mat('drap','#eef1fa',ru=.72,sheen=.6,sss=.25,em=.16,bump=.12,bs=160)
drap.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=lin('#bcd0ff')
ciel_nuit=mat('ciel_nuit','#a9c4ff',em=9)
fer=mat('fer','#1a1a1c',ru=.5,me=.9)
laiton=mat('laiton','#c9a04a',ru=.28,me=1)
cadran=mat('cadran','#efe6cf',ru=.45)
noir=mat('noir','#050507',ru=.9)
tresnoir=mat('tresnoir','#010102',ru=1)
boisH=bois('boisH','#5a3519','#7e4d24',ru=.4,coat=.3,ech=1.2)
boisF=bois('boisF','#2f1d12','#4a2d1a',ru=.35,coat=.5,ech=1.4)
porcelaine=mat('porcelaine','#f4f3ee',ru=.12,coat=1)
bleu=mat('bleu','#1f4fa8',ru=.15,coat=1)
cuir=mat('cuir','#5c2f1c',ru=.55,bump=.25,bs=70,var=.15)
cire=mat('cire','#f1e6c4',ru=.5,sss=.6)
flamme=mat('flamme','#ffb040',em=40)
poil=mat('poil','#5d5248',ru=.95,sheen=.8,bump=.6,bs=220)
rose=mat('rose','#e7a3a0',ru=.6,sss=.4)
rouge=mat('rouge','#b3202a',ru=.7,sheen=.5)
plume=mat('plume','#d8a02a',ru=.8,sheen=.4)
carton=mat('carton','#8b6a43',ru=.9,bump=.2,bs=30)
livre=[mat('livre'+str(i),c,ru=.6) for i,c in enumerate(['#6a1f1c','#1f3d2c','#23304f','#6b5320'])]

REP={};CALQUES={}
# ---------- la pièce ----------
for i in range(-22,23):
    x=i*.224;box(x,1.2,-.04,.218,10,.04,planche[(i*7+3)%3],bev=.004)
# mur du fond (pignon) : planches verticales
for i in range(-24,25):
    x=i*.2;h=5.6-abs(x)*1.02;
    if h>.2:box(x,3.42,0,.196,.05,h,lambris,bev=.004)
# murs bas et rampants
for s in(-1,1):
    box(s*4.3,.5,0,.08,9,1.25,lambris,bev=.01)
    a=math.degrees(math.atan2(5.6-1.25,4.3));L=math.hypot(4.3,5.6-1.25)
    box(s*2.15,.5,(1.25+5.6)/2-.04,L+.2,9,.06,lambris,bev=0,rot=(0,s*a,0))
    for y in(-2.2,.1,2.4,3.3):box(s*2.15,y,(1.25+5.6)/2-.14,L+.1,.2,.24,poutre,bev=.015,rot=(0,s*a,0))
    box(s*2.95,1.25,0,.2,.2,2.55,poutreH,bev=.015)                       # poteaux
box(0,.5,5.45,.24,9,.26,poutreH,bev=.015)
# l'œil-de-bœuf et la lune derrière
cyl(0,3.4,3.25,.62,.04,ciel_nuit,rot=(90,0,0),n=64)
bpy.ops.mesh.primitive_torus_add(major_radius=.66,minor_radius=.07,major_segments=64,location=(0,0,0));o=bpy.context.object;o.matrix_basis=Matrix.Translation((0,3.36,3.25))@Matrix.Rotation(PI/2,4,'X');pose(o,poutre)
box(0,3.34,3.25-.62,.05,.05,1.24,poutre,bev=.008);box(0,3.34,3.225,1.24,.05,.05,poutre,bev=.008)
# la porte, au fond à droite : fermée dans le décor, trois ouvertures en calques
PX,PZ=2.05,2.05
box(PX+.45,3.37,0,1.06,.06,PZ+.08,poutre,bev=.01)
def battant(ang):
    O=[]
    with at(PX,3.33,ang):
        O.append(box(.45,-.025,.02,.9,.05,PZ-.02,boisF,bev=.01))
        for z in(.2,1.12):O.append(box(.45,-.055,z,.62,.02,.74,boisH,bev=.012))
        O.append(boule(.8,-.09,1.02,.035,laiton))
    return O
battant(0)
TROU=[box(PX+.45,3.345,.0,.92,.01,PZ,tresnoir,bev=0)]
PORTES={a:battant(-a) for a in(22,48,74)}
# la pendule à coucou, sur le poteau de gauche
with at(-2.95,1.14):
    box(0,-.08,1.55,.6,.12,.72,boisH,bev=.015)
    for s in(-1,1):box(s*.2,-.08,2.33,.56,.16,.05,boisF,bev=.01,rot=(0,s*-38,0))
    cyl(0,-.15,1.78,.2,.02,cadran,rot=(90,0,0),n=48)
    bpy.ops.mesh.primitive_torus_add(major_radius=.2,minor_radius=.018,major_segments=48,location=(0,0,0));o=bpy.context.object;o.matrix_basis=Matrix.Translation((0,-.17,1.78))@Matrix.Rotation(PI/2,4,'X');pose(o,laiton)
    box(0,-.18,1.78,.016,.01,.15,fer,bev=0,rot=(0,0,0));box(.04,-.18,1.82,.11,.01,.014,fer,bev=0,rot=(0,-28,0))
    box(0,-.145,2.06,.17,.012,.17,boisF,bev=.006)                             # petite porte du coucou (fermée)
    for s in(-1,1):
        tube([(s*.14,-.1,1.55),(s*.14,-.1,.95-s*.12)],.006,fer);tour([(0,0),(.035,.03),(.045,.12),(.02,.2),(0,.21)],s*.14,-.1,.74-s*.12,boisF,n=16)
    tube([(0,-.1,1.55),(0,-.1,1.12)],.007,laiton);cyl(0,-.115,1.05,.075,.012,laiton,rot=(90,0,0),n=32)
    # le coucou sorti (calque)
    COUCOU=[box(.105,-.24,2.06,.17,.012,.17,boisF,bev=.006,rot=(0,0,78)),box(0,-.146,2.06,.15,.004,.15,tresnoir,bev=0),
            tube([(0,-.15,2.04),(0,-.3,2.02),(0,-.42,2.03)],.012,fer),
            boule(0,-.48,2.05,.07,plume,ech=(1,1.25,1)),boule(0,-.56,2.1,.05,plume),tour([(0,0),(.018,0),(0,.06)],0,-.6,2.1,rouge,n=10,rot=(100,0,0)),
            boule(-.025,-.595,2.115,.009,noir,n=8),boule(.025,-.595,2.115,.009,noir,n=8),box(0,-.4,2.06,.03,.1,.05,plume,bev=.01,rot=(20,0,0))]
    REP['coucou']=tuple(PILE[-1]@Vector((0,-.15,2.06)))
# la malle et la bougie, devant à gauche
with at(-3.35,-1.0,-14):
    box(0,0,0,1.25,.7,.52,cuir,bev=.03);tour([(.35,-.62),(.35,.62)],0,0,.52,cuir,n=24,rot=(0,90,0),ech=(.55,1,1))
    for x in(-.42,.42):box(x,0,0,.07,.73,.56,fer,bev=.008);
    box(0,-.36,.4,.14,.03,.16,laiton,bev=.01)
    cyl(.3,-.1,.71,.04,.02,laiton);cyl(.3,-.1,.73,.022,.2,cire);FL=tour([(0,0),(.012,.012),(.014,.03),(0,.07)],.3,-.1,.94,flamme,n=12)
    REP['flamme']=tuple(PILE[-1]@Vector((.3,-.1,.975)));lampe(.3,-.1,1.0,55,'#ffa040',r=.04)
# pile de livres et carton, à droite au fond
with at(3.55,1.9,12):
    box(0,0,0,.7,.55,.5,carton,bev=.015)
    for i in range(5):box(Rg.uniform(-.03,.03),0,.5+i*.062,.32+Rg.uniform(-.03,.03),.24,.058,livre[i%4],bev=.008,rot=(0,0,Rg.uniform(-14,14)))
# fauteuil sous un drap, au fond à gauche
def bosse_drap(x,y,l,p,h):
    return deforme(boule(x,y,h*.5,1,mat('drap2','#8f8a80',ru=.85,sheen=.5,bump=.2,bs=120),ech=(l/2,p/2,h*.56),n=48),.14,.35)
with at(-.35,2.85,8):
    box(0,0,0,.9,.6,.55,carton,bev=.015);box(.1,.02,.55,.6,.45,.4,carton,bev=.015,rot=(0,0,14))
# le guéridon et le vase, à droite
GX,GY=3.05,.15
with at(GX,GY):
    cyl(0,0,.76,.4,.035,boisF,n=48);tour([(.05,0),(.07,.1),(.035,.3),(.06,.5),(.04,.74)],0,0,.03,boisF,n=24)
    for k in range(3):
        a=k*2*PI/3+.4;tube([(0,0,.12),(.2*math.cos(a),.2*math.sin(a),.07),(.34*math.cos(a),.34*math.sin(a),.0)],.022,boisF)
    VASE=[tour([(0,0),(.075,0),(.085,.02),(.13,.14),(.14,.24),(.105,.36),(.06,.43),(.062,.47),(.085,.5),(.075,.5),(.05,.46),(.05,.43),(0,.43)],0,0,.795,porcelaine,n=48),
          tour([(.132,.15),(.142,.24),(.118,.33),(.119,.33),(.143,.24),(.133,.15)],0,0,.795,bleu,n=48)]
    REP['vase']=tuple(PILE[-1]@Vector((0,0,.795)))
# les éclats, par terre
ECLATS=[]
with at(GX+.55,GY-.85):
    for k in range(16):
        a=Rg.uniform(0,2*PI);r=Rg.uniform(0,.42);s=Rg.uniform(.05,.14)
        ECLATS.append(box(r*math.cos(a),r*math.sin(a)*.7,0,s,s*Rg.uniform(.5,1),.012,bleu if k%4==0 else porcelaine,bev=.003,rot=(Rg.uniform(-25,25),Rg.uniform(-25,25),Rg.uniform(0,180))))
    ECLATS.append(tour([(.075,0),(.085,.02),(.13,.14),(.128,.14),(.083,.022),(.073,.004)],.05,0,.0,porcelaine,n=20,rot=(74,0,40)))
    REP['eclats']=tuple(PILE[-1]@Vector((0,0,0)))

# ---------- les fantômes ----------
def fantome(nom,x,y,z0,h,rt,rb,rot=0,plis=7):
    """drap posé sur une tête : sommet à z0+h, ourlet à z0 ; rt rayon de la tête, rb rayon de l'ourlet"""
    n=96;m=40;V=[];F=[]
    def ray(u):
        if u<.2:return rt*math.sin(u/.2*PI/2)
        k=(u-.2)/.8;return rt+(rb-rt)*(k**.85)
    def haut(u):
        if u<.2:return h-rt*(1-math.cos(u/.2*PI/2))
        k=(u-.2)/.8;return (h-rt)*(1-k)
    for j in range(m+1):
        u=j/m;amp=max(0,(u-.3)/.7)**1.5*.17
        for i in range(n):
            a=i/n*2*PI;r=ray(u)*(1+amp*math.sin(plis*a+1.3*math.sin(2*a+nom_g)));z=haut(u)+(amp*.9*rb*math.sin(plis*a+.8) if u>.85 else 0)*(u-.85)/.15
            V.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(m):
        for i in range(n):
            k=(i+1)%n;F.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    o=objet('fantome',V,F);o.matrix_basis=Matrix.Translation((x,y,z0))@Matrix.Rotation(math.radians(rot),4,'Z');pose(o,drap,sub=1)
    s=o.modifiers.new('e','SOLIDIFY');s.thickness=.012
    M=Matrix.Translation((x,y,z0))@Matrix.Rotation(math.radians(rot),4,'Z')
    zf=h-rt*1.05;yf=-ray(.2)
    for k,p in{'oeilG':(-rt*.4,yf*.92,zf+rt*.28),'oeilD':(rt*.4,yf*.92,zf+rt*.28),'bouche':(0,yf*1.0,zf-rt*.42),'haut':(0,0,h),'bas':(0,0,0),'centre':(0,0,h*.5),'metre':(1,yf,zf)}.items():REP[nom+'_'+k]=tuple(M@Vector(p))
    REP[nom+'_face']=tuple(M@Vector((0,yf,zf)))
    # les bras : deux manches sous le drap
    B={}
    for s_,cote in((-1,'G'),(1,'D')):
        ep=(s_*ray(.42)*.92,-.05,haut(.42));REP[nom+'_epaule'+cote]=tuple(M@Vector(ep))
        b=boule(ep[0]+s_*rt*.3,ep[1]-.06,ep[2]-rt*.42,rt*.3,drap,ech=(1.0,.95,1.9),rot=(0,s_*-32,0),n=32);b.matrix_world=M@b.matrix_basis;B[cote]=[b]
    return o,B,M
nom_g=0
P,PB,PM=fantome('P',-1.15,0,.28,1.95,.36,.62,rot=14)
nom_g=1.7
E,EB,EM=fantome('E',1.2,.15,.22,1.2,.3,.46,rot=-16,plis=6)
# le professeur : lunettes rondes et nœud papillon
LUN=[]
for s in(-1,1):
    bpy.ops.mesh.primitive_torus_add(major_radius=.105,minor_radius=.011,major_segments=40,location=(0,0,0));o=bpy.context.object
    o.matrix_basis=Matrix.Translation((s*.145,-.362,1.95-.36*1.05+.36*.28))@Matrix.Rotation(PI/2,4,'X');o.matrix_world=PM@o.matrix_basis;o.data.materials.append(laiton)
    for p in o.data.polygons:p.use_smooth=True
    LUN.append(o)
o=tube([(-.04,-.375,1.68),(0,-.39,1.7),(.04,-.375,1.68)],.009,laiton);o.matrix_world=PM.copy();LUN.append(o)
for s in(-1,1):
    o=boule(s*.1,-.44,1.2,.085,rouge,ech=(1.1,.35,.75));o.matrix_world=PM@o.matrix_basis;LUN.append(o)
o=boule(0,-.455,1.2,.04,rouge);o.matrix_world=PM@o.matrix_basis;LUN.append(o)

# ---------- la souris ----------
def souris(debout):
    O=[]
    with at(0,-1.55,0):
        if debout:
            O.append(boule(0,0,.15,.1,poil,ech=(.95,.9,1.45)));O.append(boule(0,-.03,.31,.075,poil,ech=(1,1.15,.95)));tz=.31;ty=-.03
            for s in(-1,1):O.append(boule(s*.06,-.07,.2,.022,rose,ech=(1,1.6,1)))
        else:
            O.append(boule(0,0,.09,.09,poil,ech=(1.75,.95,.95)));O.append(boule(-.16,-.01,.1,.07,poil,ech=(1.3,.95,.9)));tz=.1;ty=-.01
        hx=0 if debout else -.16
        for s in(-1,1):
            O.append(cyl(hx+(s*.06 if debout else .03),ty+(0 if debout else s*.06),tz+.055,.045,.008,rose,rot=(90 if debout else 0,0 if debout else 90,0),n=20))
            O.append(boule(hx+(s*.03 if debout else -.055),ty-(.065 if debout else -s*.028+.0),tz+.02,.011,noir,n=8))
        O.append(boule(hx-(0 if debout else .09),ty-(.085 if debout else 0),tz-.005,.014,rose,n=8))
        O.append(tube([(.0 if debout else .14,.02,.04),(.18 if debout else .3,.05,.02),(.3 if debout else .44,.02,.06)],.009,rose,rs=[1.2,.9,.4]))
    return O
SOURIS={'court':souris(False),'debout':souris(True)}
REP['souris']=(0,-1.55,0)

# ---------- lumières ----------
ciel('#0a1020',.5)
lampe(0,3.1,3.25,4200,'#a9c2ff',type='SPOT',cible=(0,-1.2,.3)).data.spot_size=math.radians(78)   # la lune par l'œil-de-bœuf
lampe(-1,-6,3.2,620,'#93aeea',type='AREA',taille=6,cible=(0,0,1.4))                               # la nuit, de face
lampe(4.5,-3,1.2,260,'#a9c2ff',type='AREA',taille=3,cible=(1.5,0,1.2))
lampe(0,1,5,260,'#7f95c8',type='AREA',taille=5,cible=(0,2,1))
cam=camera((0,-7.2,1.6),(0,0,1.78),lens=32);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=7.3;cam.data.dof.aperture_fstop=2.8
for k,p in{'porte':(PX+.45,3.33,PZ/2),'lune':(0,3.38,3.25),'sol_g':(-4,-1.55,0),'sol_d':(4,-1.55,0)}.items():REP[k]=p

# ---------- rendus ----------
Pth=lambda n:os.path.join(SORTIE,n+'.png')
portes=[o for l in PORTES.values() for o in l]
persos=[P,E]+LUN+PB['G']+PB['D']+EB['G']+EB['D']
mobiles=persos+VASE+ECLATS+COUCOU+TROU+portes+SOURIS['court']+SOURIS['debout']
jamais=ECLATS+COUCOU+TROU+portes+SOURIS['court']+SOURIS['debout']
if QUOI in('tout','fond'):
    rend_fond(Pth('fond'),W,H,mobiles,SPP,expo=EXPO,ombres=VASE)
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=jamais,spp=S):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(Pth(nom),W,H,objs,spp,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    # chaque fantôme est rendu sans l'autre et sans ses bras, pour pouvoir les bouger à part
    calque('P_corps',[P]+LUN,sans=jamais+PB['G']+PB['D']+[E]+EB['G']+EB['D']);calque('P_brasG',PB['G'],sans=jamais+[P,E]+LUN+PB['D']+EB['G']+EB['D']);calque('P_brasD',PB['D'],sans=jamais+[P,E]+LUN+PB['G']+EB['G']+EB['D'])
    calque('E_corps',[E],sans=jamais+EB['G']+EB['D']+[P]+LUN+PB['G']+PB['D']);calque('E_brasG',EB['G'],sans=jamais+[P,E]+LUN+PB['G']+PB['D']+EB['D']);calque('E_brasD',EB['D'],sans=jamais+[P,E]+LUN+PB['G']+PB['D']+EB['G'])
    calque('vase',VASE,sans=jamais+persos);calque('eclats',ECLATS,sans=[o for o in jamais if o not in ECLATS]+VASE+persos)
    calque('coucou',COUCOU,sans=[o for o in jamais if o not in COUCOU])
    for a,l in PORTES.items():calque('porte_'+str(a),l+TROU,sans=[o for o in jamais if o not in l+TROU]+persos)
    for k,l in SOURIS.items():calque('souris_'+k,l,sans=[o for o in jamais if o not in l]+persos,spp=64)
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
