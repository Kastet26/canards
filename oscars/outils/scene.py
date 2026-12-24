"""Les Oscars de la soirée : la statuette et son décor, calculés avec Blender (Cycles).
   Une image par groupe de lumières : le navigateur les additionne en direct, chacune avec sa couleur et sa force (scene.js),
   ce qui fait vivre l'or toute la soirée et donne les ambiances de la cérémonie avec une seule prise de vue.
   La statuette est un dessin original : une muse en robe plissée qui brandit une étoile.
   ECH=1 SPP=220 python scene.py dossier_de_sortie          (ECH=.25 SPP=40 pour un essai rapide)
   SEULE=1 … : la statuette seule sur fond transparent (icônes, téléphone)"""
import sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix,Vector
from kit import *
SORTIE=os.path.abspath(sys.argv[-1]);ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',220));SEULE=bool(os.environ.get('SEULE'))
W,H=int(2048*ECH),int(1536*ECH);R=random.Random(5);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','rideau','cle','gauche','droite','contre','guirl']
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g;return o

# ---------- matières ----------
OR=mat('or','#ffc45a',.16,me=1,bump=.012,bs=260)
OR_MAT=mat('or mat','#f2b548',.34,me=1,bump=.03,bs=420)
def veines(N,L,b,co):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=9;n.inputs['Distortion'].default_value=2.4;L.new(co.outputs['Object'],n.inputs['Vector'])
    r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.485;e[0].color=(.004,.004,.005,1);e[1].position=.5;e[1].color=(.16,.145,.12,1);x=e.new(.515);x.color=(.004,.004,.005,1)
    L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
MARBRE=mat('marbre','#060606',.07,coat=.6)
LAQUE=mat('laque','#040404',.11,coat=.35,bump=.004,bs=30)
def velours(N,L,b,co):
    b.inputs['Sheen Roughness'].default_value=.38;b.inputs['Sheen Tint'].default_value=(1,.35,.3,1)
VELOURS=mat('velours','#5e0710',.92,sheen=1,bump=.05,bs=900,tex=velours)
FRANGE=mat('frange','#d9a23a',.42,me=1,bump=.2,bs=160)

# ---------- la statuette ----------
def interp(z,P):
    """profil lissé : P = [(z, valeur)…]"""
    if z<=P[0][0]:return P[0][1]
    for (a,va),(b,vb) in zip(P,P[1:]):
        if z<=b:
            t=(z-a)/(b-a);t=t*t*(3-2*t);return va+(vb-va)*t
    return P[-1][1]
