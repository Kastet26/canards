"""Film « Panne dans l'espace » : deux astronautes devant la porte de leur station, la Terre en dessous.
   ECH=1 SPP=128 QUOI=tout|fond|calques [NOMS=a,b] python espace.py dossier_de_sortie"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=float(os.environ.get('EXPO',-.2))
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide();Rg=random.Random(11)
REP={};CALQUES={}

# ---------- matières ----------
def tissu(nom,col,ru=.78,bump=.35,bs=260):
    return mat(nom,col,ru=ru,sheen=.5,bump=bump,bs=bs)
blanc=tissu('blanc','#e9e7e1');gris=tissu('gris','#8d9199');rougeT=tissu('rougeT','#c6352b');bleuT=tissu('bleuT','#2f66c9')
coque=mat('coque','#d6d4cd',ru=.46,me=.2,bump=.1,bs=5,var=.1)
coque2=mat('coque2','#b9bbc0',ru=.38,me=.5,bump=.05,bs=30)
acier=mat('acier','#aeb3ba',ru=.28,me=1)
sombre=mat('sombre','#26282d',ru=.5,me=.7)
orF=mat('orF','#d9a23a',ru=.22,me=1,bump=.5,bs=45)
visiere=mat('visiere','#e8b04a',ru=.13,me=1,coat=1)
noir=mat('noir','#050507',ru=.35,coat=.6)
verre=mat('verre','#0b1420',ru=.05,coat=1,me=.3)
jaune=mat('jaune','#e8b62a',ru=.4,me=.2)
rougeM=mat('rougeM','#b8261e',ru=.35,me=.3)
panneau=mat('panneau','#122a66',ru=.18,me=.85,coat=.7)
vert=mat('vert','#7fd04a',ru=.45,sss=.3)
oeil=mat('oeil','#020204',ru=.03,coat=1)
chaud=mat('chaud','#ffb45a',em=2.2)
soucoupeM=mat('soucoupeM','#b9c2cc',ru=.16,me=1)
dome=mat('dome','#7df2ff',ru=.05,em=2.2,coat=1)
feu=mat('feu','#ffe680',em=14)
def terre():
    m=bpy.data.materials.new('terre');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];I=b.inputs
    co=N.new('ShaderNodeTexCoord')
    n1=N.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=.011;n1.inputs['Detail'].default_value=9;n1.inputs['Roughness'].default_value=.62;L.new(co.outputs['Object'],n1.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB');E=r.color_ramp.elements;E[0].position=.47;E[0].color=lin('#0a2a66');E[1].position=.52;E[1].color=lin('#12408a')
    for p,c in((.535,'#b9a777'),(.56,'#3f6b2c'),(.63,'#5d6a34'),(.72,'#8a7a55')):e=E.new(p);e.color=lin(c)
    L.new(n1.outputs[0],r.inputs[0])
    n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=.03;n2.inputs['Detail'].default_value=10;n2.inputs['Roughness'].default_value=.68;n2.inputs['Distortion'].default_value=1.6;L.new(co.outputs['Object'],n2.inputs['Vector'])
    c=N.new('ShaderNodeValToRGB');c.color_ramp.elements[0].position=.5;c.color_ramp.elements[1].position=.7;L.new(n2.outputs[0],c.inputs[0])
    mx=N.new('ShaderNodeMixRGB');L.new(c.outputs[0],mx.inputs[0]);L.new(r.outputs[0],mx.inputs[1]);mx.inputs[2].default_value=(1,1,1,1);L.new(mx.outputs[0],I['Base Color'])
    I['Roughness'].default_value=.55
    # le halo bleu de l'atmosphère, sur le bord
    lw=N.new('ShaderNodeLayerWeight');lw.inputs['Blend'].default_value=.12;I['Emission Color'].default_value=lin('#4f9dff');L.new(lw.outputs['Facing'],I['Emission Strength'])
    pw=N.new('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=3;L.new(lw.outputs['Facing'],pw.inputs[0])
    ml=N.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=2.6;L.new(pw.outputs[0],ml.inputs[0]);L.new(ml.outputs[0],I['Emission Strength'])
    return m

# ---------- la Terre et les étoiles ----------
T=boule(8.4,32.6,-306.4,300,None,n=160);T.data.materials.append(terre())
for i in range(240):
    az=math.radians(Rg.uniform(-34,34));el=math.radians(Rg.uniform(-9,19));d=150
    o=boule(d*math.sin(az)*math.cos(el),-7+d*math.cos(az)*math.cos(el),1.5+d*math.sin(el),Rg.choice([.03,.035,.04,.05,.06,.075,.1]),mat('etoile'+str(i%5),['#ffffff','#cfe0ff','#fff0d0','#ffffff','#bcd0ff'][i%5],em=[40,90,25,12,60][i%5]),n=6)

# ---------- la station ----------
YC,ZC,RC=3.0,2.0,1.7;PX0=-.35
X0,X1=-8,3.3
cyl(X0,YC,ZC,RC,X1-X0,coque,rot=(0,90,0),n=96,bev=.06)
for x in(-6.2,-4.4,-2.6,1.2,3.0):                                   # cerclages
    cyl(x,YC,ZC,RC+.035,.16,coque2,rot=(0,90,0),n=96,bev=.02)
cyl(X1,YC,ZC,.95,1.1,coque2,rot=(0,90,0),n=64,bev=.05);cyl(X1+1.1,YC,ZC,1.1,.18,acier,rot=(0,90,0),n=64,bev=.03)   # le sas d'amarrage
# le mât et les panneaux solaires, à droite
tube([(X1+.6,YC,ZC+.9),(X1+.6,YC+.4,ZC+3.2)],.07,acier)
tube([(X1+.6,YC,ZC-.9),(X1+.9,YC+.2,ZC-2.2)],.05,acier)
for k in range(4):
    with at(X1+1.25+k*.98,YC+.5,0):
        box(0,0,ZC+1.25,.9,.04,2.3,panneau,bev=.006,rot=(18,0,0));box(0,-.006,ZC+1.25,.92,.03,.03,acier,rot=(18,0,0))
tube([(X1+.6,YC+.4,ZC+2.4),(X1+4.6,YC+.55,ZC+2.4)],.035,acier)
def sur(x,ang,dr=0):
    """point de la coque : x le long, ang en degrés depuis la ligne de face (0 = face à nous, + vers le haut)"""
    a=math.radians(ang);return (x,YC-(RC+dr)*math.cos(a),ZC+(RC+dr)*math.sin(a))
# les joints des panneaux : de fins traits sombres, le long de la coque et autour
for ang in range(-78,90,19):
    tube([sur(X0,ang,.002),sur(X1,ang,.002)],.007,sombre)
for k in range(13):
    x=X0+.55+k*.9
    if abs(x-PX0)>.85:cyl(x,YC,ZC,RC+.004,.014,sombre,rot=(0,90,0),n=96,bev=0)
# le nom de la station
bpy.ops.object.text_add(location=(0,0,0));t=bpy.context.object;t.data.body='ORBITE 7';t.data.size=.27;t.data.extrude=.004;t.data.align_x='CENTER'
p=sur(.8,24,.004);t.matrix_world=Matrix.Translation(p)@Matrix.Rotation(math.radians(90-24),4,'X');bpy.context.view_layer.objects.active=t;t.select_set(True);bpy.ops.object.convert(target='MESH');t.data.materials.append(mat('lettres','#30343c',ru=.5))
# mains courantes dorées
for x0,x1,ang in((-4.2,-2.2,34),(-1.6,.9,-33),(.6,2.6,44),(-5.8,-4.6,-30)):
    p0=sur(x0,ang);p1=sur(x1,ang);q0=sur(x0+.06,ang,.13);q1=sur(x1-.06,ang,.13)
    tube([p0,q0,q1,p1],.022,jaune,res=3).data.splines[0].type='POLY'
# boîtiers, tuyaux et couvertures dorées
for x,ang,w,h in((-3.4,-8,.7,.5),(-5.2,12,.5,.8),(1.55,-22,.5,.36)):
    a=math.radians(ang);p=sur(x,ang,-.03);box(p[0],p[1],p[2]-h/2,w,.2,h,orF if w>.6 else coque2,bev=.03,rot=(-ang,0,0))
tube([sur(-7,20,.05),sur(-4,22,.05),sur(-1.9,31,.05)],.03,sombre);tube([sur(-2.4,-28,.05),sur(.2,-24,.05),sur(2.9,-12,.05)],.025,sombre)
for x in(-6.9,-5.9):                                                  # deux petits hublots éteints, au fond
    p=sur(x,4,.0);cyl(p[0],p[1]+.02,p[2],.26,.05,acier,rot=(90,0,0),n=40);cyl(p[0],p[1]-.012,p[2],.19,.03,verre,rot=(90,0,0),n=40)

# ---------- la porte ----------
PX=-.35;PR=.58
pf=sur(PX,0)
cyl(pf[0],pf[1]+.06,pf[2],PR+.13,.14,coque2,rot=(90,0,0),n=64,bev=.03)                    # l'encadrement (reste dans le décor)
for k in range(12):
    a=k/12*2*PI;boule(pf[0]+(PR+.065)*math.cos(a),pf[1]-.085,pf[2]+(PR+.065)*math.sin(a),.022,acier,n=10)
YP=pf[1]-.09
def porte(ouverte):
    O=[]
    M=Matrix.Translation((PX-PR,YP,ZC))@Matrix.Rotation(math.radians(-112 if ouverte else 0),4,'Z')@Matrix.Translation((PR,0,0))
    def m(o):o.matrix_world=M@o.matrix_basis;O.append(o);return o
    m(cyl(0,.04,0,PR,.08,coque,rot=(90,0,0),n=64,bev=.02))
    m(cyl(0,-.045,0,.27,.03,acier,rot=(90,0,0),n=48));m(cyl(0,-.06,0,.2,.03,verre,rot=(90,0,0),n=48))
    for k in range(3):
        a=k/3*2*PI+.5;m(tube([(.3*math.cos(a),-.05,.3*math.sin(a)),(.52*math.cos(a),-.05,.52*math.sin(a))],.02,acier))
    m(tube([(.36,-.04,-.26),(.36,-.14,-.26),(.36,-.14,-.02),(.36,-.04,-.02)],.02,rougeM,res=3)).data.splines[0].type='POLY'
    for z in(-.3,.3):m(box(-PR-.02,0,z-.06,.12,.07,.12,acier,bev=.01))
    return O
FERMEE=porte(False);OUVERTE=porte(True)
REP['hublot']=(PX,YP-.07,ZC);REP['hublot_bord']=(PX+.2,YP-.07,ZC);REP['porte']=(PX,YP,ZC);REP['porte_bord']=(PX+PR,YP,ZC)
# l'intérieur, vu par la porte ouverte : une lumière chaude
paroi=mat('paroi','#c9c2b4',ru=.6,bump=.1,bs=20)
TROU=[tour([(PR,0),(PR,1.5),(0,1.5)],PX,YP+.02,ZC,paroi,n=64,rot=(-90,0,0))]
for k in range(3):TROU.append(tour([(PR-.06,0),(PR,0),(PR,.05),(PR-.06,.05),(PR-.06,0)],PX,YP+.4+k*.4,ZC,coque2,n=64,rot=(-90,0,0)))
TROU.append(box(PX,YP+1.49,ZC-.3,.5,.04,.62,sombre,bev=.05));TROU.append(box(PX-.36,YP+1.47,ZC+.12,.16,.03,.11,mat('ecranV','#6dffb0',em=4),bev=.01));TROU.append(box(PX+.36,YP+1.47,ZC+.05,.16,.03,.2,mat('ecranB','#7fd8ff',em=4),bev=.01))
LT=lampe(PX+.1,YP+.75,ZC+.3,0,'#ffbf70',r=.12)
def extraterrestre(x,y,z,s=1,salut=False):
    O=[]
    with at(x,y,0,z,s):
        O.append(boule(0,0,.62,.2,vert,ech=(1.05,.9,1.18)));O.append(boule(0,0,.5,.13,vert,ech=(1,.9,1.1)))      # la tête, en poire
        for q in(-1,1):O.append(boule(q*.085,-.15,.63,.07,oeil,ech=(.85,.5,1.25),rot=(0,q*-24,0),n=24))
        O.append(tube([(-.035,-.125,.47),(0,-.135,.46),(.035,-.125,.47)],.006,oeil))
        O.append(cyl(0,0,.32,.035,.12,vert,n=16));O.append(boule(0,0,.2,.13,vert,ech=(1,.8,1.35)))
        for q in(-1,1):
            if salut and q>0:O.append(tube([(q*.1,0,.28),(q*.24,-.04,.36),(q*.3,-.06,.56)],.022,vert));O.append(boule(q*.3,-.06,.6,.045,vert,ech=(1,.6,1.2),n=16))
            else:O.append(tube([(q*.1,0,.28),(q*.2,-.03,.16),(q*.19,-.08,.04)],.022,vert));O.append(boule(q*.19,-.08,.02,.04,vert,n=16))
            O.append(tube([(q*.06,0,.1),(q*.07,0,-.14)],.03,vert));O.append(boule(q*.07,-.03,-.16,.05,vert,ech=(1,1.5,.6),n=16))
    return O
ALIEN_H=extraterrestre(PX+.02,YP+.22,ZC-.6*.58+.0,.58)           # derrière le hublot : on ne voit que sa tête
ALIEN_P=extraterrestre(PX+.1,YP-.12,ZC-.36,.9,salut=True)        # dans l'encadrement, il fait coucou
lampe(PX,YP+.5,ZC+.1,60,'#ffc070',r=.3)                          # la lumière de l'intérieur (enfermée dans la coque)
LP=lampe(PX,YP-.5,ZC+.5,0,'#ffc070',r=.25)                       # allumée seulement pour la porte ouverte
# les voyants (allumés par l'écran)
for nom,x,ang,col in(('balise',-2.55,33,'#dfe6ea'),('alarme',-1.25,26,'#7a1d18')):
    p=sur(x,ang);cyl(p[0],p[1],p[2],.085,.05,sombre,rot=(90-ang,0,0),n=24);q=sur(x,ang,.05);boule(*q,.07,mat('v'+nom,col,ru=.15,coat=1,trans=.3),n=24);REP[nom]=q
# la vanne sur laquelle tape le mécano
vx=2.92;p=sur(vx,7,-.02);VAN=[box(p[0],p[1],p[2]-.2,.42,.22,.4,orF,bev=.03,rot=(-7,0,0))]
q=sur(vx,7,.12);cyl(q[0],q[1]+.03,q[2],.1,.05,rougeM,rot=(90,0,0),n=24);tube([sur(vx-.21,7,.06),sur(vx-.6,2,.05),sur(vx-1.2,-9,.05)],.035,acier);REP['vanne']=(q[0],q[1]-.03,q[2])

# ---------- les astronautes ----------
def astronaute(nom,x,y,z,rot,coul,pose_g,pose_d,jambes,cle=False):
    """rend (corps, bras gauche, bras droit) ; gauche et droite comme on les voit à l'écran"""
    C=[];B={'G':[],'D':[]}
    with at(x,y,rot,z):
        Mw=PILE[-1].copy()
        C.append(boule(0,0,1.22,.33,blanc,ech=(1.08,.82,1.22)));C.append(boule(0,.02,.93,.3,blanc,ech=(1.05,.8,.75)))            # le buste et le bassin
        C.append(box(0,.27,.86,.62,.26,.84,blanc,bev=.07));C.append(box(0,.33,1.62,.4,.12,.1,coul,bev=.03))                      # le sac à dos
        C.append(box(0,-.29,1.14,.3,.1,.2,gris,bev=.025))                                                                        # le boîtier de poitrine
        for k,c in enumerate(('#dd3333','#33aa66','#ffcc33')):C.append(boule(-.09+k*.09,-.345,1.29,.016,mat('bt'+c,c,ru=.3),n=10))
        C.append(tube([(-.1,-.3,1.16),(-.3,-.26,1.05),(-.3,.12,1.0)],.02,sombre))
        C.append(cyl(0,0,1.5,.21,.07,acier,n=40));C.append(boule(0,0,1.78,.27,blanc,n=48))                                       # le col et le casque
        C.append(boule(0,-.085,1.785,.222,visiere,ech=(1,1,.93),n=48))                                                           # la visière dorée
        bpy.ops.mesh.primitive_torus_add(major_radius=.272,minor_radius=.018,major_segments=48,location=(0,0,0));o=bpy.context.object
        o.matrix_basis=Matrix.Translation((0,.03,1.78))@Matrix.Rotation(PI/2,4,'Y');o.matrix_world=Mw@o.matrix_basis;o.data.materials.append(coul)
        for p in o.data.polygons:p.use_smooth=True
        C.append(o)
        for q in(-1,1):C.append(boule(q*.27,.02,1.78,.06,gris,ech=(.5,1,1),n=20))
        for q,(g,pd) in zip((-1,1),jambes):                                                                                      # les jambes
            h=(q*.16,0,.9);C.append(tube([h,g,pd],.128,blanc,rs=[1.1,1,.9]));C.append(boule(*g,.135,blanc,n=24));a=Vector(h);b=Vector(g);C.append(tube([tuple(a+(b-a)*.5),tuple(a+(b-a)*.68)],.142,coul))
            C.append(boule(pd[0],pd[1]-.08,pd[2]-.08,.14,gris,ech=(.95,1.6,.8),n=24));C.append(cyl(pd[0],pd[1],pd[2]-.02,.125,.06,acier,n=24))
        REP[nom+'_haut']=tuple(Mw@Vector((0,0,2.05)));REP[nom+'_bas']=tuple(Mw@Vector((0,0,.05)));REP[nom+'_casque']=tuple(Mw@Vector((0,-.3,1.785)))
        REP[nom+'_poitrine']=tuple(Mw@Vector((0,-.345,1.2)));REP[nom+'_sac']=tuple(Mw@Vector((0,.3,1.0)))
        for cote,q,(co,ma) in(('G',-1,pose_g),('D',1,pose_d)):
            ep=(q*.37,0,1.4);L=B[cote];REP[nom+'_epaule'+cote]=tuple(Mw@Vector(ep));REP[nom+'_main'+cote]=tuple(Mw@Vector(ma))
            L.append(boule(*ep,.15,blanc,n=24));L.append(tube([ep,co,ma],.105,blanc,rs=[1.1,1,.9]));L.append(boule(*co,.115,blanc,n=24));a=Vector(ep);b=Vector(co);L.append(tube([tuple(a+(b-a)*.5),tuple(a+(b-a)*.72)],.124,coul))
            L.append(boule(*ma,.115,gris,ech=(1,1,1.1),n=24));L.append(cyl(ma[0]-(ma[0]-co[0])*.25,ma[1]-(ma[1]-co[1])*.25,ma[2]-(ma[2]-co[2])*.25-.03,.118,.06,acier,n=24))
            if cle and cote=='D':
                a=Vector(ma)+Vector((-.06,-.09,-.12));b=Vector(ma)+Vector((.16,-.09,.42));d=(b-a).normalized();L.append(tube([tuple(a),tuple(b)],.024,acier))
                for s in(-1,1):
                    n_=Vector((d.z,0,-d.x))*s*.05;L.append(tube([tuple(b+n_*.6),tuple(b+n_+d*.09)],.022,acier))
                L.append(boule(*b,.05,acier,n=16));REP[nom+'_cle']=tuple(Mw@(b+d*.07))
    return C,B
