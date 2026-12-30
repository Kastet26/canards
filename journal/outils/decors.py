"""Les décors des grandes rubriques, affichés sur le mur d'images (Blender en module Python, Cycles) : la rue du micro-trottoir, le stade du match,
   l'arène du débat, le cabinet de l'expert.   python decors.py rue|stade|debat|cabinet sortie.webp   (SPP=96 ECH=1)"""
import sys,os,math
from kit import *
from PIL import Image
QUI,OUT=sys.argv[1:3];SPP=int(os.environ.get('SPP',96));ECH=float(os.environ.get('ECH',1));W,H=int(1400*ECH),int(684*ECH)
vide();U=R.uniform
def spot(x,y,z,w,cible,angle=30,doux=.5,r=.12,col='#ffffff'):
    o=lampe(x,y,z,w,col,r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
def flou(cam,d,f):cam.data.dof.use_dof=True;cam.data.dof.focus_distance=d;cam.data.dof.aperture_fstop=f
def rue():
    """une rue commerçante au crépuscule, pavés mouillés, vitrines allumées, guirlandes ; au premier plan, le micro de la chaîne"""
    pav=mat('pave','#3b3d44',.22,bump=.5,bs=5,var=.35);tro=mat('trottoir','#77747a',.45,bump=.2,bs=14,var=.15);plan(0,20,0,7,70,pav);bord=mat('bord','#9a979c',.5)
    F=['#c9a184','#b8b0a0','#a9583f','#d5c39a','#8f9aa5','#c7b7a6','#7d5a4a'];ver=mat('vitre','#1b2434',.05,me=.3);cad=mat('cadre','#efe9dc',.5);bal=mat('fer','#1a1b20',.4,me=.8);toit=mat('zinc','#5b6470',.4,me=.6)
    for s in(-1,1):
        box(s*4.6,20,0,2.3,70,.14,tro,.02);box(s*3.47,20,0,.12,70,.16,bord,.02);y=1.5
        for k in range(9):
            l=U(4.2,6);h=U(8,11.5);x=s*9.2;f=mat('fac%d'%(k*2+(s>0)),F[(k*3+(s>0)*2)%7],.8,bump=.15,bs=30,var=.1);box(x,y+l/2,0,7,l-.02,h,f,.02);box(x,y+l/2,h,7.4,l,.25,cad,.03);box(x,y+l/2,h+.25,6.4,l-.3,1.3,toit,.4)
            n=3;fx=s*5.7
            for e in range(int((h-3.6)/2.5)+1):
                for i in range(n):
                    yy=y+l*(i+.5)/n;zz=3.7+e*2.5
                    if zz+1.6>h:continue
                    al=R.random()<.42;m=mat('fen%d'%R.randrange(4),['#ffc67a','#ffb35c','#ffe0ac','#ffd08a'][R.randrange(4)],.5,em=U(2.2,4)) if al else ver
                    box(fx,yy,zz,.1,.95,1.6,cad,.02);box(fx-s*.04,yy,zz+.08,.1,.76,1.44,m,.005);box(fx-s*.08,yy,zz+.08,.06,.05,1.44,cad,.005);box(fx-s*.14,yy,zz-.02,.24,1.05,.06,cad,.01)
                    for q in range(7):box(fx-s*.24,yy-.48+q*.16,zz,.02,.02,.5,bal,.004)
                    box(fx-s*.24,yy,zz+.5,.04,1.06,.04,bal,.01)
            c=['#ffcf8c','#fff0d2','#ffb870','#ffe3b0'][k%4];dev=['#7a1f24','#1f4a3a','#23365e','#6b3b1d','#40204d'][(k+(s>0)*2)%5]
            box(fx,y+l/2,.5,.12,l-1,2.2,mat('vit%d'%(k%4),c,.4,em=5),.01);box(fx-s*.06,y+l/2,2.75,.24,l-.5,.55,mat(dev,dev,.35,coat=.5),.02);box(fx-s*.06,y+l/2,.0,.2,l-.5,.5,mat(dev,dev,.35),.02)
            for i in range(5):box(fx-s*.08,y+.5+(l-1)*i/4,.5,.14,.09,2.3,mat(dev,dev,.35),.01)
            for i in range(int((l-.6)/.4)):box(fx-s*.62,y+.5+i*.4,2.62,1.2,.4,.03,mat('st'+dev,dev,.8) if i%2 else mat('blc','#efe8da',.8),.004,(0,s*18,0))
            lampe(fx-s*.9,y+l/2,1.9,55,c,.5);y+=l
        for k in range(5):
            y=4+k*8;cyl(s*3.9,y,0,.05,4,bal,.035);boule(s*3.9,y,4.15,.2,mat('glob','#ffe2b0',.3,em=14));lampe(s*3.9,y,4.15,160,'#ffd49a',.2)
    for k in range(9):
        y=5+k*4;z=6.2
        for i in range(25):
            t=i/24;x=-5.6+11.2*t;boule(x,y,z-1.3*math.sin(PI*t),.055,mat('amp%d'%(i%2),['#ffd58a','#ffe9c4'][i%2],.3,em=26),n=10)
    G=[mat('mant%d'%i,c,.85) for i,c in enumerate(['#2a2f45','#6e2a2d','#4d4a38','#223b3a','#7d6a55'])];peau=mat('peau','#c98f6b',.55,sss=.2)
    for k in range(13):
        x=U(-4.6,4.6);y=U(9,28);m=G[k%5];cyl(x,y,.75,.2,.75,m,.16,n=16);boule(x,y,1.66,.13,peau,n=16)
        for q in(-1,1):cyl(x+q*.08,y+q*.1,0,.07,.8,mat('jean','#1b2338',.8),n=12)
    ciel('#33406e',.55);lampe(0,60,12,2600,'#ff9a5a',type='AREA',taille=14,cible=(0,0,2))
    # le micro de la chaîne, tendu
    PILE.append(Matrix.Translation((1.12,-.2,1.05))@Matrix.Rotation(math.radians(-24),4,'Y')@Matrix.Rotation(math.radians(-8),4,'X'));boule(0,0,.34,.075,mat('mousse','#15161c',.95,bump=1,bs=160),(1,1,1.15));cyl(0,0,-.25,.028,.55,mat('manche','#1a1b20',.35),.036)
    PILE.append(PILE[-1]@Matrix.Rotation(math.radians(38),4,'Z'));box(0,0,.12,.13,.13,.11,mat('cube','#d92525',.3,coat=.6),.014);PILE.pop();PILE.pop()
    lampe(-1.2,-2.6,2.2,70,'#dfe8ff',type='AREA',taille=1.2,cible=(1.1,-.2,1.2));flou(camera((0,-3.1,1.5),(0,14,2.35),30),3.0,1.1);return -.1
def stade():
    """la pelouse d'un stade la nuit, au ras du sol : ligne blanche, tribunes pleines, projecteurs"""
    def pel(N,L,b,co):
        s=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Object'],s.inputs[0]);m=N.new('ShaderNodeMath');m.operation='PINGPONG';m.inputs[1].default_value=2.6;L.new(s.outputs[1],m.inputs[0]);g=N.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=1.3;L.new(m.outputs[0],g.inputs[0])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin('#1f5a22');r.color_ramp.elements[1].color=lin('#2f7a2c');L.new(g.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=60;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=1;u.inputs['Distance'].default_value=.05;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    P=mat('pelouse','#2a6a2a',.8,tex=pel);plan(0,25,0,120,70,P);bl=mat('craie','#f2f5f0',.8)
    # des brins d'herbe au premier plan
    V=[];Fc=[]
    for i in range(52000):
        y=1.2+U(0,1)**1.7*11;x=U(-1,1)*(1+y*.95);h=U(.025,.055);a=U(0,PI);d=.0035+y*.0006;dx,dy=math.cos(a)*d,math.sin(a)*d;k=len(V);V+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+U(-.02,.02),y+U(-.02,.02),h)];Fc.append((k,k+1,k+2))
    pose(objet('brins',V,Fc),P,0,False)
    for x in(-5,-2.5,0,2.5,5):box(x,20,.004,.09,42,.02,bl,.002)
    box(0,6.4,.004,60,.12,.022,bl,.002);bet=mat('beton','#4b515e',.8);C=[mat('pub%d'%i,c,.75) for i,c in enumerate(['#d23b35','#e9e3d2','#2c5fc4','#e6b52f','#2b2f3c','#5aa9e0','#d5713a','#3a9c5b'])]
    import bmesh
    for i,c in enumerate(['#1c3fae','#d92525','#1c3fae','#d92525','#1c3fae','#d92525']):box(-30+i*12,38.6,0,11.8,.2,1,mat('pan'+c,c,.4,em=1.6),.02)
    # les tribunes : gradins et foule (une sphère et un buste par personne, fondus en quelques maillages)
    M=[([],[]) for _ in C]
    def bloc(L,x,y,z,a,b,c):
        V,F=L;k=len(V);V+=[(x+i*a,y+j*b,z+q*c) for q in(0,1) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))];F+=[(k+3,k+2,k+1,k),(k+4,k+5,k+6,k+7)]+[(k+i,k+(i+1)%4,k+(i+1)%4+4,k+i+4) for i in range(4)]
    for r in range(26):
        y=40+r*.85;z=1.2+r*.52;box(0,y,z-.5,96,.9,.5,bet,.01)
        for i in range(150):
            if R.random()<.93:x=-48+i*.64+U(-.08,.08);q=R.randrange(8);e=.25 if R.random()<.2 else 0;bloc(M[q],x,y,z,.2,.13,.62+e);bloc(M[(q+3)%8 if R.random()<.2 else 4],x,y,z+.64+e,.1,.1,.22)
    for (V,F),m in zip(M,C):pose(objet('foule',V,F),m,0,False)
    box(0,66,16,110,12,.6,mat('toit','#1b2130',.5,me=.6),.05,(8,0,0));pr=mat('projo','#f4f8ff',.3,em=90)
    for s in(-1,0,1):
        for i in range(7):
            for j in range(3):cyl(s*21-3+i*1,59.5,15.8+j*.75,.27,.1,pr,rot=(90,0,0),n=16)
    for s in(-1,1):spot(s*30,58,24,60000,(0,14,0),50,.7,1,'#e8f0ff');spot(s*26,-8,20,26000,(0,30,2),70,.8,1,'#dfe8ff')
    ciel('#0a1430',.35);S=bpy.context.scene;flou(camera((0,-.6,.42),(0,20,3.1),30),4.5,.55);return .5
