"""Le détecteur de mensonges : la machine sur le bureau d'interrogatoire, vue de face.
   machine.py <normal|rouge|vert> <largeur> <échantillons> [fichier]
   L'image couvre 15 x 11 unités ; la façade est exactement face à la caméra, donc cadran, papier et jauges ne sont
   pas déformés et le jeu dessine par-dessus en direct (aiguille, encre, lampes). Les repères sont dans machine.js. """
import sys,os;ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(1,os.path.join(ICI,'..','..','manoir','outils'))   # kit.py est celui de « Meurtre au manoir »
from kit import *
from PIL import Image,ImageDraw,ImageFont
MODE=sys.argv[1] if len(sys.argv)>1 else 'normal';W=int(sys.argv[2]) if len(sys.argv)>2 else 750;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 16;SORTIE=sys.argv[4] if len(sys.argv)>4 else ICI+'/machine_'+MODE+'.png'
TMP=os.environ.get('TMP_TEX','/tmp/mensonge');os.makedirs(TMP,exist_ok=True);rad=math.radians;R.seed(5)
vide()
# ---------- repère de la façade : x à droite, y en haut le long de la façade, z vers la caméra ----------
TAU_=rad(18);BAS=-3.05;c_,s_=math.cos(TAU_),math.sin(TAU_)
FACE=Matrix(((1,0,0,0),(0,s_,-c_,0),(0,c_,s_,-BAS*c_),(0,0,0,1)))
@contextmanager
def dans(m):
    PILE.append(PILE[-1]@m);yield;PILE.pop()
# ---------- textures écrites ----------
def police(n,t):
    from fontTools.ttLib import TTFont
    f=TMP+'/'+n+'.ttf'
    if not os.path.exists(f):
        q=TTFont(ICI+'/../polices/'+n+'.woff2');q.flavor=None;q.save(f)
    return ImageFont.truetype(f,t)
def plaque(nom,txt,w,h,fond='#14130f',encre='#e9dcb8',pol='barlow-condensed-700',k=.62,filet=True,esp=0,ppu=420):
    """une étiquette gravée : rend l'image, à poser avec etiq()"""
    a,b=int(w*ppu),int(h*ppu);i=Image.new('RGB',(a,b),fond);d=ImageDraw.Draw(i)
    if filet:d.rounded_rectangle((b*.09,b*.09,a-b*.09,b-b*.09),b*.12,outline=encre,width=max(2,int(b*.035)))
    L=txt.split('\n');z=int(b*k/len(L));f=police(pol,z)
    while max(d.textlength(t,font=f)+esp*z*(len(t)-1) for t in L)>a*.9:z-=2;f=police(pol,z)
    for n,t in enumerate(L):
        l=d.textlength(t,font=f)+esp*z*(len(t)-1);x=(a-l)/2;y=b/2+(n-(len(L)-1)/2)*z*1.08
        for ch in t:d.text((x,y),ch,font=f,fill=encre,anchor='lm');x+=d.textlength(ch,font=f)+esp*z
    p=TMP+'/'+nom+'.png';i.save(p);return p
def etiq(nom,txt,x,y,w,h,z=.02,ru=.45,**k):
    m=image('e_'+nom,plaque(nom,txt,w,h,**k),ru,bump=.03);box(x,y,z-.02,w+.03,h+.03,.03,LAITON if k.get('fond')!='#c9a35a' else NOIR,.012);plan(x,y,z+.012,w,h,m)
