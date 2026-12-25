"""Film « Panique dans le bocal » : deux poissons rouges dans leur bocal, le soir, sur le buffet du salon.
   Le chat n'est pas modélisé : c'est une ombre aux yeux brillants, dessinée par film.js derrière le bocal.
   ECH=1 SPP=128 QUOI=tout|fond|calques [NOMS=a,b] python bocal.py dossier_de_sortie"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=float(os.environ.get('EXPO',.3))
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide();Rg=random.Random(11)
REP={};CALQUES={}

# ---------- matières ----------
chene=bois('chene','#5a3820','#7a4f2c',ru=.3,coat=.6,ech=.45)
papier=mat('papier','#31504f',ru=.92,bump=.12,bs=260,var=.08)
plinthe=mat('plinthe','#e7e0d2',ru=.5)
verre=mat('verre','#ffffff',ru=0,trans=1,ior=1.5)
eau=mat('eau','#cfeeea',ru=0,trans=1,ior=1.33)
sable=mat('sable','#c9b48a',ru=.9,bump=.6,bs=160,var=.2)
feuille=mat('feuille','#2f8a3c',ru=.35,coat=.4,sss=.2,var=.2,bs=30)
feuille2=mat('feuille2','#5aa02c',ru=.35,coat=.4,sss=.2)
pierre=mat('pierre','#8d8a84',ru=.85,bump=.6,bs=90,var=.25)
toit=mat('toit','#a33a2a',ru=.6,bump=.3,bs=120)
ceram=mat('ceram','#1d3d66',ru=.12,coat=1,var=.1,bs=8)
laiton=mat('laiton','#b08a3c',ru=.25,me=1)
abat=mat('abat','#f3dfb8',ru=.8,trans=.35,em=.9,bump=.2,bs=300)
nuit=mat('nuit','#0e1a3e',em=.45)
lune=mat('lune','#fff6d8',em=9)
blancL=mat('blancL','#ece7dc',ru=.45)
rideau=mat('rideau','#6e2230',ru=.95,sheen=.7,bump=.5,bs=40)
cadreM=mat('cadreM','#9a7a34',ru=.3,me=1,bump=.2,bs=80)
toile=mat('toile','#3c5a3a',ru=.8,var=.35,bs=5)
boite=mat('boite','#e8b21a',ru=.35,coat=.5)
couv=mat('couv','#c9cdd2',ru=.3,me=1)
livres=[mat('livre'+str(i),c,ru=.6,bump=.1,bs=200) for i,c in enumerate(('#7a2a2a','#2a4a6a','#c9a45a','#3a5a3a'))]
pages=mat('pages','#e9e1cc',ru=.8)
oeilM=mat('oeil','#f6f4ee',ru=.08,coat=1)
levre=mat('levre','#e2603a',ru=.3,coat=.5,sss=.3)
def ecailles(nom,c1,c2,taille=7,seuil=.5,motif=230):
    """peau de poisson : deux couleurs en taches, de petites écailles en relief, un vernis mouillé"""
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF'];I=b.inputs
    I['Roughness'].default_value=.28;I['Coat Weight'].default_value=.8;I['Coat Roughness'].default_value=.06;I['Subsurface Weight'].default_value=.12;I['Subsurface Radius'].default_value=(.1,.04,.02);I['Subsurface Scale'].default_value=.3
    co=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=taille;n.inputs['Detail'].default_value=2;L.new(co.outputs['Object'],n.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=seuil-.04;r.color_ramp.elements[1].position=seuil+.04;r.color_ramp.elements[0].color=lin(c1);r.color_ramp.elements[1].color=lin(c2);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],I['Base Color'])
    v=N.new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=motif;L.new(co.outputs['Object'],v.inputs['Vector'])
    u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.3;u.inputs['Distance'].default_value=.002;L.new(v.outputs['Distance'],u.inputs['Height']);L.new(u.outputs[0],I['Normal']);return m
def voile(nom,c,sens='Y'):
    """nageoire : fine, à moitié transparente, avec ses rayons en relief"""
    m=mat(nom+sens,c,ru=.28,trans=.3,sss=.3,coat=.5);t=m.node_tree;N=t.nodes;L=t.links;I=N['Principled BSDF'].inputs;I['Alpha'].default_value=.8
    co=N.new('ShaderNodeTexCoord');w=N.new('ShaderNodeTexWave');w.wave_type='BANDS';w.bands_direction=sens;w.inputs['Scale'].default_value=95;w.inputs['Distortion'].default_value=.6
    L.new(co.outputs['Object'],w.inputs['Vector']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.5;u.inputs['Distance'].default_value=.002;L.new(w.outputs['Fac'],u.inputs['Height']);L.new(u.outputs[0],I['Normal']);return m
def eventail(r0,a0,a1,rayon,n=30,racine=.011):
    """contour d'une nageoire en éventail qui part vers l'arrière ; rayon(u) pour u de 0 à 1"""
    P=[(.012,racine)]
    for i in range(n+1):
        u=i/n;a=math.radians(a0+(a1-a0)*u);r=r0*rayon(u);P.append((-r*math.cos(a),r*math.sin(a)))
    return P+[(.012,-racine)]

# ---------- le salon, flou derrière ----------
box(0,2.45,-1,7,.1,3.6,papier,bev=0)
for x in range(-14,15):box(x*.24,2.39,-1,.012,.01,3.6,mat('filet','#496b69',ru=.9),bev=0)                  # les rayures du papier peint
# la fenêtre, à gauche : la nuit et la lune
with at(-.86,2.38):
    box(0,0,.18,.86,.04,1.2,nuit,bev=0)
    for x in(-.45,0,.45):box(x,-.04,.14,.05,.06,1.28,blancL,bev=.005)
    for z in(.14,.74,1.38):box(0,-.04,z,.95,.06,.05,blancL,bev=.005)
    for s in(-1,1):
        for k in range(5):box(s*(.52+k*.045),-.1-.02*(k%2),-.2,.05,.05,1.9,rideau,bev=.02)
# un tableau
with at(.42,2.38):
    box(0,-.02,.52,.62,.04,.46,cadreM,bev=.01);box(0,-.045,.56,.54,.01,.38,toile,bev=0)
# le buffet
box(0,.6,-.9,3.6,1.7,.9,chene,bev=.012)
# la lampe, à droite (un calque : elle tombera)
LAMPE=[]
with at(.5,.5):
    LAMPE.append(tour([(0,0),(.075,0),(.08,.01),(.05,.03),(.075,.1),(.07,.17),(.03,.22),(.02,.25),(0,.25)],0,0,0,ceram,n=48))
    LAMPE.append(cyl(0,0,.25,.012,.07,laiton,n=16))
    LAMPE.append(tour([(.17,.3),(.105,.52),(.1,.52),(.165,.3)],0,0,0,abat,n=56))
    REP['lampe_pied']=tuple(PILE[-1]@Vector((0,0,0)));REP['lampe_abat']=tuple(PILE[-1]@Vector((0,0,.41)))
lampe(.5,.5,.42,26,'#ffb768',r=.05)
# des livres et la boîte de paillettes, à gauche
with at(-.78,.45,8):
    z=0
    for k,(w,h) in enumerate(((.3,.045),(.27,.035),(.29,.05))):
        box((k%2)*.015,0,z,w,.21,h,livres[k],bev=.004);box((k%2)*.015-.004,-.004,z+.006,w,.2,h-.012,pages,bev=0);z+=h
with at(-.47,.02,-18):
    cyl(0,0,0,.045,.1,boite,n=40,bev=.004);cyl(0,0,.1,.047,.012,couv,n=40,bev=.003)
    bpy.ops.object.text_add(location=(0,0,0));t=bpy.context.object;t.data.body='MIAM';t.data.size=.026;t.data.extrude=.0008;t.data.align_x='CENTER'
    t.matrix_world=PILE[-1]@Matrix.Translation((0,-.0455,.045))@Matrix.Rotation(PI/2,4,'X');bpy.context.view_layer.objects.active=t;t.select_set(True);bpy.ops.object.convert(target='MESH');t.data.materials.append(mat('encre','#7a1a14',ru=.5))

# ---------- le bocal ----------
R,ZC,ZW=.26,.25,.365
def arc(r,z0,z1,n=26,zc=ZC):
    a0=math.acos((zc-z0)/r);a1=math.acos((zc-z1)/r);return [(r*math.sin(a0+(a1-a0)*i/n),zc-r*math.cos(a0+(a1-a0)*i/n)) for i in range(n+1)]
ZR=.445;rr=math.sqrt(R*R-(ZR-ZC)**2)
BOCAL=[tour([(0,0)]+arc(R,.003,ZR)+[(rr+.012,ZR+.012),(rr+.008,ZR+.022),(rr-.004,ZR+.014)]+arc(R-.007,.011,ZR)[::-1]+[(0,.011)],0,0,0,verre,n=96)]
BOCAL.append(tour([(0,.0115)]+arc(R-.0075,.0115,ZW)+[(0,ZW)],0,0,0,eau,n=96))
for o in BOCAL:o.visible_shadow=False
REP['bocal']=(0,0,ZC);REP['bocalD']=(R,0,ZC);REP['eau']=(0,0,ZW);REP['eauD']=(math.sqrt((R-.0075)**2-(ZW-ZC)**2),0,ZW);REP['col']=(0,0,ZR+.02);REP['colD']=(rr+.01,0,ZR+.02);REP['fond_bocal']=(0,0,.07)
# le sable, les cailloux, les plantes, le petit château
tour([(0,.012),(.085,.012),(.118,.028),(.148,.047),(.158,.055),(.1,.062),(0,.066)],0,0,0,sable,n=48)
cail=[mat('c'+str(i),c,ru=.5,coat=.3) for i,c in enumerate(('#e9e4d8','#b9b2a2','#7f93a8','#c98f4a','#5d6a72','#d9c9a0'))]
for k in range(300):
    a=Rg.random()*2*PI;d=.15*math.sqrt(Rg.random());r=.006+Rg.random()*.007
    boule(d*math.cos(a),d*math.sin(a),.063+r*.5-.012*(d/.15)**2,r,Rg.choice(cail),ech=(1,1,.7),n=8)
for (x,y,hh,m,nb) in((.115,.05,.27,feuille,6),(-.12,.07,.2,feuille2,5),(.0,.11,.24,feuille,5)):
    for k in range(nb):
        a=k/nb*2*PI;h=hh*(.6+.4*Rg.random());e=.03+.02*Rg.random()
        tube([(x,y,.06),(x+e*math.cos(a)*.4,y+e*math.sin(a)*.4,.06+h*.35),(x+e*math.cos(a)*-.2,y+e*math.sin(a)*.6,.06+h*.7),(x+e*math.cos(a),y+e*math.sin(a),.06+h)],.007,m,rs=[1.1,1.3,1,.3])
with at(-.03,.085):
    for dx,h in((-.035,.075),(.035,.06)):
        cyl(dx,0,.06,.02,h,pierre,n=20,bev=.003);tour([(0,h+.045),(.026,h),(0,h)],dx,0,.06,toit,n=20)
    box(0,0,.06,.07,.03,.045,pierre,bev=.003);box(0,-.016,.06,.02,.004,.028,mat('porteC','#2a1a10'),bev=.002)
    REP['chateau']=tuple(PILE[-1]@Vector((0,0,.16)))

# ---------- les deux poissons ----------
def poisson(n,x,z,face,peau,nag,L=.13,RM=.047,oeil=.0145,queue=1.0):
    """face = 1 : il regarde vers la droite. Rend {corps, queue, nageoire}."""
    P={'corps':[],'queue':[],'nageoire':[]}
    with at(x,-.03,0 if face>0 else 180,z):
        Mw=PILE[-1].copy()
        f=[(0,.24),(.06,.3),(.14,.46),(.24,.68),(.36,.88),(.48,.98),(.58,1),(.7,.95),(.8,.83),(.88,.66),(.94,.46),(.98,.26),(1,0)]
        prof=[(0,0)]+[(RM*r,L*s) for s,r in f]
        P['corps'].append(tour(prof,-L/2,0,0,peau,n=56,rot=(0,90,0),ech=(1,.6,1),sub=1))
        e=.0035
        def nageoire(pts,x0,z0,m,dy=0,inc=0):return forme(pts,e,m,x=x0,y=dy+e/2,z=z0,bev=0,rot=(90+inc,0,0))
        # dorsale, anale, ventrale : elles font partie du corps
        P['corps'].append(nageoire([(-.05+.092*i/20,.058*math.sin(PI*(i/20)**.75)**.7*(1+.05*math.sin(i*1.9))) for i in range(21)],-.004,RM*.8,nag('X')))
        P['corps'].append(nageoire([(a,-b) for a,b in eventail(.04,-8,58,lambda u:.6+.4*math.sin(PI*u)**.6,14,.002)[1:-1]]+[(.014,0)],-.03,-RM*.66,nag('Y')))
        P['corps'].append(nageoire([(a,-b) for a,b in eventail(.045,5,70,lambda u:.6+.4*math.sin(PI*u)**.6,14,.002)[1:-1]]+[(.016,0)],.022,-RM*.84,nag('Y'),dy=-.012,inc=18))
        # la queue, en voile fourchu
        q=queue
        P['queue'].append(nageoire(eventail(.092*q,40,-40,lambda u:(.42+.58*abs(2*u-1)**1.15)*(1+.03*math.sin(u*40))),-L/2,0,nag('Y')))
        REP[n+'_queue']=tuple(Mw@Vector((-L/2,0,0)))
        # la nageoire de côté : son bras pour parler
        xn,zn=L*.16,-RM*.22;yn=-RM*.6*.93
        P['nageoire'].append(forme([(.004,.007)]+eventail(.058,28,-42,lambda u:.7+.3*math.sin(PI*u)**.5,16,.007)[1:-1]+[(.004,-.007)],e,nag('Y'),x=xn,y=yn-.004,z=zn,bev=0,rot=(90,0,-24)))
        REP[n+'_nageoire']=tuple(Mw@Vector((xn,yn,zn)))
        # l'œil (la pupille est dessinée par film.js) et la lèvre
        xo,zo=L*.24,RM*.3;yo=-RM*.6*.86
        P['corps'].append(boule(xo,yo,zo,oeil,oeilM,n=28));REP[n+'_oeil']=tuple(Mw@Vector((xo,yo-oeil,zo)));REP[n+'_oeilBord']=tuple(Mw@Vector((xo,yo-oeil*.2,zo+oeil)))
        P['corps'].append(boule(L/2-.003,0,.004,.0095,levre,ech=(.8,1.2,.8),n=20));P['corps'].append(boule(L/2-.004,0,-.012,.0095,levre,ech=(.8,1.2,.8),n=20));REP[n+'_bouche']=tuple(Mw@Vector((L/2,0,-.004)))
        REP[n+'_centre']=tuple(Mw@Vector((0,0,0)));REP[n+'_nez']=tuple(Mw@Vector((L/2+.006,0,-.004)))
    return P
PA=poisson('A',-.105,.2,1,ecailles('peauA','#e8480a','#ff8a14',5,.56),lambda d:voile('nagA','#ff7a22',d))
PB=poisson('B',.108,.215,-1,ecailles('peauB','#f4efe6','#e23a1c',9,.5),lambda d:voile('nagB','#f7e6d6',d),L=.12,RM=.05,oeil=.018,queue=1.15)

# ---------- lumières ----------
ciel('#0b1020',.5)
l=lampe(-.5,-1.3,1.0,60,'#fff1dc',type='AREA',taille=.07,cible=(0,0,.25));l.visible_transmission=False                 # la lumière du salon, devant
lampe(-1.6,.6,.9,30,'#8fb0ff',type='AREA',taille=.8,cible=(0,0,.25))                    # la lune, par la fenêtre
lampe(1.2,-.5,.5,14,'#ffb060',type='AREA',taille=.6,cible=(.1,0,.22))                   # un reflet chaud de la lampe
lampe(0,1.2,1.3,22,'#ffe2b8',type='AREA',taille=1.5,cible=(0,2.4,.5))                   # le mur du fond
for o in bpy.context.scene.objects:
    if o.type=='LIGHT':
        o.visible_transmission=False
        if o is not l:o.visible_glossy=False
cam=camera((0,-1.8,.4),(0,0,.3),lens=54);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=1.8;cam.data.dof.aperture_fstop=2.4

# ---------- rendus ----------
Pth=lambda n:os.path.join(SORTIE,n+'.png')
POISSONS=[o for P in(PA,PB) for L_ in P.values() for o in L_]
if QUOI in('tout','fond'):
    rend_fond(Pth('fond'),W,H,POISSONS+LAMPE,SPP,expo=EXPO)
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=()):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(Pth(nom),W,H,objs,S,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    # les poissons sont rendus sans le bocal ni l'eau (film.js remet le reflet et la teinte par-dessus), chaque pièce sans les autres
    for n,P in(('A',PA),('B',PB)):
        for k,objs in P.items():calque(n+'_'+k,objs,sans=BOCAL+POISSONS)
    calque('lampe',LAMPE,sans=POISSONS)
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
