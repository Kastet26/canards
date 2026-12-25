"""Film « Duel au soleil » : deux cactus face à face dans la grand-rue d'une ville du Far West, en fin d'après-midi.
   ECH=1 SPP=128 QUOI=tout|fond|calques [NOMS=a,b] python desert.py dossier_de_sortie"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=float(os.environ.get('EXPO',-.2))
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide();Rg=random.Random(3)
REP={};CALQUES={}

# ---------- matières ----------
sableM=mat('sableM','#c98f5c',ru=.95,bump=.5,bs=9,var=.18)
roche=mat('roche','#a4583a',ru=.9,bump=.8,bs=2.2,var=.3)
roche2=mat('roche2','#8a4a36',ru=.9,bump=.8,bs=3,var=.3)
caillou=mat('caillou','#9a7458',ru=.9,bump=.6,bs=30,var=.3)
vert=mat('vert','#557f3c',ru=.62,sss=.1,bump=.12,bs=50,var=.16)
vertB=mat('vertB','#4b7448',ru=.62,sss=.1,bump=.12,bs=50,var=.16)
epine=mat('epine','#d9cfa4',ru=.7)
blancO=mat('blancO','#f6f3ea',ru=.1,coat=1)
feutreB=mat('feutreB','#7a5a3c',ru=.9,sheen=.6,bump=.2,bs=160)
feutreN=mat('feutreN','#17161a',ru=.9,sheen=.6,bump=.2,bs=160)
cuir=mat('cuir','#4a2c1a',ru=.5,bump=.3,bs=120,var=.15)
orM=mat('orM','#d8a63a',ru=.25,me=1)
acierM=mat('acierM','#8e9298',ru=.3,me=1)
poil=mat('poil','#3a2414',ru=.9,sheen=.5,bump=.5,bs=200)
tissuR=mat('tissuR','#b3221f',ru=.9,sheen=.5,bump=.3,bs=120)
petale=mat('petale','#ff5fa2',ru=.5,sss=.3)
petaleJ=mat('petaleJ','#ffd23a',ru=.5,sss=.3)
planche=bois('planche','#7a5a42','#96745a',ru=.85,coat=0,ech=.8,axe=2)
planche2=bois('planche2','#5f4634','#735844',ru=.85,coat=0,ech=.8,axe=0)
peintS=mat('peintS','#e9dcc0',ru=.8,bump=.2,bs=60,var=.1)
rougeS=mat('rougeS','#8a2a1e',ru=.7,bump=.2,bs=60)
adobe=mat('adobe','#d9b48a',ru=.95,bump=.4,bs=14,var=.12)
tuile=mat('tuile','#a8523a',ru=.8,bump=.4,bs=40)
bronze=mat('bronze','#8a6a2a',ru=.35,me=1,bump=.1,bs=60)
sombre=mat('sombre','#120d0a',ru=.9)
mort=mat('mort','#6a5a4c',ru=.9,bump=.7,bs=30,var=.2)
plume=mat('plume','#2a221e',ru=.85,sheen=.6,bump=.5,bs=120)
peauV=mat('peauV','#c9584a',ru=.6,bump=.4,bs=160)
becM=mat('becM','#d9c9a0',ru=.4)
collier=mat('collier','#e9e4da',ru=.95,sheen=.8,bump=.6,bs=200)
locoN=mat('locoN','#1a1b1e',ru=.4,me=.6)
locoR=mat('locoR','#8a1f1a',ru=.45,me=.2)
wagonV=mat('wagonV','#3f5a3a',ru=.7,bump=.2,bs=40)
wagonJ=mat('wagonJ','#b98a2a',ru=.7,bump=.2,bs=40)
ronce=mat('ronce','#a88a5a',ru=.9)
herbe=mat('herbe','#b9a45a',ru=.9)

# ---------- le désert ----------
bpy.ops.mesh.primitive_grid_add(x_subdivisions=420,y_subdivisions=420,size=900,location=(0,300,0))
sol=bpy.context.object;sol.data.materials.append(sableM)
for p in sol.data.polygons:p.use_smooth=True
t=bpy.data.textures.new('dunes','CLOUDS');t.noise_scale=6;t.noise_depth=3
m=sol.modifiers.new('d','DISPLACE');m.texture=t;m.strength=.5;m.texture_coords='GLOBAL';m.mid_level=.5
def strates(nom,c1,c2):
    m=mat(nom,c1,ru=.95,bump=.6,bs=.12);t=m.node_tree;N=t.nodes;L=t.links;I=N['Principled BSDF'].inputs
    co=N.new('ShaderNodeTexCoord');w=N.new('ShaderNodeTexWave');w.wave_type='BANDS';w.bands_direction='Z';w.inputs['Scale'].default_value=.22;w.inputs['Distortion'].default_value=3;w.inputs['Detail'].default_value=3
    L.new(co.outputs['Object'],w.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);L.new(w.outputs['Fac'],r.inputs[0]);L.new(r.outputs[0],I['Base Color']);return m
LOIN=[strates('loin1','#b06a4a','#c98a62'),strates('loin2','#b98068','#cfa084'),strates('loin3','#c4988a','#d4b09c')]
ecaille=strates('ecaille','#c9a25a','#4a2e18');ecaille.node_tree.nodes['Wave Texture'].inputs['Scale'].default_value=9;ecaille.node_tree.nodes['Wave Texture'].bands_direction='DIAGONAL';ecaille.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.4
def butte(x,y,l,p,h,q=0,graine=0):
    """une mesa : un talus, une falaise, un sommet plat ; q = 0 proche … 2 très loin (plus pâle)"""
    o=tour([(l*.66,-2),(l*.52,h*.22),(l*.41,h*.3),(l*.39,h*.62),(l*.36,h*.66),(l*.345,h*.97),(l*.3,h),(0,h)],x,y,0,LOIN[q],n=72,ech=(1,p/l,1),rot=(0,0,graine*23))
    deforme(deforme(deforme(o,l*.2,l*.55,graine),l*.07,l*.2,graine+5),l*.02,l*.06,graine+9)
butte(-78,230,92,60,44,0,1);butte(-30,300,60,50,58,1,2);butte(52,260,36,30,46,1,3);butte(96,250,70,50,40,0,4);butte(150,330,90,60,50,2,5);butte(4,380,110,70,40,2,6);butte(-160,320,80,60,46,2,7)
for k in range(110):                                                                             # cailloux et touffes sèches
    x=Rg.uniform(-16,16);y=Rg.uniform(-6,15)
    if abs(abs(x)-2.3)<.9 and abs(y)<1:continue
    r=Rg.uniform(.04,.16);deforme(boule(x,y,.02,r,caillou,ech=(1,1.2,.6),n=10),r*.5,r)
for k in range(46):
    x=Rg.uniform(-15,15);y=Rg.uniform(-5,14)
    if abs(abs(x)-2.3)<1 and abs(y)<1.2:continue
    with at(x,y):
        for j in range(9):
            a=Rg.random()*2*PI;hh=Rg.uniform(.18,.42);tube([(0,0,0),(.05*math.cos(a),.05*math.sin(a),hh*.6),(.16*math.cos(a),.16*math.sin(a),hh)],.008,herbe,rs=[1,.8,.2])
# la voie ferrée et les poteaux du télégraphe, au loin
RAIL_Y=24
for s in(-.75,.75):box(0,RAIL_Y+s,.16,140,.08,.12,acierM,bev=0)
for k in range(-46,47):box(k*1.5,RAIL_Y,.05,.26,2.3,.12,planche2,bev=0)
for k in range(-6,7):
    with at(k*9+3,RAIL_Y+3.2):
        box(0,0,0,.2,.2,6.4,planche2,bev=.02);box(0,0,5.6,1.8,.14,.14,planche2,bev=.02)
for k in range(-6,6):tube([(k*9+3,RAIL_Y+3.2,5.75),(k*9+7.5,RAIL_Y+3.2,5.2),(k*9+12,RAIL_Y+3.2,5.75)],.02,sombre)

# ---------- le saloon, à gauche (un calque : le train passe derrière) ----------
SALOON=[]
with at(-9.6,9.5,18):
    a=SALOON.append
    a(box(0,0,0,7.4,5,4.6,planche,bev=.03));a(box(0,-2.5,4.6,7.8,.18,1.9,planche2,bev=.03))                      # la façade et son fronton
    a(box(0,-2.62,5.0,4.8,.06,1.0,peintS,bev=.02))
    bpy.ops.object.text_add(location=(0,0,0));t=bpy.context.object;t.data.body='SALOON';t.data.size=.82;t.data.extrude=.02;t.data.align_x='CENTER'
    t.matrix_world=PILE[-1]@Matrix.Translation((0,-2.68,5.2))@Matrix.Rotation(PI/2,4,'X');bpy.context.view_layer.objects.active=t;t.select_set(True);bpy.ops.object.convert(target='MESH');t.data.materials.append(rougeS);SALOON.append(t)
    a(box(0,-3.6,2.9,7.8,2.4,.1,planche2,bev=.02,rot=(-8,0,0)))                                                   # l'auvent
    for x in(-3.6,-1.2,1.2,3.6):a(box(x,-4.6,0,.16,.16,2.8,planche2,bev=.02))
    a(box(0,-3.6,0,7.8,2.4,.22,planche,bev=.02))                                                                  # le trottoir de planches
    a(box(0,-2.52,.22,1.5,.06,2.3,sombre,bev=0))                                                                  # l'entrée, sombre
    for s in(-1,1):a(box(s*.39,-2.6,.75,.7,.05,1.0,planche2,bev=.02))                                             # les portes battantes
    for x in(-2.5,2.5):
        a(box(x,-2.53,1.3,1.3,.06,1.5,mat('carreau','#2a2a30',ru=.15,coat=1),bev=0));a(box(x,-2.56,1.25,1.46,.05,.1,peintS,bev=.01));a(box(x,-2.56,2.8,1.46,.05,.1,peintS,bev=.01))
    for k in range(2):                                                                                            # deux tonneaux
        a(tour([(0,0),(.3,0),(.37,.3),(.37,.6),(.3,.9),(0,.9)],2.6+k*.8,-4.9+k*.2,.0,planche,n=32));
        for z in(.12,.78):a(tour([(.335,z),(.345,z),(.345,z+.05),(.335,z+.05)],2.6+k*.8,-4.9+k*.2,0,acierM,n=32))
# ---------- la chapelle et sa cloche, à droite ----------
CLOCHER=[];CLOCHE=[]
with at(17,34,-14):
    a=CLOCHER.append
    a(box(0,0,0,4.2,4.2,7.2,adobe,bev=.12));a(box(0,-.2,7.2,4.6,4.6,.3,adobe,bev=.08))
    for sx in(-1,1):
        for sy in(-1,1):a(box(sx*1.75,sy*1.75-.2,7.5,.7,.7,2.4,adobe,bev=.08))
    a(box(0,-.2,9.9,4.6,4.6,.35,adobe,bev=.08));a(tour([(3.1,10.25),(0,12.2),(0,10.25)],0,-.2,0,tuile,n=4,rot=(0,0,45)))
    a(box(0,-.2,12.1,.12,.12,1.3,planche2,bev=.02));a(box(0,-.2,12.9,.7,.12,.12,planche2,bev=.02))                # la croix
    a(box(0,-2.12,0,1.4,.1,2.6,planche2,bev=.03));a(box(0,-.2,9.6,3.2,.2,.2,planche2,bev=.03))                    # la porte, la poutre de la cloche
    CLOCHE.append(tour([(0,.0),(.1,.0),(.2,-.12),(.42,-.75),(.62,-1.0),(.66,-1.08),(.56,-1.08),(.36,-.72),(.12,-.14),(0,-.14)],0,-.2,9.5,bronze,n=40))
    CLOCHE.append(boule(0,-.2,8.4,.12,sombre,n=14))
    REP['cloche']=tuple(PILE[-1]@Vector((0,-.2,9.5)))
# ---------- l'arbre mort et le vautour ----------
VAUTOUR=[];ARBRE=[]
with at(1.3,7.5,10):
    ARBRE.append(tube([(0,0,-.2),(.08,0,1.2),(-.1,.05,2.4),(.12,0,3.4),(.3,0,4.3)],.17,mort,rs=[1.4,1.1,.9,.6,.2]))
    ARBRE.append(tube([(-.05,0,2.3),(-.7,0,2.75),(-1.5,.05,2.85),(-2.2,0,3.3)],.1,mort,rs=[1,.8,.6,.2]));ARBRE.append(tube([(.1,0,3.2),(.8,.1,3.7),(1.3,0,4.4)],.08,mort,rs=[1,.7,.2]))
    with at(-1.25,.02,0,2.9,1.6):
        Mv=PILE[-1].copy();v=VAUTOUR.append
        v(boule(0,0,.42,.3,plume,ech=(.85,1,1.25),rot=(0,-12,0)))                                                  # le corps, voûté
        for s in(-1,1):v(boule(.06,s*.2,.4,.3,plume,ech=(.5,.32,1.25),rot=(0,-16,0)))                              # les ailes repliées
        v(boule(-.1,0,.78,.17,collier,ech=(1,1,.6)))                                                               # la collerette
        v(tube([(-.1,0,.78),(-.26,0,.95),(-.4,0,.92)],.06,peauV,rs=[1.1,1,.9]));v(boule(-.46,0,.92,.1,peauV,ech=(1.2,.9,.9)))   # le cou nu, la tête
        v(tube([(-.54,0,.93),(-.68,0,.9),(-.7,0,.8)],.035,becM,rs=[1.2,1,.3]))
        for s in(-1,1):v(boule(-.48,s*.075,.96,.022,sombre,n=10));v(tube([(0,s*.1,.12),(0,s*.1,0),(-.1,s*.1,-.04)],.022,becM))
        REP['vautour']=tuple(Mv@Vector((0,0,0)));REP['vautour_bec']=tuple(Mv@Vector((-.72,0,.84)))

# ---------- les cactus ----------
def cotes(o,n=14,f=.075):
    """creuse des côtes le long d'un tronc tourné autour de Z"""
    for v in o.data.vertices:
        a=math.atan2(v.co.y,v.co.x);k=1+f*math.cos(n*a);v.co.x*=k;v.co.y*=k
    return o