def debat():
    """deux pupitres face à face, un camp bleu, un camp rouge, faisceaux dans la brume, public de dos"""
    sol=mat('sol','#0b0d15',.09,coat=1);plan(0,0,0,40,40,sol);noir=mat('noir','#0d0f16',.4);bl=mat('laque','#e9ecf4',.2,coat=1);ac=mat('acier','#8a93a5',.3,me=1)
    T=[('#2f6bff',-1),('#ff2e2e',1)]
    for c,s in T:
        n=mat('neon'+c,c,.3,em=22);d=mat('dalle'+c,c,.4,em=1.3)
        with at(s*2.55,1.2,s*-20):
            cyl(0,0,0,1.15,.12,noir,n=64);tube([(1.17*math.cos(a/40*2*PI),1.17*math.sin(a/40*2*PI),.12) for a in range(40)],.018,n,True)
            forme([(-.42,-.2),(.42,-.2),(.52,.24),(-.52,.24)],1.02,bl,z=.12,bev=.05);box(0,-.02,1.12,1.16,.62,.05,noir,.02,(8,0,0));box(0,-.215,.3,.62,.02,.62,d,.01)
            tube([(.2,0,1.15),(.2,-.04,1.36),(.17,-.0,1.48)],.009,ac);cyl(.165,0,1.46,.022,.09,noir,n=14,rot=(-28,0,0));cyl(-.3,.06,1.17,.032,.11,mat('eau','#cfe6f5',.03,trans=1),n=20)
        for i in range(6):
            box(s*(1.2+i*1.02),5.2+i*.12,0,.94,.12,4.6-.15*i,noir,.02);box(s*(1.2+i*1.02),5.12+i*.12,.25,.05,.04,4.1-.15*i,n,.01);box(s*(1.62+i*1.02),5.12+i*.12,.25,.02,.03,4.1-.15*i,mat('neon2'+c,c,.3,em=7),.004)
        for i in range(4):spot(s*(1.5+i*1.5),4.6,5.6,2600,(s*(2.2+i*.35),.6,0),17,.5,.05,c)
        spot(s*2.4,-4.5,5.2,1500,(s*2.55,1.2,1),24,.8,.3,'#fff2e0');lampe(s*7,1,2.5,500,c,type='AREA',taille=3,cible=(s*2.5,1.2,.8))
    ecl=mat('eclair','#fff3c4',.3,em=30);forme([(.1,1.6),(-.42,.42),(-.04,.42),(-.2,-.62),(.44,.72),(.06,.72),(.34,1.6)],.08,ecl,0,4.9,2.1,.01,(90,0,0))
    pub=mat('public','#05060a',.9)
    for i in range(17):x=-6.4+i*.8+U(-.1,.1);z=U(-.05,.08);boule(x,-3.2+U(-.1,.1),.96+z,.145,pub,(1,1,1.18),n=20);boule(x,-3.2,.48+z,.3,pub,(1,.6,1.05),n=20)
    b=box(0,3,0,30,22,8,None,0);v=bpy.data.materials.new('brume');v.use_nodes=True;N=v.node_tree.nodes;N.remove(N['Principled BSDF']);q=N.new('ShaderNodeVolumeScatter');q.inputs['Density'].default_value=.028;q.inputs['Anisotropy'].default_value=.45;v.node_tree.links.new(q.outputs[0],N['Material Output'].inputs['Volume']);b.data.materials.append(v)
    ciel('#060a1c',.1);camera((0,-7.6,1.75),(0,2,1.95),34);return .5
