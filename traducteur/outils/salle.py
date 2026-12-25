"""Le traducteur en direct : la salle du sommet, calculée d'avance avec Blender (module Python bpy, rendu Cycles).
   Un seul plan, de face : le grand mur d'images en haut, la rangée de drapeaux, le pupitre et ses micros à gauche, la cabine de
   l'interprète à droite. Les lumières sont séparées en groupes, que l'écran du jeu dose en direct :
     amb     = la salle telle quelle (rideaux, lambris, drapeaux), en couleurs
     mur     = ce qu'éclaire le mur d'images : teinté par la couleur du pays invité
     pupitre = les projecteurs du pupitre, allumés quand l'orateur parle
     cabine  = l'intérieur de la cabine et son enseigne, allumés pendant la traduction
     flash   = les flashs des photographes (réactions du public)
   Sortie : une image EXR par groupe et salle.json (place du mur d'images et de l'enseigne de la cabine dans l'image).
   Les drapeaux sont inventés (bandes de couleurs sans emblème) : ils ne reprennent aucun drapeau existant.
   SPP=échantillons  ECH=échelle  python salle.py dossier_de_sortie"""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector,Matrix
from kit import *
SPP=int(os.environ.get('SPP','220'));ECH=float(os.environ.get('ECH','1'));SORTIE=sys.argv[1] if len(sys.argv)>1 else '/tmp'
R=random.Random(11);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','mur','pupitre','cabine','flash']
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g;return o
# ---------- matières ----------
noir=mat('noir','#0b0b0d',.45);anthra=mat('anthra','#1b1c20',.55);laque=mat('laque','#08080a',.1,coat=1)
laiton=mat('laiton','#c9a455',.24,me=1);laiton2=mat('laiton2','#a8843c',.38,me=1);chrome=mat('chrome','#d8dce2',.1,me=1);acier=mat('acier','#5b6068',.34,me=1)
noyer=bois('noyer','#3a2214','#5a3620',.32,.5,ech=.9,axe=1);noyer2=bois('noyer2','#2c190f','#472a18',.3,.6,ech=1.3,axe=1);noyerH=bois('noyerH','#3a2214','#5e3a22',.28,.6,ech=1.1,axe=0)
verre=mat('verre','#e6eef2',.02,trans=1,ior=1.46);eau=mat('eau','#cfe6f5',.02,trans=1,ior=1.33);caout=mat('caout','#0e0f12',.75)
mousse=mat('mousse','#3b3e46',.95,bump=.6,bs=26);cuir=mat('cuir','#24160f',.5,bump=.15,bs=90)
velours=mat('velours','#0f1f4a',.85,sheen=1,bump=.05,bs=300);papier=mat('papier','#f1eee4',.7)
def marbre(N,L,b,co):
    # veines claires sur fond vert très sombre, sol poli
    w=N.new('ShaderNodeTexNoise');w.inputs['Scale'].default_value=.55;w.inputs['Detail'].default_value=10;w.inputs['Distortion'].default_value=2.4;L.new(co.outputs['Object'],w.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.47;e[0].color=lin('#07110d');e[1].position=.52;e[1].color=lin('#3d5a48');x=e.new(.56);x.color=lin('#0a1711');L.new(w.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.7;n.inputs['Detail'].default_value=6;L.new(co.outputs['Object'],n.inputs['Vector'])
    m=N.new('ShaderNodeMapRange');m.inputs[3].default_value=.035;m.inputs[4].default_value=.12;L.new(n.outputs[0],m.inputs[0]);L.new(m.outputs[0],b.inputs['Roughness'])
sol=mat('sol','#0a1711',.06,coat=.6,tex=marbre)
def lum(nom,f,col=(1,1,1)):
    m=mat(nom,'#ffffff',.5);b=m.node_tree.nodes['Principled BSDF'].inputs;b['Emission Color'].default_value=(*col,1);b['Emission Strength'].default_value=f;b['Base Color'].default_value=(.02,.02,.02,1);return m
ecran=lum('ecran',1.6);led=lum('led',8);enseigne=lum('enseigne',2.2);rouge=lum('rouge',14,(1,.05,.03));rougeC=lum('rougeC',9,(1,.06,.03));abat=lum('abat',6,(1,.72,.42));voyant=lum('voyant',5,(.3,1,.45))
def dalle(x,y,z0,z1,w,m,g):
    a=w/2;o=objet('dalle',[(x-a,y,z0),(x+a,y,z0),(x+a,y,z1),(x-a,y,z1)],[(0,1,2,3)]);pose(o,m,0,False);return gr(o,g)
# ---------- sol, mur du fond ----------
box(0,6,-.3,80,80,.3,sol,0,lisse=False)
LM,HM,ZM,YM=8.6,3.9,2.25,4.0
box(0,YM+1.2,0,40,.3,11,anthra,0,lisse=False)
# le mur d'images et son cadre de laiton
dalle(0,YM-.02,ZM,ZM+HM,LM,ecran,'mur');box(0,YM+.22,ZM-.14,LM+.34,.44,HM+.28,noir,.03)
for x in(-1,1):box(x*(LM/2+.085),YM-.05,ZM-.13,.09,.1,HM+.26,laiton,.012)
for z in(ZM-.085,ZM+HM+.085):box(0,YM-.05,z-.045,LM+.26,.1,.09,laiton,.012)
# lambris de noyer sous le mur d'images : panneaux à cadres, plinthe et cimaise de laiton
YL=YM-.12
box(0,YL+.3,0,LM+3.4,.5,ZM-.14,noyer2,.0)
n=12;lp=(LM+3.2)/n
for i in range(n):
    x=-(LM+3.2)/2+lp*(i+.5)
    box(x,YL+.03,.22,lp-.12,.05,ZM-.62,noyer,.02);box(x,YL+.005,.34,lp-.36,.03,ZM-.86,noyerH,.015)
box(0,YL+.02,0,LM+3.4,.08,.16,noir,.01);box(0,YL+.0,.16,LM+3.4,.03,.025,laiton,.006);box(0,YL+.0,ZM-.3,LM+3.4,.04,.035,laiton,.008)
gr(box(0,YL-.02,ZM-.2,LM+.2,.02,.03,led,.004),'mur')
# ---------- grands rideaux de velours de chaque côté ----------
def rideau(x0,x1,y,z0,z1,m,plis=9,amp=.16,seed=0):
    rr=random.Random(seed);nx=plis*14;nz=30;V=[];F=[]
    ph=[rr.uniform(0,6.28) for _ in range(4)]
    for j in range(nz+1):
        t=j/nz;z=z0+(z1-z0)*t
        for i in range(nx+1):
            s=i/nx;a=s*plis*2*PI
            d=amp*(.62*math.sin(a+ph[0])+.25*math.sin(2*a+ph[1]+t*1.3)+.13*math.sin(3.7*a+ph[2]))*(1.0-.25*t)
            V.append((x0+(x1-x0)*s+.02*math.sin(a*.5+ph[3]+t*2),y+d,z))
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i;F.append((a,a+1,a+nx+2,a+nx+1))
    o=objet('rideau',V,F);return pose(o,m,0,True)
for s in(-1,1):
    rideau(s*(LM/2+.3),s*(LM/2+4.2),YM+.55,0,10.5,velours,plis=10,seed=3 if s<0 else 8)
# ---------- la rangée de drapeaux (inventés) le long du lambris ----------
PALETTE=['#c8102e','#f2c230','#1d4ed8','#0f8a4a','#f4f1ea','#e8731c','#0a8aa0','#7a2ea0','#141414','#e84a8a','#8fd0f0','#6b3a1a']
def drap_mat(col):
    k='drap'+col
    return mat(k,col,.55,sheen=.2,bump=.04,bs=400)
def drapeau(x,y,cols,sens,seed):
    rr=random.Random(seed);hp=2.12
    # mât, socle, pomme dorée
    cyl(x,y,0,.17,.035,laiton2,n=40,bev=.012);cyl(x,y,.03,.05,.07,laiton,n=24,bev=.01);cyl(x,y,0,.014,hp,laiton,n=14,bev=.002)
    boule(x,y,hp+.035,.04,laiton);tour([(0,0),(.022,.03),(.008,.075),(0,.13)],x,y,hp+.06,laiton,n=16)
    # l'étoffe : accrochée en haut du mât, elle retombe d'un côté en plis profonds qui s'ouvrent en éventail, et finit en biais
    ns,nt=64,40;V=[];F=[];M=[];ph=[rr.uniform(0,6.28) for _ in range(4)];nf=rr.uniform(2.4,3.0);L0=rr.uniform(1.12,1.24);cote=rr.choice((-1,1));ouv=rr.uniform(.36,.44)
    for j in range(nt+1):
        t=j/nt
        for i in range(ns+1):
            s=i/ns;w=.13+ouv*t**.75;a=s*nf*2*PI+ph[0]
            pli=math.sin(a)+.28*math.sin(2.1*a+ph[1]+t*2)
            px=x+cote*(.012+s*w)+.02*math.sin(t*4+ph[3])*t
            py=y-.03-(.018+.115*t)*(1+pli)*.5-.04*s*t
            L=L0+.3*s+.06*math.sin(a+ph[2])
            pz=hp-.03-t*L-.16*s*(1-t)**1.5
            V.append((px,py,pz))
    nb=len(cols)
    for j in range(nt):
        for i in range(ns):
            a=j*(ns+1)+i;F.append((a,a+1,a+ns+2,a+ns+1))
            u=(i+.5)/ns if sens=='v' else (j+.5)/nt
            M.append(min(nb-1,int(u*nb)))
    o=objet('drapeau',V,F)
    for c in cols:o.data.materials.append(drap_mat(c))
    for p,k in zip(o.data.polygons,M):p.material_index=k;p.use_smooth=True
    o.matrix_world=PILE[-1]@o.matrix_basis
    q=o.modifiers.new('e','SOLIDIFY');q.thickness=.004;q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=1
    return o
# couleurs et bandes choisies pour ne rappeler aucun drapeau existant, d'un pays ou d'une cause
DRAPEAUX=[('#0a8aa0','#f2c230','#0a8aa0'),('#7a2ea0','#e8731c'),('#141414','#2ec8c0','#141414'),('#e8731c','#141414','#2ec8c0'),('#6b3a1a','#f4f1ea','#e8731c'),('#8fd0f0','#6b3a1a'),
          ('#0f8a4a','#f6b8d0','#6b3a1a'),('#0a8aa0','#f4f1ea','#6b3a1a'),('#f2c230','#7a2ea0'),('#6b3a1a','#f2c230','#0a8aa0'),('#e84a8a','#141414'),('#2ec8c0','#e8731c','#f4f1ea'),('#7a2ea0','#b8e04a','#141414'),('#e8731c','#0a8aa0')]
nd=len(DRAPEAUX)
for i,cols in enumerate(DRAPEAUX):
    x=-5.55+i*11.1/(nd-1);drapeau(x,YL-.42,cols,'v' if i%3 else 'h',40+i)
# ---------- le pupitre de l'orateur, au premier plan à gauche ----------
XP,YP=-1.8,-1.9
with at(XP,YP,6):
    # fût galbé en noyer, joues de laiton, tablette inclinée
    box(0,0,0,.74,.5,.06,laque,.02);box(0,.02,.06,.6,.38,1.02,noyer,.03);box(0,-.2,.12,.5,.03,.9,noyerH,.012)
    cyl(0,-.222,.6,.15,.02,laiton,n=64,bev=.006,rot=(90,0,0));cyl(0,-.236,.6,.105,.012,laiton2,n=64,bev=.004,rot=(90,0,0))   # médaillon de laiton
    for s in(-1,1):box(s*.305,.02,.06,.025,.4,1.02,laiton,.008)
    box(0,.03,1.08,.84,.56,.05,noyerH,.02,rot=(-9,0,0));box(0,-.245,1.075,.84,.03,.075,laiton,.008,rot=(-9,0,0))
    # le bouquet de micros : cols de cygne, bonnettes de couleurs, deux micros de reportage à bague lumineuse
    def micro(x,y,h,col,penche,cube=None):
        b=(x,y,1.115);top=(x+penche*.05,y-.16,1.115+h)
        tube([b,(x,y,1.115+h*.55),(x+penche*.03,y-.06,1.115+h*.9),top],.007,caout)
        cyl(x,y,1.105,.022,.02,noir,n=16)
        d=Vector((penche*.25,-.8,.55)).normalized()
        PILE.append(PILE[-1]@Matrix.Translation(top)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
        cyl(0,0,-.02,.017,.1,noir,n=18,bev=.004);gr(cyl(0,0,.072,.019,.008,rouge,n=18,bev=.001),'pupitre')
        boule(0,0,.125,.042,mat('bonnette'+col,col,.98,bump=.5,bs=220),ech=(1,1,1.2))
        if cube:box(0,0,.01,.062,.062,.062,mat('cube'+cube,cube,.35,coat=.4),.006)
        PILE.pop()
    micro(-.24,.12,.30,'#1a1a1c',-1,'#f4f1ea');micro(-.11,.16,.36,'#c8102e',-.4);micro(.02,.17,.40,'#1a1a1c',0,'#1d4ed8');micro(.15,.16,.35,'#f2c230',.5);micro(.27,.12,.29,'#1a1a1c',1,'#0f8a4a')
    # verre d'eau et carafe
    cyl(.31,-.05,1.118,.032,.11,verre,n=28);cyl(.31,-.05,1.121,.028,.07,eau,n=28)
# ---------- la cabine de l'interprète, à droite ----------
XC,YC,LC,PC,HC=2.62,.55,1.86,1.5,2.08
with at(XC,YC,0):
    y0=0;xa,xb=-LC/2,LC/2
    box(0,PC/2,0,LC,PC,.07,noir,.01)                                  # socle
    box(0,.03,.07,LC,.06,.72,noyer2,.012);box(0,-.003,.12,LC-.2,.012,.6,noyerH,.01);box(0,-.008,.79,LC,.03,.03,laiton,.006)     # allège
    for s in(-1,1):
        box(s*(LC/2-.035),.03,.07,.07,.07,HC-.07,noir,.012)             # montants avant
        box(s*(LC/2-.02),PC/2,.07,.04,PC,HC-.07,anthra,.01)             # parois
    box(0,PC-.03,.07,LC,.06,HC-.07,anthra,.0)                           # fond
    for i in range(7):                                                  # mousse acoustique au fond
        for j in range(4):box(xa+.2+i*(LC-.4)/6,PC-.075,.95+j*.26,.22,.04,.22,mousse,.03)
    box(0,PC/2,HC-.16,LC+.06,PC+.06,.16,noir,.02)                       # toit
    box(0,-.045,.82,LC-.16,.012,HC-.16-.82+.0,verre,0,rot=(9,0,0),lisse=False)       # vitre inclinée : elle renvoie le sol sombre, pas les projecteurs
    # enseigne lumineuse au fronton, et voyant rouge
    ex0,ex1,ez0,ez1=-.62,.62,HC-.135,HC-.025
    gr(dalle(0,-.035,ez0,ez1,ex1-ex0,enseigne,'cabine'),'cabine');box(0,-.02,ez0-.012,ex1-ex0+.05,.03,ez1-ez0+.024,laiton2,.006)
    gr(box(.8,-.035,HC-.11,.07,.02,.06,rougeC,.01),'cabine')
    # pupitre de l'interprète : tablette, console, deux micros, lampe, casque, carafe
    ZT=.86
    box(0,.42,ZT-.04,LC-.14,.62,.04,noyerH,.01)
    box(-.05,.5,ZT,.62,.26,.07,noir,.012,rot=(14,0,0))
    for i in range(6):
        gr(box(-.29+i*.095,.43,ZT+.055,.03,.03,.012,voyant if i%2 else rougeC,.004,rot=(14,0,0)),'cabine')
    for xm in(-.42,.36):
        tube([(xm,.36,ZT),(xm,.34,ZT+.2),(xm,.24,ZT+.3),(xm,.16,ZT+.3)],.007,caout);cyl(xm,.11,ZT+.3,.018,.07,noir,n=14,rot=(90,0,0));cyl(xm,.36,ZT,.04,.012,noir,n=20)
    # lampe de bureau à abat-jour de laiton
    cyl(.68,.5,ZT,.07,.014,laiton2,n=24);tube([(.68,.5,ZT),(.68,.5,ZT+.3),(.64,.46,ZT+.42),(.56,.4,ZT+.44)],.008,laiton)
    tour([(.012,0),(.085,-.07),(.09,-.075),(.08,-.075),(.01,-.008)],.53,.38,ZT+.46,laiton,n=28,rot=(-20,-25,0))
    gr(boule(.525,.375,ZT+.415,.024,abat),'cabine')
    # casque posé sur son support
    cyl(-.72,.5,ZT,.05,.012,noir,n=20);cyl(-.72,.5,ZT,.008,.25,chrome,n=10)
    tube([(-.8,.5,ZT+.16),(-.8,.5,ZT+.24),(-.72,.5,ZT+.3),(-.64,.5,ZT+.24),(-.64,.5,ZT+.16)],.011,noir)
    for s in(-1,1):cyl(-.72+s*.085,.5,ZT+.15,.045,.03,cuir,n=20,rot=(0,90*s,0))
    cyl(.2,.3,ZT,.03,.1,verre,n=24);cyl(.2,.3,ZT+.003,.026,.06,eau,n=24)
    # fauteuil (dossier seul, vu de face)
    box(.02,.95,.55,.5,.1,.62,cuir,.05);cyl(.02,.95,.05,.02,.5,chrome,n=10)
info_cab=(XC,YC,ex0,ex1,ez0,ez1)
# ---------- lumières ----------
def L(g,*a,**k):return gr(lampe(*a,**k),g)
def spot(g,x,y,z,w,cible,angle=30,doux=.5,r=.12,col='#ffffff'):
    o=L(g,x,y,z,w,col,r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
ciel('#0a0d18',.015);S.world.lightgroup='amb'
L('amb',0,-4,9.5,260,'#dfe4ff',type='AREA',taille=14)
# rideaux : rasants chauds par le bas, froids par le haut
for s in(-1,1):
    for i in range(3):
        x=s*(LM/2+.9+i*1.25);spot('amb',x,YM-.5,.15,900,(x,YM+.5,7),62,.9,.1,'#ffb060');spot('amb',x,YM-1.4,9.6,700,(x,YM+.4,3),50,.9,.2,'#5a7cff')
# drapeaux et lambris : une rampe de petits projecteurs chauds, un par drapeau
for i in range(nd):
    x=-5.55+i*11.1/(nd-1);spot('amb',x,YL-1.6,2.2,44,(x,YL-.3,1.1),58,.8,.05,'#ffe2b8')
    spot('amb',x,YL-.75,.06,26,(x,YL-.15,1.6),70,.9,.04,'#ffd9a0')
for sx in(-1,1):spot('amb',sx*7.5,YL-2.2,1.6,650,(0,YL-.3,1.2),150,.9,.3,'#ffe9cc')
# sol : contre-jours froids
for i in range(5):spot('amb',-5+i*2.5,3.0,6.4,420,(-4+i*2,-3,0),38,.8,.1,'#8fa8ff')
# pupitre : faible en ambiance, plein feu dans son groupe
spot('amb',XP-1.2,YP-3.5,5.5,260,(XP,YP,1.1),20,.7,.15,'#ffe8c8')
spot('pupitre',XP-1.6,YP-3.6,5.6,2600,(XP,YP+.1,1.15),17,.6,.12,'#fff0d8');spot('pupitre',XP+1.8,YP-3.2,5.6,1500,(XP,YP+.3,1.3),19,.6,.12,'#ffe6c4')
spot('pupitre',XP,YP+2.6,5.2,1100,(XP,YP+.3,1.0),24,.7,.1,'#cfdcff')
# cabine : très peu en ambiance, chaude dans son groupe
with at(XC,YC,0):
    L('amb',0,.6,HC-.25,5,'#ffe0b0',type='AREA',taille=.8)
    L('cabine',0,.55,HC-.22,150,'#ffd9a0',type='AREA',taille=1.1);L('cabine',.5,.36,ZT+.36,16,'#ffb070',r=.03)
# groupe « mur » : ce que le mur d'images jette sur la salle, en plus de la dalle elle-même
L('mur',0,YM-1.2,ZM+HM/2,900,'#ffffff',type='AREA',taille=7)
# flashs des photographes : de face, depuis le bas de la salle
for x,z,w in((-3.5,1.5,5200),(2.6,1.2,4200),(.2,2.0,3600)):L('flash',x,-8.2,z,w,'#f4f7ff',r=.08)
# ---------- caméra : à l'horizontale, cadrée par décalage, pour que le mur reste un rectangle droit ----------
yc,zc,LV,HAUT=-9.0,1.6,12.4,6.5
D=YM-yc;c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.matrix_world=Matrix.Translation((0,yc,zc))@Matrix.Rotation(PI/2,4,'X');c.sensor_width=36;c.lens=36*D/LV;c.sensor_fit='HORIZONTAL';c.clip_start=.3
HV=LV*9/16;mz=HAUT-HV/2;c.shift_y=(mz-zc)/LV
W,H=int(1920*ECH),int(1080*ECH)
def proj(x,y,z):
    d=y-yc;return[round(.5+x*D/d/LV,5),round(.5-(zc+(z-zc)*D/d-mz)/HV,5)]
info={'mur':proj(-LM/2,YM-.02,ZM+HM)+proj(LM/2,YM-.02,ZM),'enseigne':proj(XC+ex0,YC-.035,ez1)+proj(XC+ex1,YC-.035,ez0),
      'vitre':proj(XC-LC/2+.08,YC+.035,HC-.18)+proj(XC+LC/2-.08,YC+.035,.82),'pupitre':proj(XP,YP,1.5),'sol':proj(0,YM-.4,0)[1]}
# ---------- rendu : un groupe de lumière par image, débruité ----------
S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.use_denoising=False;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=5;q.transmission_bounces=8;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
VL.cycles.denoising_store_passes=True;S.render.resolution_x=W;S.render.resolution_y=H;S.render.use_persistent_data=False;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='salle_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);it=fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.filepath=SORTIE+'/salle_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/salle.json','w'));print(json.dumps(info))