def tronc(x,y,z,r,h,m,rot=(0,0,0),n=14):
    prof=[(0,0),(r*.9,0),(r,.1)]+[(r,h*i/8) for i in range(1,8)]+[(r*math.cos(i/8*PI/2),h-r+r*math.sin(i/8*PI/2)) for i in range(9)]
    L=[cotes(tour(prof,x,y,z,m,n=n*8,rot=rot),n)]
    # les épines, sur les crêtes
    for i in range(n):
        a=i/n*2*PI
        for j in range(int(h/.16)):
            zz=.12+j*.16
            if zz>h-r*.5:break
            p=Matrix.Translation((x,y,z))@Euler([math.radians(v) for v in rot]).to_matrix().to_4x4()@Vector((r*1.07*math.cos(a),r*1.07*math.sin(a),zz))
            L.append(boule(p.x,p.y,p.z,.012,epine,n=6))
    return L
from mathutils import Euler
def bras(cote,z,l,h,r,m):
    """un bras en L : il part sur le côté puis monte. Rend ses objets ; l'épaule est au bord du tronc."""
    return tronc(cote*.3,0,z,r,l+.1,m,rot=(0,cote*90,0),n=10)+[cotes(boule(cote*(.3+l),0,z,r*1.04,m,n=80),10)]+tronc(cote*(.3+l),0,z,r,h,m,n=10)
