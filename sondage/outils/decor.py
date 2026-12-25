"""Le plateau du « sondage en or massif » : un décor de music-hall Art déco, noir et or.
   Au centre, le grand tableau (une alcôve de velours où le jeu pose ses lingots en direct), un soleil d'or derrière lui,
   un totem par équipe à gauche et à droite, un rideau gris que les lumières colorent, un sol laqué.
   Une image par groupe de lumières : le jeu les additionne avec la couleur et la force qu'il veut (voir ../decor.js).
   SPP=140 ECH=1 python decor.py rendus/      (ECH=.25 SPP=24 pour un essai d'une minute)"""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector,Matrix
from kit import *
SPP=int(os.environ.get('SPP','140'));ECH=float(os.environ.get('ECH','1'));SORTIE=sys.argv[1] if len(sys.argv)>1 else '/tmp'
R=random.Random(5);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','rid','or','tab','g','d','sol']
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g;return o
# ---------- mesures, partagées avec le jeu (img/scene.js) ----------
YC,ZC,LV,MZ=-11.0,2.6,12.8,3.05          # caméra : recul, hauteur ; largeur vue au niveau du tableau ; milieu du cadre 16/9
AX,AZ0,AZ1=3.22,.88,5.32                 # ouverture de l'alcôve
TX,TL,TZ0,TZ1=5.3,.92,.9,4.5             # totems : centre, demi-largeur du panneau, bas et haut du panneau
# ---------- matières ----------
laque=mat('laque','#08090c',.1,coat=1);noir=mat('noir','#0b0c0f',.45);velours=mat('velours','#0a0c18',.95,sheen=.25);mate=mat('mate','#07080b',.9)
for m_ in(velours,mate):m_.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.12
rideau=mat('rideau','#77757a',.82,sheen=1,bump=.05,bs=260)
or_=mat('or','#d9a441',.26,me=1);orp=mat('orp','#e3b04e',.14,me=1);bronze=mat('bronze','#8c5c24',.34,me=1);acier=mat('acier','#4c5058',.35,me=1)
def solm(N,L,b,co):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.3;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector'])
    m=N.new('ShaderNodeMapRange');m.inputs[3].default_value=.05;m.inputs[4].default_value=.17;L.new(n.outputs[0],m.inputs[0]);L.new(m.outputs[0],b.inputs['Roughness'])
sol=mat('sol','#0a0a0d',.1,coat=.7,tex=solm)
def lum(nom,f):
    m=mat(nom,'#ffffff',.5);b=m.node_tree.nodes['Principled BSDF'].inputs;b['Emission Color'].default_value=(1,1,1,1);b['Emission Strength'].default_value=f;b['Base Color'].default_value=(.02,.02,.02,1);return m
# ---------- sol, marches ----------
plan(0,-4,0,60,44,sol)
def anneau(r,l,h,z,m,cx=0,cy=0,n=160):
    V=[];F=[]
    for i in range(n):
        a=2*PI*i/n;c,s=math.cos(a),math.sin(a)
        for rr,zz in((r-l/2,z),(r+l/2,z),(r+l/2,z+h),(r-l/2,z+h)):V.append((cx+rr*c,cy+rr*s,zz))
    for i in range(n):
        j=(i+1)%n
        for q in range(4):F.append((i*4+q,i*4+(q+1)%4,j*4+(q+1)%4,j*4+q))
    return pose(objet('anneau',V,F),m,0,False)
for r,l in((2.3,.05),(2.48,.02),(3.7,.035),(5.4,.05),(5.56,.02)):anneau(r,l,.004,.002,or_,0,-4.2)
for i in range(24):
    a=2*PI*i/24;box(3.02*math.cos(a),-4.2+3.02*math.sin(a),.001,.5,.03,.004,or_,.001,rot=(0,0,math.degrees(a)))
box(0,-.5,0,9.6,3.0,.15,laque,.02);box(0,-.2,.15,8.9,2.4,.15,laque,.02)
for z,y,w in((.13,-2.0,9.6),(.28,-1.4,8.9)):
    box(0,y-.005,z,w+.02,.03,.025,orp,.006);gr(box(0,y+.012,z-.07,w-.3,.012,.035,lum('led',9),.002),'or')