RX=[(0,.090),(.012,.083),(.05,.061),(.11,.049),(.165,.052),(.20,.056),(.245,.038),(.29,.049),(.318,.055),(.335,.044),(.348,.019),(.372,.014)]
RY=[(0,.088),(.012,.081),(.05,.058),(.11,.045),(.165,.045),(.20,.046),(.245,.031),(.29,.038),(.318,.034),(.335,.027),(.348,.018),(.372,.014)]
PLI=[(0,.16),(.05,.13),(.12,.075),(.19,.03),(.235,0),(.4,0)]
def statuette():
    NT,NZ,NP=168,150,14;V=[];F=[];Z=.372
    for j in range(NZ+1):
        z=Z*j/NZ;rx,ry,pl=interp(z,RX),interp(z,RY),interp(z,PLI);dx=.006*math.sin(z/Z*2*PI)
        for i in range(NT):
            a=i/NT*2*PI;f=1+pl*(.5+.5*math.cos(NP*a+z*9))**1.6-pl*.5
            V.append((dx+rx*f*math.cos(a),ry*f*math.sin(a),z))
    for j in range(NZ):
        for i in range(NT):k=(i+1)%NT;F.append((j*NT+i,j*NT+k,(j+1)*NT+k,(j+1)*NT+i))
    F.append(tuple(range(NT))[::-1]);o=objet('robe',V,F);pose(o,OR)
    # tête, chignon, cou
    boule(.0,-.002,.404,.034,OR,ech=(.86,.98,1.12));boule(0,.029,.421,.017,OR);boule(0,0,.375,.015,OR,ech=(1,1,1.4))
    # épaules et bras levés
    for s in(-1,1):
        boule(s*.050,0,.320,.0175,OR)
        tube([(s*.050,0,.320),(s*.070,.002,.356),(s*.076,.0,.410),(s*.064,-.004,.462),(s*.044,-.006,.502),(s*.027,-.005,.530)],.0165,OR,rs=[1.05,.98,.88,.78,.66,.6])
        boule(s*.025,-.005,.534,.0108,OR,ech=(.9,.8,1.25))
    # l'étoile à facettes
    c=(0,-.004,.598);Re,Ri,e=.082,.034,.0155;V=[(c[0],c[1]-e,c[2]),(c[0],c[1]+e,c[2])];F=[]
    for i in range(10):
        a=PI/2+i*PI/5;r=Re if i%2==0 else Ri;V.append((c[0]+r*math.cos(a),c[1],c[2]+r*math.sin(a)))
    for i in range(10):k=(i+1)%10;F.append((0,2+k,2+i));F.append((1,2+i,2+k))
    o=objet('etoile',V,F);pose(o,OR,bev=.0012,lisse=False)
    # le socle : marbre noir, deux joncs dorés
    Zs=-.095
    tour([(0,0),(.076,0),(.088,-.004),(.096,-.012),(.100,-.020),(0,-.020)],0,0,0,OR_MAT,n=96)
    tour([(0,0),(.104,0),(.108,.004),(.108,.058),(.104,.062),(0,.062)],0,0,Zs+.013,MARBRE,n=96)
    tour([(0,0),(.116,0),(.120,.004),(.120,.011),(.114,.015),(0,.015)],0,0,Zs,OR_MAT,n=96)
    tour([(.1085,.0),(.1105,.002),(.1105,.016),(.1085,.018)],0,0,Zs+.034,OR_MAT,n=96)
    return Zs
Zs=statuette();HT=.680-Zs   # hauteur totale, du pied du socle à la pointe de l'étoile
# la statuette est posée sur le sol : tout le reste se règle par rapport à lui
SOL=Zs

if SEULE:
    ciel('#ffffff',.25)
    for x,y,z,w,t in((-1.3,-1.6,1.6,90,1.6),(1.5,-1.2,.9,60,1.2),(0,1.6,1.4,80,1)):
        l=lampe(x,y,z,w,'#fff4e0',type='AREA',taille=t,cible=(0,0,.3))
    # de grands panneaux sombres et clairs, pour que l'or ait de quoi se refléter
    for x,c in((-1.1,'#ff3a2a'),(1.2,'#2a0a10')):
        o=plan(x,-.3,.3,1.8,1.6,mat('p'+c,c,.9,em=.5));o.rotation_euler=(PI/2,0,PI/2);o.visible_camera=False
    hc=HT*1.07;camera((0,-4.2,SOL+HT*.52),(0,0,SOL+HT*.5),lens=27*4.2/hc*.999)
    S.camera.data.sensor_fit='VERTICAL';S.camera.data.sensor_height=27
    rend(SORTIE+'/statuette.png',int(720*ECH),int(1080*ECH),spp=SPP,alpha=True,look='AgX - Medium High Contrast');sys.exit()

# ---------- le décor : sol laqué, rideau de velours, guirlandes ----------
o=plan(0,4,SOL,40,40,LAQUE)
YR=3.3;NX,NZc=900,40;LR,HR=17,5.6;V=[];F=[]
def pli(x,z):
    return .13*math.sin(x*21+1.3*math.sin(x*3.1))+.05*math.sin(x*47+2)+.03*math.sin(x*9.7+z*.6)
for j in range(NZc+1):
    z=SOL+HR*j/NZc
    for i in range(NX+1):
        x=-LR/2+LR*i/NX+.9;V.append((x+.03*math.sin(z*1.7+x*5),YR+pli(x,z)*(1+.25*(1-j/NZc)),z))