CC,CB=astronaute('C',-1.8,.25,.36,10,rougeT,((-.56,-.1,1.12),(-.62,-.3,.86)),((.6,-.12,1.2),(.8,-.32,1.42)),(((-.2,-.1,.5),(-.25,.1,.08)),((.2,-.14,.5),(.2,.02,.07))))
MC,MB=astronaute('M',1.45,.2,.3,-12,bleuT,((-.58,-.14,1.14),(-.56,-.36,.9)),((.56,-.1,1.3),(.72,-.24,1.5)),(((-.21,-.08,.5),(-.27,.14,.09)),((.2,-.16,.52),(.24,.0,.08))),cle=True)

# ---------- la soucoupe ----------
SOUC=[]
with at(0,.9,0,2.2):
    SOUC.append(tour([(0,-.14),(.3,-.14),(.62,-.07),(.98,-.012),(1.0,0),(.98,.012),(.6,.07),(.34,.1),(0,.1)],0,0,0,soucoupeM,n=72))
    SOUC.append(boule(0,0,.1,.33,dome,ech=(1,1,.72),n=40))
    for k in range(10):
        a=k/10*2*PI;SOUC.append(boule(.72*math.cos(a),.72*math.sin(a),-.052,.045,feu,n=12))
    SOUC.append(cyl(0,0,-.2,.2,.06,mat('souc2','#59616b',ru=.3,me=1),n=32))