# ---------- le tableau : meuble laqué, moulures dorées, alcôve de velours ----------
def cadre(x1,z0,z1,ep,y0,y1,m,bev=.012):
    """anneau rectangulaire : ouverture de demi-largeur x1 entre z0 et z1, épaisseur ep, de y0 (devant) à y1"""
    d=y1-y0;yc=(y0+y1)/2
    for s in(-1,1):box(s*(x1+ep/2),yc,z0-ep,ep,d,z1-z0+2*ep,m,bev)
    box(0,yc,z1,2*x1,d,ep,m,bev);box(0,yc,z0-ep,2*x1,d,ep,m,bev)
cadre(3.42,.68,5.52,.55,-.08,.78,laque,.02)                    # le meuble
cadre(AX,AZ0,AZ1,.2,-.2,.02,orp,.03)                           # la lèvre dorée de l'ouverture
cadre(3.5,.6,5.6,.05,-.15,.0,bronze,.012);cadre(3.62,.48,5.72,.035,-.12,.0,noir,.008);cadre(3.72,.38,5.82,.07,-.17,.0,or_,.02);cadre(3.9,.2,6.0,.07,-.11,.0,bronze,.012)
box(0,.74,.6,6.9,.06,5.0,velours,.0)                           # le fond
for s in(-1,1):box(s*3.44,.36,.66,.04,.76,4.88,velours,0)
box(0,.36,5.5,6.9,.76,.04,velours,0);box(0,.36,.66,6.9,.76,.04,velours,0)
ledt=lum('ledt',8)
for s in(-1,1):gr(box(s*3.37,.06,.9,.03,.04,4.4,ledt,.004),'tab')
gr(box(0,.06,5.45,6.5,.04,.03,ledt,.004),'tab');gr(box(0,.06,.72,6.5,.04,.03,lum('ledb',5),.004),'tab')
# fronton en gradins, médaillon
for i,(w,h) in enumerate(((5.2,.16),(3.6,.14),(2.0,.13))):box(0,.2,6.07+sum(q for _,q in((5.2,.16),(3.6,.14),(2.0,.13))[:i]),w,.5,h,laque if i%2==0 else or_,.02)
# ---------- le soleil d'or, derrière le tableau ----------
CX,CYS,CZ=0,1.05,3.1
def rayon(a,r0,r1,l0,l1,m,h=.13):
    c,s=math.cos(a),math.sin(a);n=(-s,c)
    P=lambda r,k,e:(CX+c*r+n[0]*k,CYS-e,CZ+s*r+n[1]*k)
    V=[P(r0,-l0,0),P(r0,l0,0),P(r1,-l1,0),P(r1,l1,0),P(r0,0,h*.6),P(r1,0,h)]
    return pose(objet('rayon',V,[(0,2,5,4),(4,5,3,1),(2,3,5),(0,4,1)]),m,0,False)
N=33
for i in range(N):
    a=math.radians(-24+228*i/(N-1));lg=i%2==0
    rayon(a,2.2,9.6 if lg else 7.2,.05,.17 if lg else .1,or_ if lg else bronze,.14 if lg else .09)
# ---------- les deux totems ----------
for s,g in((-1,'g'),(1,'d')):
    x=s*TX;neon=lum('neon'+g,11)
    box(x,.1,0,2.2,.5,5.05,laque,.03);box(x,-.165,TZ0-.12,2*TL+.24,.03,TZ1-TZ0+.24,mate,.01)
    for q in(-1,1):
        gr(box(x+q*(TL+.06),-.2,TZ0-.06,.05,.05,TZ1-TZ0+.12,neon,.02),g);box(x+q*1.04,-.17,.25,.07,.07,4.7,or_,.02)
    gr(box(x,-.2,TZ1+.035,2*TL+.17,.05,.05,neon,.02),g);gr(box(x,-.2,TZ0-.085,2*TL+.17,.05,.05,neon,.02),g)
    box(x,.1,5.05,1.9,.46,.2,or_,.03);box(x,.1,5.25,1.4,.42,.18,laque,.02);box(x,.1,5.43,.9,.38,.16,or_,.02)
    gr(boule(x,.1,5.59+.3,.3,lum('globe'+g,6)),g);box(x,-.3,0,2.5,.9,.22,laque,.02);box(x,-.76,.2,2.5,.03,.022,orp,.006)
    gr(lampe(x-s*.2,-1.6,2.6,260,'#ffffff',.5),g);gr(lampe(x,-.6,.5,60,'#ffffff',.3),g)