for j in range(NZc):
    for i in range(NX):F.append((j*(NX+1)+i,j*(NX+1)+i+1,(j+1)*(NX+1)+i+1,(j+1)*(NX+1)+i))
pose(objet('rideau',V,F),VELOURS)
# guirlandes : de petites ampoules en festons devant le rideau, que le flou de l'objectif change en pastilles de lumière
AMP=mat('ampoule','#ffc98a',.4,em=60)
def feston(x0,x1,z0,z1,fl,y,n):
    for i in range(n):
        t=(i+.5)/n;x=x0+(x1-x0)*t;z=z0+(z1-z0)*t-fl*4*t*(1-t)
        gr(boule(x+R.uniform(-.02,.02),y+R.uniform(-.05,.05),z,.0115*R.uniform(.8,1.25),AMP,n=10),'guirl')
feston(-2.4,.5,SOL+1.42,SOL+1.22,.36,2.1,9);feston(.5,3.6,SOL+1.22,SOL+1.46,.40,1.9,10);feston(-1.8,1.7,SOL+.86,SOL+.96,.26,2.7,9);feston(1.2,4.0,SOL+.96,SOL+.84,.30,2.5,8)
for i in range(12):gr(boule(R.uniform(-2.2,3.8),R.uniform(1.4,2.9),SOL+R.uniform(.12,1.3),.009*R.uniform(.6,1.2),AMP,n=8),'guirl')

# ---------- lumières : chacune dans son groupe ----------
ciel('#ffffff',.018);S.world.lightgroup='amb'
C=(0,0,SOL+HT*.55)
def L(g,x,y,z,w,taille,cible=C,forme=None,glossy=True):
    o=lampe(x,y,z,w,'#ffffff',type='AREA',taille=taille,cible=cible);gr(o,g)
    if forme:o.data.shape='RECTANGLE';o.data.size,o.data.size_y=forme
    o.visible_glossy=glossy;return o
L('amb',.6,-1.5,3.4,60,3.2,cible=(.6,.6,SOL))
for x in(-4.2,-2.1,0,2.1,4.2,6.1):L('rideau',x,YR-.75,SOL+4.6,150,.6,cible=(x,YR+.1,SOL+.9),glossy=False)
for x in(-3.2,-1.1,1.1,3.2,5.3):L('rideau',x,YR-.5,SOL+.04,26,.3,cible=(x,YR+.1,SOL+2.2),glossy=False)
L('cle',-1.5,-2.6,SOL+2.3,300,1.25)
L('gauche',-1.25,-.55,SOL+.55,120,1,forme=(.34,1.7))
L('droite',1.15,-.9,SOL+.62,110,1,forme=(.30,1.6))
for s in(-1,1):L('contre',s*1.05,1.25,SOL+1.55,230,.5)

# ---------- prise de vue ----------
hc=HT/.60;lc=hc*4/3;D=3.9;cx=lc*.21;zb=SOL-.12*hc       # la statuette au tiers gauche, un peu de sol sous le socle
cam=camera((cx,-D,SOL+.30),(cx,0,SOL+.30),lens=74);cd=cam.data;cd.sensor_width=36;cd.lens=36*D/lc;cd.shift_y=((zb+hc/2)-(SOL+.30))/lc
cd.dof.use_dof=True;cd.dof.focus_distance=D;cd.dof.aperture_fstop=1.0;cd.dof.aperture_blades=0
info={'st':[round(.5-cx/lc,4),round(1-(SOL-zb)/hc,4),round(HT/hc,4)],'r':[W,H]}   # centre x du pied, y du pied, hauteur de la statuette (parts de l'image)

S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.use_denoising=False;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=5;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
VL.cycles.denoising_store_passes=True;S.render.resolution_x=W;S.render.resolution_y=H;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='scene_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.filepath=SORTIE+'/scene_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/scene.json','w'));print(json.dumps(info))