for o in SOUC:o.rotation_euler.x+=math.radians(-12)
REP['soucoupe']=(0,.9,2.2)

# ---------- lumières ----------
ciel('#000000',0)
lampe(-11,-6,9,5.2,'#fff4e2',type='SUN',taille=1.2,cible=(0,1,1.5))                       # le soleil, haut à gauche
lampe(2,-3,-6,900,'#5f9bff',type='AREA',taille=9,cible=(0,1,1.6))                         # la clarté de la Terre, par-dessous
lampe(1,-9,2.5,110,'#cdd8ff',type='AREA',taille=7,cible=(0,0,1.6))
rf=lampe(0,-10,4.5,1500,'#fff0d8',type='AREA',taille=18,cible=(0,0,1.6));rf.visible_diffuse=False                # un grand reflet clair dans les visières                        # un peu de face, pour lire les ombres
cam=camera((0,-7,1.5),(0,0,1.62),lens=36);cam.data.clip_end=2000;cam.data.dof.use_dof=False

# ---------- rendus ----------
Pth=lambda n:os.path.join(SORTIE,n+'.png')
persos=CC+CB['G']+CB['D']+MC+MB['G']+MB['D']
jamais=OUVERTE+TROU+ALIEN_H+ALIEN_P+SOUC
mobiles=persos+jamais
if QUOI in('tout','fond'):
    rend_fond(Pth('fond'),W,H,mobiles,SPP,expo=EXPO)
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=jamais,spp=S):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(Pth(nom),W,H,objs,spp,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    for n,Cc,Bb,autre in(('C',CC,CB,MC+MB['G']+MB['D']),('M',MC,MB,CC+CB['G']+CB['D'])):
        calque(n+'_corps',Cc,sans=jamais+Bb['G']+Bb['D']+autre);calque(n+'_brasG',Bb['G'],sans=jamais+Cc+Bb['D']+autre);calque(n+'_brasD',Bb['D'],sans=jamais+Cc+Bb['G']+autre)
    calque('soucoupe',SOUC,sans=[o for o in jamais if o not in SOUC]+persos)
    calque('alien_hublot',ALIEN_H,sans=[o for o in jamais if o not in ALIEN_H]+persos+FERMEE)
    LP.data.energy=70;LT.data.energy=24
    calque('porte_ouverte',OUVERTE+TROU+ALIEN_P,sans=[o for o in jamais if o not in OUVERTE+TROU+ALIEN_P]+persos+FERMEE)
    LP.data.energy=0;LT.data.energy=0
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