def chapeau(z,m,ruban_,bord=.62):
    L=[tour([(bord,.06),(bord*.98,.0),(.3,-.05),(.0,-.05),(.0,.0),(.3,.0),(.31,.3),(.27,.4),(.1,.36),(0,.33)],0,0,z,m,n=56,ech=(1,.92,1),sub=1)]
    L.append(tour([(.315,.0),(.325,.0),(.325,.09),(.315,.09)],0,0,z+.01,ruban_,n=56,ech=(1,.92,1)));return L
def oeil(x,z,r):
    return boule(x,-.36,z,r,blancO,ech=(1,.55,1.15),n=28)
def fleur(x,y,z,m):
    L=[boule(x,y,z+.03,.055,petaleJ,n=14)]
    for k in range(7):
        a=k/7*2*PI;L.append(boule(x+.1*math.cos(a),y+.1*math.sin(a),z+.02,.075,m,ech=(1,.62,.28),rot=(0,-22,math.degrees(a)),n=14))
    return L
def cactus(n,x,rot,m,hT,shérif):
    P={'corps':[],'chapeau':[],'brasG':[],'brasD':[],'fleur':[]}
    with at(x,0,rot):
        Mw=PILE[-1].copy()
        P['corps']+=tronc(0,0,0,.4,hT,m)
        zy=hT-.72                                                                                   # hauteur des yeux
        for s in(-1,1):
            P['corps'].append(oeil(s*.15,zy,.095));REP[n+'_oeil'+('G' if s<0 else 'D')]=tuple(Mw@Vector((s*.15,-.415,zy)))
        REP[n+'_oeilBord']=tuple(Mw@Vector((.15,-.41,zy+.105)));REP[n+'_bouche']=tuple(Mw@Vector((0,-.42,zy-.36)));REP[n+'_boucheD']=tuple(Mw@Vector((.16,-.4,zy-.36)))
        REP[n+'_haut']=tuple(Mw@Vector((0,0,hT)));REP[n+'_bas']=tuple(Mw@Vector((0,0,0)));REP[n+'_coeur']=tuple(Mw@Vector((0,-.4,hT*.5)))
        # la ceinture et l'étui
        P['corps'].append(tour([(.43,0),(.46,0),(.46,.13),(.43,.13)],0,0,1.05,cuir,n=56));P['corps'].append(box(0,-.47,1.065,.14,.03,.1,orM,bev=.01))
        P['corps'].append(box(.36,-.3,.74,.16,.08,.36,cuir,bev=.03,rot=(0,0,-35)))
        P['chapeau']+=chapeau(hT-.08,feutreB if shérif else feutreN,cuir if shérif else tissuR)
        REP[n+'_chapeau']=tuple(Mw@Vector((0,0,hT-.05)))
        if shérif:
            # l'étoile et la moustache
            e=forme([(.13*math.sin(k*PI/5)*(1 if k%2==0 else .45),.13*math.cos(k*PI/5)*(1 if k%2==0 else .45)) for k in range(10)],.025,orM,x=-.14,y=-.415,z=hT*.5+.25,bev=.006,rot=(90,0,0));P['corps'].append(e)
            for s in(-1,1):P['corps'].append(tube([(0,-.43,zy-.24),(s*.12,-.44,zy-.2),(s*.26,-.4,zy-.27),(s*.36,-.33,zy-.2)],.05,poil,rs=[1.1,1.2,.9,.15]))
            P['brasG']+=bras(-1,1.55,.5,1.2,.2,m);P['brasD']+=bras(1,1.95,.46,.7,.19,m)
            REP[n+'_epauleG']=tuple(Mw@Vector((-.38,0,1.55)));REP[n+'_epauleD']=tuple(Mw@Vector((.38,0,1.95)))
            P['fleur']+=fleur(-.8,-.02,1.55+1.2,petale);REP[n+'_fleur']=tuple(Mw@Vector((-.8,0,1.55+1.2)))
        else:
            # le foulard sur le nez, et le revolver au bout du bras
            P['corps'].append(tour([(.415,zy-.5),(.45,zy-.42),(.445,zy-.2),(.42,zy-.16)],0,0,0,tissuR,n=56))
            P['corps'].append(forme([(-.3,0),(.3,0),(0,-.42)],.02,tissuR,x=0,y=-.43,z=zy-.44,bev=.008,rot=(84,0,0)))
            P['brasG']+=bras(-1,1.7,.52,.55,.19,m);P['brasD']+=bras(1,1.35,.46,1.15,.2,m)
            REP[n+'_epauleG']=tuple(Mw@Vector((-.38,0,1.7)));REP[n+'_epauleD']=tuple(Mw@Vector((.38,0,1.35)))
            with at(-.82,-.02,0,1.7+.62):
                g=P['brasG'].append;g(cyl(0,0,0,.035,.5,acierM,rot=(0,-90,0),n=16));g(cyl(-.02,0,-.01,.07,.16,acierM,rot=(0,-90,0),n=16));g(box(.1,0,-.26,.1,.07,.28,cuir,bev=.03,rot=(0,18,0)))
                REP[n+'_canon']=tuple(PILE[-1]@Vector((-.54,0,.0)))
            P['fleur']+=fleur(.84,-.02,1.35+1.15,petale);REP[n+'_fleur']=tuple(Mw@Vector((.84,0,1.35+1.15)))
    return P