# ---------- rideau, cintres ----------
V=[];F=[];NX=900;X0=-15
for i in range(NX+1):
    x=X0+30*i/NX;y=2.0+.13*math.sin(x*7.3+1.7*math.sin(x*.9))+.05*math.sin(x*17.1+2)+.02*math.sin(x*41)
    V+=[(x,y,-.02),(x,y+.05*math.sin(x*3.1),10.5)]
for i in range(NX):F.append((2*i,2*i+2,2*i+3,2*i+1))
pose(objet('rideau',V,F),rideau,0,True)
box(0,2.6,0,34,.1,11,noir,0)
for y in(.95,):
    box(0,y,7.38,15,.07,.07,acier,.01);box(0,y,7.72,15,.07,.07,acier,.01)
    for i in range(31):box(-7.5+i*.5,y,7.38,.03,.03,.38,acier,.004,rot=(0,35 if i%2 else -35,0))
    for i in range(11):
        x=-6.5+i*1.3;cyl(x,y-.02,7.02,.13,.34,noir,n=24);gr(boule(x,y-.02,7.0,.085,lum('amp',30)),'or')
# ---------- lumières ----------
def L(g,*a,**k):return gr(lampe(*a,**k),g)
def spot(g,x,y,z,w,cible,angle=30,doux=.5,r=.12):
    o=L(g,x,y,z,w,'#ffffff',r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
B='#ffffff'
ciel('#ffffff',.008);S.world.lightgroup='amb'
L('amb',0,-4,11,700,B,type='AREA',taille=16,cible=(0,0,0));L('amb',0,-14,5,220,B,type='AREA',taille=10,cible=(0,0,3))
for i in range(17):
    x=-12.8+i*1.6;spot('rid',x,1.3,.12,520,(x+R.uniform(-.2,.2),2.1,9),62,.9,.08)
for i in range(9):
    x=-12+i*3;spot('rid',x,.9,9.6,700,(x,2.0,3.5),58,.9,.2)
L('or',0,-7.5,9.5,2600,B,type='AREA',taille=7,cible=(0,.8,4.8))
for s in(-1,1):L('or',s*8,-6,6.5,1100,B,type='AREA',taille=4,cible=(-s*1.5,1,4.5));spot('or',s*3.2,-5,8.6,1500,(s*4.6,.6,6.6),34,.8,.2)
for i in range(7):
    x=-4.5+i*1.5;spot('or',x,-.9,.34,34,(x*1.5,1.0,7.5),80,.9,.05)
L('tab',0,.1,5.2,60,B,type='AREA',taille=2.5,cible=(0,.7,3))
for i in(-1,0,1):spot('sol',i*2.6,-3.4,9.4,2100,(i*2.9,-3.6,0),30,.75,.2)
# ---------- caméra : à l'horizontale, cadrée par décalage, pour que le tableau reste un rectangle droit ----------
D=-YC;c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.matrix_world=Matrix.Translation((0,YC,ZC))@Matrix.Rotation(PI/2,4,'X');c.sensor_width=36;c.lens=36*D/LV;c.sensor_fit='HORIZONTAL';c.clip_start=.3;c.shift_y=(MZ-ZC)/LV
W,H=int(2048*ECH),int(1536*ECH)
info={'yc':YC,'zc':ZC,'lv':LV,'mz':MZ,'alcove':[-AX,AZ0,AX,AZ1],'totems':[[s*TX-TL,TZ0,s*TX+TL,TZ1] for s in(-1,1)],'groupes':GROUPES}
# ---------- rendu : un groupe de lumière par image, débruité ----------
S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.015;q.use_denoising=False;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=4;q.transmission_bounces=4;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
VL.cycles.denoising_store_passes=True;S.render.resolution_x=W;S.render.resolution_y=H;S.render.use_persistent_data=False;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='decor_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith('_'+g) or o.name.endswith(' '+g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);it=fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.filepath=SORTIE+'/decor_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/decor.json','w'));print(json.dumps(info))