def cabinet():
    """le cabinet d'un grand savant : bibliothèque, lampe verte, deux fauteuils, un globe, des objets très sérieux"""
    bo=bois('bois','#2b140a','#5a2f16',.35,.5);bs=bois('sol','#3a2010','#6d4322',.3,.5,.6,1);plan(0,0,0,12,10,bs);tap=mat('tapis','#5b1a20',.95,sheen=.6,bump=.4,bs=120,var=.2);box(0,-.3,0,4.6,2.8,.02,tap,.01);box(0,-.3,.004,4.2,2.4,.02,mat('tapis2','#8a2f2c',.95,sheen=.6,bump=.4,bs=120),.01)
    Y=2.3;D=[mat('liv%d'%i,c,.6,bump=.1) for i,c in enumerate(['#5c1a1a','#1d3a2c','#20304f','#6b4a1e','#3a2a22','#7a6a4a','#46213f','#8a3b1f','#b59a63'])];dor=mat('dore','#c79a4b',.3,me=1)
    box(0,Y+.4,0,9.6,.05,3.7,bo,.01)
    for i in range(7):box(-4.8+i*1.6,Y+.18,0,.09,.46,3.7,bo,.012)
    for z in(.0,.55,1.1,1.65,2.2,2.75,3.3,3.68):box(0,Y+.18,z,9.7,.46,.06,bo,.01)
    for i in range(6):
        for k,z in enumerate((.06,.61,1.16,1.71,2.26,2.81)):
            x=-4.73+i*1.6
            while x<-4.8+i*1.6+1.44:
                if R.random()<.05:x+=U(.1,.22);continue
                e=U(.028,.07);h=U(.3,.44);m=D[R.randrange(9)];box(x+e/2,Y+.12+U(0,.03),z,e*.96,.28,h,m,.006,(0,U(-2,2),0))
                if R.random()<.5:box(x+e/2,Y-.022,z+h*.72,e*.9,.006,.018,dor,0)
                x+=e
    cu=mat('cuir','#5a1f14',.38,coat=.25,bump=.25,bs=26)
    for s in(-1,1):
        with at(s*1.35,.1,s*-28):
            coussin(0,0,.28,.78,.76,.24,cu);coussin(0,.40,.35,.92,.24,1.0,cu,(-8,0,0));[coussin(q*.46,-.02,.2,.22,.86,.5,cu) for q in(-1,1)];box(0,.02,.12,.95,.85,.16,cu,.05)
            for a in(-1,1):
                for b in(-1,1):cyl(a*.38,b*.32,0,.025,.13,bo,.035,n=14)
    cyl(0,.35,0,.3,.05,bo);cyl(0,.35,.05,.04,.5,bo,n=20);cyl(0,.35,.55,.42,.04,bo,n=48)
    cyl(-.12,.4,.59,.09,.02,dor);cyl(-.12,.4,.6,.014,.3,dor,n=14);gl=mat('lverte','#0f7a43',.15,trans=.35,em=.7);o=cyl(-.12,.4,.88,.045,.34,gl,n=30,rot=(0,90,0));lampe(-.0,.36,.84,14,'#ffd9a0',.06)
    cyl(.18,.28,.59,.035,.1,mat('verre','#ffffff',.02,trans=1),n=20)
    with at(-3.05,1.0):
        cyl(0,0,0,.26,.05,bo);cyl(0,0,.05,.035,.55,dor,n=18)
        def ter(N,L,b,co):
            n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.4;n.inputs['Detail'].default_value=9;L.new(co.outputs['Object'],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='CONSTANT';r.color_ramp.elements[0].color=lin('#29566b');r.color_ramp.elements[1].color=lin('#b58f56');r.color_ramp.elements[1].position=.53;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        boule(0,0,.98,.33,mat('globe','#29566b',.25,coat=.8,tex=ter));tube([(.37*math.cos(a),0,.98+.37*math.sin(a)) for a in[i/14*PI-PI/2 for i in range(15)]],.012,dor)
    # sur un socle, sous cloche : la chaussette sacrée
    with at(3.0,.95):
        cyl(0,0,0,.2,1.0,bo,.18);cyl(0,0,1.0,.24,.04,dor);tour([(.2,0),(.2,.34),(.17,.45),(.1,.52),(0,.545)],0,0,1.04,mat('cloche','#ffffff',.01,trans=1,ior=1.12))
        lai=mat('laine','#d8443a',.95,sheen=.5,bump=.6,bs=90);la2=mat('laine2','#f2ead8',.95,sheen=.5,bump=.6,bs=90);tube([(-.03,0,1.40),(-.03,0,1.28),(-.03,0,1.16),(.0,0,1.10),(.10,0,1.09)],.05,lai);cyl(-.03,0,1.36,.057,.05,la2,n=24);boule(.10,0,1.09,.052,la2,n=20);spot(3-3,-.6,2.6,60,(3,.95,1.2),14,.6,.05,'#fff0d0')
    lampe(-3.4,-2.2,2.9,150,'#ffcf96',type='AREA',taille=1.6,cible=(0,1,1));lampe(3.6,-1.6,2.8,120,'#ffd9ae',type='AREA',taille=1.4,cible=(.5,1.6,1.2));lampe(0,-3.6,3.2,90,'#ffe6c8',type='AREA',taille=2,cible=(0,.4,.7))
    for x in(-3.2,0,3.2):lampe(x,1.5,3.6,45,'#ffbf7a',.1,'SPOT',cible=(x,2.3,1)).data.spot_size=1.6
    ciel('#1a1210',.15);flou(camera((0,-4.5,1.45),(0,1.2,1.38),27),4.6,2.2);return .35
expo={'rue':rue,'stade':stade,'debat':debat,'cabinet':cabinet}[QUI]()
rend(OUT+'.png',W,H,SPP,expo);Image.open(OUT+'.png').convert('RGB').save(OUT,quality=80,method=6);os.remove(OUT+'.png')