CA=cactus('A',-2.35,10,vert,3.15,True)
CB=cactus('B',2.35,-12,vertB,2.9,False)

# ---------- le serpent à sonnette, entre les deux ----------
SERPENT=[]
with at(.25,-1.3,8):
    s=SERPENT.append;Ms=PILE[-1].copy()
    for k in range(3):s(tour([(.3-.03*k+.085*math.cos(a/12*2*PI),.085+.15*k+.085*math.sin(a/12*2*PI)) for a in range(13)],0,0,0,ecaille,n=40))   # trois anneaux lovés
    s(tube([(.15,0,.42),(.05,-.02,.7),(-.16,-.03,.95),(-.05,-.04,1.25),(.14,-.05,1.38),(.3,-.06,1.34)],.07,ecaille,rs=[1.2,1.1,1,.95,1,1.1]))
    s(boule(.36,-.06,1.33,.09,ecaille,ech=(1.5,1,.7)))
    for q in(-1,1):s(boule(.4,-.06+q*.06,1.37,.02,sombre,n=10))
    s(tube([(-.3,0,.3),(-.42,0,.5),(-.4,0,.78)],.035,becM,rs=[1.3,1.1,.7]))                                                                       # la sonnette
    REP['serpent']=tuple(Ms@Vector((0,0,0)));REP['serpent_langue']=tuple(Ms@Vector((.5,-.06,1.32)));REP['serpent_sonnette']=tuple(Ms@Vector((-.4,0,.78)))
