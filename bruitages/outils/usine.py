"""Film « Pause café à l'usine » : deux robots devant le bidon d'huile, la nuit, dans un atelier.
   ECH=1 SPP=128 QUOI=tout|fond|calques [NOMS=a,b] python usine.py dossier_de_sortie"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=float(os.environ.get('EXPO',.35))
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide();Rg=random.Random(5)
REP={};CALQUES={}

# ---------- matières ----------
beton=mat('beton','#6f6c66',ru=.82,bump=.25,bs=14,var=.22)
tole=mat('tole','#59636b',ru=.5,me=.75,bump=.12,bs=60,var=.12)
toleF=mat('toleF','#3b4349',ru=.55,me=.7,bump=.1,bs=40)
acier=mat('acier','#b8bcc2',ru=.3,me=1,bump=.05,bs=120)
acierS=mat('acierS','#5b5f66',ru=.38,me=1,bump=.08,bs=90)
noir=mat('noir','#0a0a0c',ru=.5,me=.4)
caout=mat('caout','#17171a',ru=.85,bump=.3,bs=90)
jauneP=mat('jauneP','#e2a21b',ru=.42,me=.25,bump=.18,bs=70,var=.16)       # la peinture jaune de Boulon, un peu passée
jauneF=mat('jauneF','#b87912',ru=.5,me=.3,bump=.2,bs=50,var=.2)
blancP=mat('blancP','#e6ebee',ru=.22,me=.1,coat=.7,bump=.03,bs=200)         # la coque laquée de Zip
bleuP=mat('bleuP','#18a7b5',ru=.25,me=.2,coat=.6)
verre=mat('verre','#07090c',ru=.06,coat=1,me=.4)
cuivre=mat('cuivre','#c47a3a',ru=.3,me=1)
rougeP=mat('rougeP','#b3261d',ru=.4,me=.2,bump=.1,bs=60)
vertP=mat('vertP','#2f6a3a',ru=.45,me=.2,bump=.1,bs=60)
email=mat('email','#f1eee4',ru=.25,coat=.5)
rayure=mat('rayure','#e8b21a',ru=.55)
brique=mat('brique','#6a3f33',ru=.85,bump=.5,bs=24,var=.25)
ampoule=mat('ampoule','#ffd9a0',em=18)
gyro=mat('gyro','#7a1a14',ru=.12,coat=1,trans=.4)
def rivets(pts,r=.016,m=None):
    return [boule(*p,r,m or acierS,ech=(1,1,.6),n=10) for p in pts]

# ---------- l'atelier ----------
plan(0,2,0,24,16,beton)
box(0,4.2,0,24,.3,6.5,brique,bev=0)                                                    # le mur du fond, en brique
for x in range(-11,12,2):box(x,4.02,0,.14,.1,6.5,toleF,bev=.01)                        # poteaux
box(0,4.0,0,24,.14,1.15,tole,bev=.01);box(0,3.93,1.15,24,.06,.07,rayure,bev=.005)      # soubassement en tôle, liseré jaune
for k in range(-14,15):                                                                # bandes de danger au pied du mur
    forme([(0,0),(.32,0),(.62,.3),(.3,.3)],.012,noir if k%2 else rayure,x=k*.62,y=3.9,z=.02,bev=0,rot=(90,0,0))
# tuyaux, vannes, câbles
tube([(-12,3.8,3.55),(12,3.8,3.55)],.09,cuivre);tube([(-12,3.82,3.25),(-4.6,3.82,3.25),(-4.3,3.82,2.9),(-4.3,3.82,1.2)],.055,acierS)
tube([(3.4,3.82,6),(3.4,3.82,3.9),(3.7,3.82,3.6)],.07,acierS)
for x in(-5.5,-1.5,2.2,5.6):cyl(x,3.8,3.55,.12,.1,acierS,rot=(0,90,0),n=20)
for x in(-3.2,4.2):
    cyl(x,3.68,3.55,.1,.06,rougeP,rot=(90,0,0),n=20);tube([(x,3.74,3.55),(x,3.6,3.55)],.02,acier)
# l'étagère et ses bidons, à gauche
with at(-3.9,3.55,0):
    for z in(1.5,2.1,2.7):box(0,0,z,1.9,.42,.05,toleF,bev=.008)
    for x in(-.92,.92):box(x,0,0,.06,.42,2.78,toleF,bev=.008)
    for z,L in((1.55,[(-.6,.15,.42,rougeP),(-.22,.13,.36,vertP),(.2,.17,.3,jauneF),(.62,.12,.44,acier)]),(2.15,[(-.55,.16,.32,vertP),(-.1,.12,.4,rougeP),(.5,.2,.26,tole)]),(2.75,[(-.4,.14,.3,jauneF),(.3,.16,.36,acierS)])):
        for x,r,h,m in L:cyl(x,-.02,z,r,h,m,n=28,bev=.02);cyl(x,-.02,z+h,r*.3,.05,noir,n=14)
# l'horloge de l'atelier
with at(3.2,3.95,0):
    cyl(0,0,2.95,.36,.07,toleF,rot=(90,0,0),n=48);cyl(0,-.04,2.95,.31,.02,email,rot=(90,0,0),n=48)
    for k in range(12):
        a=k/12*2*PI;box(.26*math.sin(a),-.075,2.95+.26*math.cos(a)-.018,.02,.01,.036,noir,bev=0)
    tube([(0,-.08,2.95),(.14,-.08,3.06)],.012,noir);tube([(0,-.08,2.95),(-.02,-.08,3.19)],.009,noir)
# le gyrophare de la sirène (éteint : l'écran l'allume)
with at(-1.9,3.9,0):
    box(0,0,3.0,.3,.16,.1,toleF,bev=.01);cyl(0,-.02,3.1,.11,.04,acierS,n=24);g=boule(0,-.02,3.2,.115,gyro,ech=(1,1,1.15),n=28);REP['gyro']=tuple(PILE[-1]@Vector((0,-.1,3.2)))
# la lampe d'atelier, au-dessus du bidon
tube([(0,1.2,6),(0,1.2,3.75)],.012,noir);tour([(0,.0),(.06,.0),(.1,-.08),(.42,-.3),(.44,-.33),(.4,-.33),(.09,-.1),(0,-.1)],0,1.2,3.75,vertP,n=48);boule(0,1.2,3.5,.07,ampoule,n=16)
REP['lampe']=(0,1.2,3.45)
# le bidon d'huile qui sert de comptoir, entre les deux
with at(0,1.25,0):
    tour([(0,0),(.4,0),(.42,.02),(.42,.3),(.44,.32),(.42,.34),(.42,.66),(.44,.68),(.42,.7),(.42,.98),(.4,1.0),(0,1.0)],0,0,0,rougeP,n=56)
    cyl(.22,-.1,1.0,.05,.03,acierS,n=16)
    bpy.ops.object.text_add(location=(0,0,0));t=bpy.context.object;t.data.body='HUILE';t.data.size=.17;t.data.extrude=.003;t.data.align_x='CENTER'
    t.matrix_world=PILE[-1]@Matrix.Translation((0,-.425,.44))@Matrix.Rotation(PI/2,4,'X');bpy.context.view_layer.objects.active=t;t.select_set(True);bpy.ops.object.convert(target='MESH');t.data.materials.append(email)
    # un bidon à bec et une tasse pour Zip
    cyl(.1,.06,1.0,.1,.2,vertP,n=28,bev=.015);tube([(.1,.06,1.2),(.1,.04,1.3),(.02,-.02,1.36)],.012,acier)
    cyl(.27,-.2,1.0,.055,.11,email,n=24,bev=.008);cyl(.27,-.2,1.1,.046,.008,mat('huile','#2a1a08',ru=.08,coat=1),n=24,bev=0)
# caisse et clé à molette, à droite ; flaque d'huile
box(3.9,3.1,0,1.1,.8,.8,mat('caisse','#8a6a3f',ru=.8,bump=.3,bs=30,var=.2),bev=.02);box(3.6,3.0,.8,.6,.5,.45,toleF,bev=.02)
cyl(-2.9,2.2,0,.34,.86,bleuP,n=40,bev=.03)
cyl(-.55,-.7,.002,.3,.004,mat('flaque','#120c06',ru=.04,coat=1),n=40,bev=0)

# ---------- Boulon, le gros jaune ----------
def boulon(x,y,rot):
    C=[];T=[];B={'G':[],'D':[]}
    with at(x,y,rot):
        Mw=PILE[-1].copy()
        for s in(-1,1):                                                                 # les chenilles
            C.append(box(s*.5,0,0,.3,1.0,.42,caout,bev=.16));C.append(box(s*.5,0,.06,.34,.78,.3,acierS,bev=.1))
            for k in range(3):C.append(cyl(s*.67,-.3+k*.3,.21,.1,.03,acier,rot=(0,s*90,0),n=20))
        C.append(box(0,0,.3,.72,.7,.2,acierS,bev=.04));C.append(cyl(0,0,.5,.2,.16,acierS,n=32))           # le socle et la taille
        C.append(box(0,0,.64,1.1,.74,.92,jauneP,bev=.08))                                                 # le torse
        C.append(box(0,-.36,.86,.62,.05,.44,jauneF,bev=.02));C+=rivets([(sx*.27,-.39,.9+sz*.18+.18) for sx in(-1,1) for sz in(-1,1)])
        C.append(cyl(-.14,-.39,1.14,.07,.03,email,rot=(90,0,0),n=24));C.append(tube([(-.14,-.425,1.14),(-.1,-.425,1.19)],.008,rougeP))   # un cadran
        for k,c in enumerate(('#d6362b','#e8b21a','#3aa655')):C.append(boule(.08+k*.085,-.395,1.14,.024,mat('v'+c,c,ru=.2,coat=1),n=12))
        for k in range(4):C.append(box(-.16+k*.1,-.39,.92,.06,.02,.1,noir,bev=.006))
        C.append(forme([(-.5,0),(.5,0),(.4,.1),(-.4,.1)],.72,jauneF,x=0,y=.36,z=1.56,bev=.01,rot=(90,0,0)))
        C.append(cyl(0,0,1.62,.13,.14,acierS,n=28))                                                       # le cou
        REP['A_cou']=tuple(Mw@Vector((0,0,1.7)));REP['A_haut']=tuple(Mw@Vector((0,0,2.5)));REP['A_bas']=tuple(Mw@Vector((0,0,0)))
        # la tête
        T.append(box(0,0,1.74,.86,.62,.58,jauneP,bev=.09));T.append(box(0,-.3,1.8,.7,.05,.44,acierS,bev=.03))
        for s in(-1,1):
            T.append(cyl(s*.19,-.3,2.1,.125,.07,acierS,rot=(90,0,0),n=32));T.append(cyl(s*.19,-.365,2.1,.1,.02,verre,rot=(90,0,0),n=32));REP['A_oeil'+('G' if s<0 else 'D')]=tuple(Mw@Vector((s*.19,-.39,2.1)))
            T.append(cyl(s*.43,0,2.02,.07,.05,acierS,rot=(0,s*90,0),n=20))
        T.append(box(0,-.335,1.84,.46,.02,.15,verre,bev=.012));REP['A_bouche']=tuple(Mw@Vector((0,-.35,1.915)));REP['A_boucheD']=tuple(Mw@Vector((.2,-.35,1.915)))
        T+=rivets([(sx*.36,-.33,1.84+k*.34) for sx in(-1,1) for k in(0,1)])
        T.append(tube([(.22,0,2.32),(.22,0,2.6)],.012,acier));T.append(boule(.22,0,2.63,.05,rougeP,n=16))
        for cote,s,(co,ma) in(('G',-1,((-.86,-.05,1.02),(-.84,-.3,.66))),('D',1,((.88,-.05,1.0),(1.22,-.25,1.02)))):
            ep=(s*.62,0,1.4);L=B[cote];REP['A_epaule'+cote]=tuple(Mw@Vector(ep));REP['A_main'+cote]=tuple(Mw@Vector(ma))
            L.append(boule(*ep,.17,acierS,n=24));L.append(tube([ep,co],.095,jauneP));L.append(boule(*co,.12,acierS,n=20));L.append(tube([co,ma],.08,jauneF));L.append(boule(*ma,.1,acierS,n=20))
            d=(Vector(ma)-Vector(co)).normalized()
            for q in(-1,1):
                o=Vector((0,q*.05,0)) if cote=='D' else Vector((q*.05,0,0))
                L.append(tube([tuple(Vector(ma)+o),tuple(Vector(ma)+d*.13+o*1.9),tuple(Vector(ma)+d*.22+o)],.026,acier))
            if cote=='D':                                                                # sa tasse en émail
                p=Vector(ma)+Vector((.13,-.03,.0));L.append(cyl(p.x,p.y,p.z-.09,.085,.17,email,n=28,bev=.01));L.append(cyl(p.x,p.y,p.z+.07,.073,.008,mat('huile','#2a1a08'),n=24,bev=0))
                L.append(tube([(p.x+.08,p.y,p.z+.04),(p.x+.15,p.y,p.z+.02),(p.x+.15,p.y,p.z-.05),(p.x+.08,p.y,p.z-.06)],.014,email));REP['A_tasse']=tuple(Mw@(p+Vector((0,0,.08))))
    return C,T,B
AC,AT,AB=boulon(-1.5,.15,14)

# ---------- Zip, le petit blanc ----------
def zip_(x,y,rot):
    C=[];T=[];B={'G':[],'D':[]}
    with at(x,y,rot):
        Mw=PILE[-1].copy()
        C.append(boule(0,0,.2,.2,caout,n=32));C.append(tour([(.0,.2),(.24,.2),(.3,.3),(.3,.34),(.0,.34)],0,0,0,acierS,n=40))      # la roue-boule et sa jupe
        C.append(tour([(0,.34),(.26,.34),(.36,.5),(.4,.75),(.37,1.0),(.27,1.14),(.13,1.2),(0,1.2)],0,0,0,blancP,n=56))            # le corps en œuf
        C.append(tour([(.385,.6),(.405,.63),(.405,.69),(.385,.72)],0,0,0,bleuP,n=56))
        C.append(cyl(0,-.375,.9,.085,.03,verre,rot=(90,0,0),n=28));REP['B_coeur']=tuple(Mw@Vector((0,-.41,.9)))
        C.append(cyl(0,0,1.18,.07,.1,acierS,n=20))
        REP['B_cou']=tuple(Mw@Vector((0,0,1.27)));REP['B_haut']=tuple(Mw@Vector((0,0,1.9)));REP['B_bas']=tuple(Mw@Vector((0,0,0)))
        T.append(boule(0,0,1.56,.33,blancP,ech=(1.12,.95,.9),n=48))                                                                # la tête
        T.append(boule(0,-.07,1.58,.3,verre,ech=(1.08,.9,.62),n=48))                                                               # la visière noire
        for s in(-1,1):
            REP['B_oeil'+('G' if s<0 else 'D')]=tuple(Mw@Vector((s*.13,-.345,1.62)));T.append(cyl(s*.375,0,1.56,.07,.04,bleuP,rot=(0,s*90,0),n=20))
        REP['B_bouche']=tuple(Mw@Vector((0,-.345,1.49)));REP['B_boucheD']=tuple(Mw@Vector((.12,-.33,1.49)))
        T.append(tube([(0,0,1.84),(0,0,2.02)],.008,acier));T.append(boule(0,0,2.04,.035,bleuP,n=14));REP['B_antenne']=tuple(Mw@Vector((0,0,2.04)))
        T.append(cyl(0,0,1.24,.09,.05,acierS,n=20))
        for cote,s,(co,ma) in(('G',-1,((-.56,-.1,.78),(-.6,-.3,.56))),('D',1,((.56,-.06,.8),(.64,-.26,.6)))):
            ep=(s*.38,0,.98);L=B[cote];REP['B_epaule'+cote]=tuple(Mw@Vector(ep));REP['B_main'+cote]=tuple(Mw@Vector(ma))
            L.append(boule(*ep,.075,bleuP,n=20));L.append(tube([ep,co,ma],.04,acier,rs=[1,1,.9]));L.append(boule(*co,.05,acierS,n=16));L.append(boule(*ma,.06,blancP,n=16))
            d=(Vector(ma)-Vector(co)).normalized()
            for q in(-1,1):L.append(tube([tuple(Vector(ma)+Vector((q*.03,0,0))),tuple(Vector(ma)+d*.1+Vector((q*.06,0,0))),tuple(Vector(ma)+d*.16+Vector((q*.025,0,0)))],.016,acier))
    return C,T,B
BC,BT,BB=zip_(1.45,.3,-16)
REP['sol_tete']=(2.55,-.75,.3)

# ---------- lumières ----------
ciel('#0a0d14',.35)
lampe(0,1.2,3.3,1500,'#ffcf8a',type='SPOT',cible=(0,.6,0)).data.spot_size=math.radians(118)      # la lampe d'atelier
lampe(-6,-3,4.2,900,'#7fa2ff',type='AREA',taille=4,cible=(-.5,.5,1.3))                          # la nuit, par les verrières
lampe(5,-4,2.2,420,'#9db6ff',type='AREA',taille=3,cible=(1,.3,1.2))
lampe(0,-7,2.5,260,'#ffe6c8',type='AREA',taille=7,cible=(0,0,1.4))
lampe(-4,3.2,1.6,60,'#ff9a50',r=.3);lampe(4.5,3.2,2.2,70,'#ffb070',r=.3)                        # reflets chauds sur le mur
cam=camera((0,-7.4,1.55),(0,0,1.5),lens=34);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=7.4;cam.data.dof.aperture_fstop=3.2

# ---------- rendus ----------
Pth=lambda n:os.path.join(SORTIE,n+'.png')
persos=AC+AT+AB['G']+AB['D']+BC+BT+BB['G']+BB['D']
if QUOI in('tout','fond'):
    rend_fond(Pth('fond'),W,H,persos,SPP,expo=EXPO)
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=()):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(Pth(nom),W,H,objs,S,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    for n,Cc,Tt,Bb,autre in(('A',AC,AT,AB,BC+BT+BB['G']+BB['D']),('B',BC,BT,BB,AC+AT+AB['G']+AB['D'])):
        # chaque pièce est rendue sans les autres pièces mobiles, pour pouvoir bouger à part
        calque(n+'_corps',Cc,sans=Tt+Bb['G']+Bb['D']+autre);calque(n+'_tete',Tt,sans=Bb['G']+Bb['D']+autre)
        calque(n+'_brasG',Bb['G'],sans=Cc+Tt+Bb['D']+autre);calque(n+'_brasD',Bb['D'],sans=Cc+Tt+Bb['G']+autre)
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