# ---------- matières ----------
def martele(N,L,b,co):
    v=N.new('ShaderNodeTexVoronoi');v.feature='SMOOTH_F1';v.inputs['Scale'].default_value=15;L.new(co.outputs['Object'],v.inputs['Vector'])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;n.inputs['Detail'].default_value=5;L.new(co.outputs['Object'],n.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin('#42564e');r.color_ramp.elements[1].color=lin('#637a6f');r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.72;L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.38;u.inputs['Distance'].default_value=.03;L.new(v.outputs['Distance'],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
EMAIL=mat('martele','#566a61',.3,.35,coat=.5,tex=martele);CHROME=mat('chrome','#d9dde0',.13,1);LAITON=mat('laiton','#c79a4c',.24,1);ACIER=mat('acier','#8b9298',.32,.95,bump=.04,bs=90)
NOIR=mat('noir','#0f0f10',.22,coat=.8);BAKE=mat('bake','#17110e',.18,coat=1,var=.3,bs=6);CRAQ=mat('craq','#1a1b1c',.62,bump=.5,bs=55);CAOUT=mat('caout','#101011',.7,bump=.1,bs=60)
IVOIRE=mat('ivoire','#efe2bf',.55);PAPIER=mat('papier','#ddcda4',.85,bump=.05,bs=160);KRAFT=mat('kraft','#b98d58',.85,bump=.1,bs=90,var=.1);FEUILLE=mat('feuille','#eee8da',.85);EMAILB=mat('emailb','#e8e4d8',.22,coat=.8);CAFE=mat('cafe','#2a1408',.35)
AMBRE=mat('ambre','#8a4a12',.12,trans=.35,coat=1);VERRE_V=mat('verre_v','#0f6a34',.08,trans=.55,coat=1);VERRE_R=mat('verre_r','#8a0f14',.08,trans=.55,coat=1)
ALL_V=mat('all_v','#37ff86',.2,em=26);ALL_R=mat('all_r','#ff2418',.2,em=30);AMPOULE=mat('ampoule','#ffdba0',.3,em=38);LAMPE=mat('lampe','#243b33',.25,coat=.9)
BUREAU=bois('bureau','#2a150b','#5a3219',.32,.45,.34,0);TABLO=bois('tablo','#23110a','#3f2212',.4,.3,.5,0)
def rrect(w,h,r,n=8):
    P=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):a=rad(a0+90*i/n);P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return P
def cadre(x,y,w,h,r,e,z,m):
    o=tube([(x+a,y+b,z) for a,b in rrect(w,h,r,10)],e,m,True,4);o.data.splines[0].order_u=3;return o
def vis(x,y,r=.075,z=0):
    cyl(x,y,z,r,.035,ACIER,bev=.012,n=24);box(x,y,z+.03,r*1.5,r*.24,.008,NOIR,.001,(0,0,R.uniform(0,180)))
# ---------- la machine ----------
FX,FY,FH=8.8,2.05,5.1
with dans(FACE):
    box(0,(FY+BAS)/2,-3.2,FX,FH,3.2,EMAIL,.2);cadre(0,(FY+BAS)/2,FX-.34,FH-.34,.22,.028,.0,CHROME)
    for x in(-1,1):
        for y in(FY-.3,BAS+.3):vis(x*(FX/2-.3),y,.09)
    # grand cadran : fenêtre 5 x 2,35
    cx,cy,w,h=0,.625,5.0,2.35
    box(cx,cy,-.02,w+.42,h+.42,.07,BAKE,.05);cadre(cx,cy,w+.12,h+.12,.17,.085,.09,CHROME)
    def face(N,L,b,co):
        s=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['UV'],s.inputs[0]);g=N.new('ShaderNodeTexGradient');g.gradient_type='SPHERICAL';mp=N.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(-.5*1.25,-.42*1.1,0);mp.inputs['Scale'].default_value=(1.25,1.1,1);L.new(co.outputs['UV'],mp.inputs[0]);L.new(mp.outputs[0],g.inputs[0])
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin('#7a5220');r.color_ramp.elements[1].color=lin('#f0d79c');r.color_ramp.elements[1].position=.75;L.new(g.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color']);L.new(r.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.34 if MODE=='normal' else .26
    plan(cx,cy,.055,w,h,mat('face','#efe2bf',.6,tex=face))
    box(cx,cy-h/2+.175,.05,w,.36,.13,NOIR,.03);etiq('nom','DÉTECTEUR DE MENSONGES',0,cy-h/2+.175,2.7,.22,.2,fond='#c9a35a',encre='#1a120a',pol='bebas-neue',k=.86,filet=False,esp=.08)
    for x in(-2.2,2.2):vis(x,cy-h/2+.175,.07,.18)
    # deux petites jauges
    for sx,n,t in((-1,'pouls','POULS'),(1,'salle','LA SALLE')):
        x=sx*3.56;tour([(.5,0),(.68,0),(.7,.05),(.64,.13),(.57,.14),(.54,.05)],x,1.12,0,CHROME,64);cyl(x,1.12,0,.56,.035,mat('face2','#e2c992',.6,em=.2),n=64,bev=.002);cyl(x,1.12-.08,.03,.09,.05,NOIR)
        etiq(n,t,x,.26,.98,.2,.02)
        # voyant, gros bouton, interrupteurs
        cyl(x,-.16,0,.2,.05,CHROME);boule(x,-.16,.04,.145,VERRE_V if sx<0 else VERRE_R,(1,1,.75))
        etiq(n+'2','VÉRITÉ' if sx<0 else 'MENSONGE',x,-.5,.92,.18,.02,encre='#8fe0a8' if sx<0 else '#ff9a86')
        cyl(x,-1.22,0,.5,.02,CRAQ,n=64)
        for i in range(11):
            a=rad(225-27*i);box(x+.44*math.cos(a),-1.22+.44*math.sin(a),.02,.07,.018,.006,IVOIRE,.001,(0,0,math.degrees(a)))
        tour([(0,.3),(.24,.3),(.27,.27),(.3,.06),(.34,.03),(.34,0)],x,-1.22,.02,BAKE,48)
        for i in range(24):
            a=i/24*2*PI;box(x+.292*math.cos(a),-1.22+.292*math.sin(a),.05,.03,.035,.21,BAKE,.008,(0,0,math.degrees(a)))
        a=rad(120 if sx<0 else 55);box(x+.15*math.cos(a),-1.22+.15*math.sin(a),.318,.2,.03,.008,IVOIRE,.002,(0,0,math.degrees(a)))
        etiq(n+'3','SENSIBILITÉ' if sx<0 else 'ENCRE',x,-1.9,.98,.18,.02)
        for i in(-1,0,1):
            cyl(x+i*.34,-2.3,0,.095,.05,CHROME,n=6);k=R.choice((-1,1));cyl(x+i*.34,-2.3,.04,.03,.24,CHROME,.045,rot=(-k*28,0,0))
        etiq(n+'4','MARCHE' if sx<0 else 'PAPIER',x,-2.66,.8,.16,.02)
    # vingt petites lampes : le temps qui reste
    for i in range(20):
        x=-2.42+i*4.84/19;cyl(x,-.865,0,.088,.03,CHROME,n=24);boule(x,-.865,.025,.06,AMBRE,(1,1,.8),n=20)
    # la bande de papier, entre deux rouleaux
    px,py,pw,ph=0,-1.86,5.5,1.42
    box(px,py,-.03,pw+.3,ph+.26,.05,NOIR,.03);cadre(px,py,pw+.3,ph+.26,.1,.05,.03,CHROME)
    plan(px,py,.05,pw-.3,ph,PAPIER)
    for sx in(-1,1):
        cyl(px+sx*(pw/2-.08),py-ph/2,.0,.17,ph,PAPIER,rot=(-90,0,0),bev=.002);
        for y in(py-ph/2-.02,py+ph/2-.03):cyl(px+sx*(pw/2-.08),y,.0,.2,.05,ACIER,rot=(-90,0,0))
    etiq('mod','MODÈLE 62   ·   NE PAS CONTRARIER LA MACHINE',0,-2.86,3.2,.17,.02,k=.72)
    # les deux ampoules d'alarme, sous grille, posées sur le capot
    for sx,verre,al,on in((-1,VERRE_V,ALL_V,MODE=='vert'),(1,VERRE_R,ALL_R,MODE=='rouge')):
        x=sx*3.56
        with dans(Matrix.Translation((x,FY-.02,-.55))@Matrix.Rotation(rad(-90),4,'X')):
            cyl(0,0,0,.42,.1,CHROME);cyl(0,0,.1,.34,.07,CAOUT)
            tour([(0,.62),(.1,.605),(.2,.54),(.27,.42),(.29,.25),(.29,.1),(.29,.05)],0,0,.06,verre,48)
            cyl(0,0,.14,.1,.3,al if on else mat('fil','#d8c9a0',.4))
            for q in range(4):
                a=rad(45*q);P=[(.34*math.cos(t)*math.cos(a),.34*math.cos(t)*math.sin(a),.14+.62*math.sin(t)) for t in[i/14*PI for i in range(15)]];tube(P,.016,CHROME)
            tube([(.345*math.cos(t),.345*math.sin(t),.32) for t in[i/24*2*PI for i in range(24)]],.016,CHROME,True)
        if on:lampe(x,FY+.5,.6,2600 if sx>0 else 1500,'#ff2a18' if sx>0 else '#34ff80',.3);lampe(x*.3,FY+2.2,6,2300 if sx>0 else 1250,'#ff2a18' if sx>0 else '#34ff80',1.2)
    # poignée du capot
    with dans(Matrix.Translation((0,FY,-1.2))@Matrix.Rotation(rad(-90),4,'X')):tube([(-1.3,0,0),(-1.3,0,.28),(-1.05,0,.38),(1.05,0,.38),(1.3,0,.28),(1.3,0,0)],.07,CHROME)
# ---------- le bureau et ce qui traîne dessus ----------
box(0,-2,-1,34,17,1,BUREAU,.05)
def sousmain():
    box(0,-3.6,0,13.4,5.4,.05,mat('cuir','#1f3a30',.5,bump=.25,bs=70,var=.12),.03)
sousmain()
with at(-6.15,-2.1,14):
    for i in range(6):
        with at(R.uniform(-.06,.06),R.uniform(-.08,.08),R.uniform(-5,5),.05+i*.13):
            box(0,0,0,2.3,3.1,.02,KRAFT,.004);box(.04,0,.02,2.16,2.94,.08,FEUILLE,.004);box(0,0,.1,2.3,3.1,.02,KRAFT,.004);box(.8,1.62,.1,.6,.2,.02,KRAFT,.004)
    i=Image.new('RGB',(760,1024),'#b98d58');d=ImageDraw.Draw(i);d.rectangle((90,120,670,330),fill='#efe7d4');f=police('special-elite',62);d.text((380,185),'AFFAIRE',font=f,fill='#2a2018',anchor='mm');d.text((380,265),'DU GÂTEAU',font=f,fill='#2a2018',anchor='mm')
    t=Image.new('RGBA',(700,190),(0,0,0,0));e=ImageDraw.Draw(t);e.rounded_rectangle((8,8,692,182),20,outline='#a8201c',width=12);e.text((350,98),'CONFIDENTIEL',font=police('bebas-neue',138),fill='#a8201c',anchor='mm');t=t.rotate(18,expand=True,resample=Image.BICUBIC);i.paste(t,(30,520),t);i.save(TMP+'/dossier.png')
    plan(0,0,.05+6*.13+.005,2.28,3.08,image('dossier',TMP+'/dossier.png',.85))
def tasse(x,y):
    tour([(0,.0),(.42,.0),(.5,.05),(.52,.3),(.52,1.0),(.545,1.04),(.51,1.05),(.485,1.0),(.48,.14),(0,.1)],x,y,.05,EMAILB,64);cyl(x,y,.05+.82,.478,.01,CAFE,n=64)
    tour([(.53,1.03),(.552,1.04),(.53,1.06),(.505,1.05)],x,y,.05,mat('bleu','#1f3f7a',.25,coat=.8),64);tube([(x+.5,y-.05,.88),(x+.86,y-.12,.92),(x+.93,y-.14,.6),(x+.8,y-.12,.34),(x+.5,y-.05,.32)],.055,EMAILB)
tasse(5.75,-1.3)
def menotte(x,y,a):
    with at(x,y,a,.06):
        for s in(-1,1):
            tube([(s*.62+.4*math.cos(t),.42*math.sin(t),.07) for t in[i/30*2*PI for i in range(30)]],.055,CHROME,True);box(s*.62,-.46,0,.42,.26,.13,CHROME,.03);cyl(s*.62,-.46,.13,.05,.01,NOIR)
        for i in range(3):tube([(-.18+i*.18+.12*math.cos(t),-.46+(.05*math.sin(t) if i%2 else 0),.07+(0 if i%2 else .05*math.sin(t))) for t in[k/14*2*PI for k in range(14)]],.02,CHROME,True)
menotte(5.35,-3.35,-20)
# les pinces à doigts et leurs fils
for k,(x,y,a) in enumerate(((-4.35,-3.1,18),(-3.45,-3.5,-8))):
    with at(x,y,a,.06):
        cyl(0,0,.17,.17,.62,CAOUT,.15,rot=(-90,0,0));cyl(0,.02,.17,.185,.09,ACIER,rot=(-90,0,0));boule(0,.62,.17,.15,CAOUT)
    tube([(x,y-.0,.23),(x-.3,y-.7,.1),(x-1.7-k*.2,y-.5,.09),(x-1.4,y+1.3,.09),(-3.9+k*.25,-1.4,.09),(-3.5+k*.2,-.4,.2)],.035,CAOUT,res=16)
tube([(4.0,-2.2,.13),(2.7,-2.6,.13)],.05,mat('crayon','#c8841c',.35,coat=.6));cyl(2.7,-2.6,.13,.05,.16,mat('mine','#d9b98a',.7),.008,rot=(0,-90,-22.4))
# lampe de bureau à col de cygne
def lampe_bureau():
    cyl(-6.6,1.6,0,.85,.16,LAMPE,.7);tube([(-6.6,1.6,.16),(-6.6,1.7,2.6),(-6.9,1.8,4.9),(-6.5,1.2,6.0),(-5.95,.3,5.75)],.075,CHROME,res=16)
    d=Vector((.42,-.35,-.84)).normalized();q=d.to_track_quat('-Z','Y').to_matrix().to_4x4()
    with dans(Matrix.Translation((-5.95,.3,5.75))@q):
        tour([(.1,.12),(.2,.1),(.26,-.12),(.42,-.42),(.72,-.78),(.76,-.8),(.74,-.76),(.4,-.36),(.22,-.1),(0,-.06)],0,0,0,LAMPE,64);boule(0,0,-.46,.2,AMPOULE)
        l=lampe(0,0,-.75,900 if MODE=='normal' else 190,'#ffc47a',.22,'SPOT');l.data.spot_size=rad(150);l.data.spot_blend=.7
lampe_bureau()
# ---------- le mur, éclairé à travers un store ----------
MURH=mat('murh','#a59a78',.8,bump=.1,bs=14,var=.12);MURB=mat('murb','#3c4f47',.6,coat=.2,bump=.08,bs=14,var=.1)
box(0,6.6,-1,40,.3,5.2,MURB,.01);box(0,6.6,4.2,40,.3,12,MURH,.01);box(0,6.42,4.15,40,.08,.12,TABLO,.01)
SPOT=Vector((-15,-13,15));CIB=Vector((3.5,6.4,5.4));D=(CIB-SPOT).normalized();q=D.to_track_quat('-Z','Y').to_matrix().to_4x4()
l=lampe(*SPOT,26000 if MODE=='normal' else 7000,'#9cc4ff',.12,'SPOT',cible=tuple(CIB));l.data.spot_size=rad(34);l.data.spot_blend=.15
with dans(Matrix.Translation(SPOT+D*6)@q):
    for i in range(-9,10):
        o=box(0,i*.3,0,6,.165,.02,NOIR,.0);o.visible_camera=False
    for x in(-1.2,1.2):o=box(x,0,.03,.07,6,.02,NOIR,.0);o.visible_camera=False
# ---------- lumière ----------
f=1 if MODE=='normal' else .24
lampe(1.5,-9,15,2300*f,'#ffd9a4',type='AREA',taille=4,cible=(0,-.5,2.4));lampe(11,-7,7,420*f,'#8fb4ff',type='AREA',taille=5,cible=(2,0,2));ciel('#1a2432',.22 if MODE=='normal' else .1)
C=FACE@Vector((0,0,0));Nn=(FACE.to_3x3()@Vector((0,0,1)));camera(tuple(C+Nn*30),tuple(C),72,haut='Z')
bpy.context.scene.camera.matrix_world=Matrix.Translation(C+Nn*30)@FACE.to_3x3().to_4x4()
rend(SORTIE,W,round(W*11/15),SPP,.25)