# ---------- le virevoltant ----------
BOULE=[]
with at(-.4,-2.6,0,.55):
    for k in range(70):
        a=Rg.random()*2*PI;b=math.acos(Rg.uniform(-1,1));p=Vector((math.sin(b)*math.cos(a),math.sin(b)*math.sin(a),math.cos(b)));q=p.cross(Vector((Rg.random(),Rg.random(),Rg.random()))).normalized()
        BOULE.append(tube([tuple(.5*(p*math.cos(u)+q*math.sin(u))*(1+.12*math.sin(u*5+k))) for u in(0,.5,1.0,1.5,2.0)],.012,ronce))
    REP['boule']=tuple(PILE[-1]@Vector((0,0,0)))
# ---------- le train, sur la voie ----------
TRAIN=[]
with at(-7.9,RAIL_Y,0,.3):
    a=TRAIN.append
    a(cyl(-3.4,0,1.7,.85,4.2,locoN,rot=(0,90,0),n=40));a(box(1.9,0,.9,2.2,2.2,2.6,locoR,bev=.05));a(box(1.9,0,3.5,2.6,2.5,.14,locoN,bev=.03))                 # la chaudière, la cabine
    a(tour([(.2,0),(.2,.9),(.42,1.5),(.42,1.6),(0,1.6)],-2.6,0,2.5,locoN,n=24));a(cyl(-1.2,0,2.5,.25,.4,orM,n=20));a(box(-.4,0,.6,7,2,.5,locoN,bev=.05))
    a(forme([(0,0),(1.3,0),(1.3,.9)],2.0,locoR,x=-5.2,y=1.0,z=.1,bev=.02,rot=(90,0,0)))                                                                       # le chasse-pierres
    for x in(-2.4,-.9,.6):a(cyl(x,-1.05,.85,.8,.16,locoR,rot=(90,0,0),n=32))
    a(cyl(2.3,-1.05,.55,.5,.16,locoR,rot=(90,0,0),n=24));a(cyl(-4,-1.05,.5,.45,.16,locoR,rot=(90,0,0),n=24))
    for k,(m_,l) in enumerate(((locoN,3.4),(wagonV,6.4),(wagonJ,6.4))):
        x0=3.4+sum((3.4,6.4,6.4)[:k])+.5*k+l/2
        a(box(x0,0,.75,l,2.2,2.3 if k else 1.5,m_,bev=.05))
        if k:
            a(box(x0,0,3.05,l+.3,2.5,.14,locoN,bev=.03))
            for j in range(4):a(box(x0-l/2+.9+j*1.5,-1.12,1.7,.8,.05,.8,mat('vitreT','#ffd89a',em=.6),bev=0))
        for sx in(-1,1):a(cyl(x0+sx*(l/2-.8),-1.05,.45,.42,.14,locoN,rot=(90,0,0),n=20))
    REP['train']=tuple(PILE[-1]@Vector((0,0,0)));REP['train_cheminee']=tuple(PILE[-1]@Vector((-2.6,0,4.2)));REP['train_avant']=tuple(PILE[-1]@Vector((-5.2,0,0)));REP['train_arriere']=tuple(PILE[-1]@Vector((21,0,0)))

# ---------- le ciel et la lumière ----------
w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;N=w.node_tree.nodes;Lk=w.node_tree.links;b=N['Background'];b.inputs[1].default_value=1.0
co=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');r=N.new('ShaderNodeValToRGB');Lk.new(co.outputs['Generated'],sp.inputs[0]);Lk.new(sp.outputs['Z'],r.inputs[0]);Lk.new(r.outputs[0],b.inputs[0])
E=r.color_ramp.elements;E[0].position=.0;E[0].color=lin('#ffd9a0');E[1].position=.45;E[1].color=lin('#3f7fc4');e=r.color_ramp.elements.new(.12);e.color=lin('#f4b98a');e=r.color_ramp.elements.new(.24);e.color=lin('#8fb4d9')
lampe(-30,-22,16,5.2,'#ffcf9a',type='SUN',taille=1.2,cible=(0,0,1.5))                                   # le soleil, bas, de face à gauche
lampe(0,-12,5,900,'#bcd4ff',type='AREA',taille=10,cible=(0,0,1.6))                                      # le ciel, en appoint
cam=camera((0,-10.4,1.4),(0,0,2.0),lens=34);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=10.4;cam.data.dof.aperture_fstop=5.6

# ---------- rendus ----------
Pth=lambda n:os.path.join(SORTIE,n+'.png')
CACTUS=[o for P in(CA,CB) for L_ in P.values() for o in L_]
MOBILES=CACTUS+SERPENT+BOULE+TRAIN+VAUTOUR+SALOON+CLOCHE+ARBRE
if QUOI in('tout','fond'):
    rend_fond(Pth('fond'),W,H,MOBILES,SPP,expo=EXPO,ombres=CA['corps']+CB['corps']+CA['brasG']+CA['brasD']+CB['brasG']+CB['brasD']+CA['chapeau']+CB['chapeau']+SALOON+ARBRE)
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=()):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(Pth(nom),W,H,objs,S,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    petits=SERPENT+BOULE+TRAIN+VAUTOUR
    calque('saloon',SALOON,sans=petits+CACTUS);calque('arbre',ARBRE,sans=petits+CACTUS);calque('cloche',CLOCHE,sans=petits+CACTUS)
    calque('train',TRAIN,sans=CACTUS+SERPENT+BOULE+VAUTOUR+SALOON+CLOCHE+ARBRE);calque('vautour',VAUTOUR,sans=CACTUS+SERPENT+BOULE+TRAIN)
    calque('serpent',SERPENT,sans=BOULE+TRAIN+CACTUS);calque('boule',BOULE,sans=SERPENT+TRAIN+CACTUS)
    for n,P,autre in(('A',CA,CB),('B',CB,CA)):
        tout=[o for L_ in P.values() for o in L_];aut=[o for L_ in autre.values() for o in L_]+petits
        for k,objs in P.items():calque(n+'_'+k,objs,sans=[o for o in tout if o not in objs and not(k!='corps' and o in P['corps'] and k=='chapeau')]+aut)
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
