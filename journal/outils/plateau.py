"""Le journal télévisé fou : le plateau du journal, calculé d'avance avec Blender (module Python bpy, rendu Cycles).
   Un seul plan, de face. Les lumières sont séparées en trois groupes, que l'écran du jeu dose et recolore en direct :
     amb    = le plateau tel quel (projecteurs, rétroéclairages bleus), en couleurs
     mur    = ce qu'éclairent le grand mur d'images et les liserés : teinté par la couleur de la rubrique
     alerte = les rampes du « fou rire », en rouge
   Sortie : une image EXR par groupe et plateau.json (place du mur et du bandeau du bureau dans l'image).
   SPP=échantillons  ECH=échelle  python plateau.py dossier_de_sortie"""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector,Matrix
from kit import *
SPP=int(os.environ.get('SPP','220'));ECH=float(os.environ.get('ECH','1'));SORTIE=sys.argv[1] if len(sys.argv)>1 else '/tmp'
R=random.Random(5);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','mur','alerte']
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g;return o
# ---------- matières ----------
noir=mat('noir','#0b0c10',.45);anthra=mat('anthra','#1a1d24',.5);metal=mat('metal','#9aa0aa',.26,me=1);acier=mat('acier','#5b6068',.34,me=1);laque=mat('laque','#07080b',.1,coat=1)
blanc=mat('blanc','#e9ebee',.22,coat=.6);chrome=mat('chrome','#d8dce2',.08,me=1);bleu=mat('bleu','#14244a',.4,coat=.3);ceram=mat('ceram','#f3f1ea',.18,coat=.8)
papier=mat('papier','#f1eee4',.7);verre=mat('verre','#dfeaf2',.03,trans=1,ior=1.46);caout=mat('caout','#0e0f12',.75)
def solm(N,L,b,co):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.3;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector'])
    m=N.new('ShaderNodeMapRange');m.inputs[3].default_value=.05;m.inputs[4].default_value=.17;L.new(n.outputs[0],m.inputs[0]);L.new(m.outputs[0],b.inputs['Roughness'])
sol=mat('sol','#0a0d16',.1,coat=.7,tex=solm)
def lum(nom,f,col=(1,1,1)):
    m=mat(nom,'#ffffff',.5);b=m.node_tree.nodes['Principled BSDF'].inputs;b['Emission Color'].default_value=(*col,1);b['Emission Strength'].default_value=f;b['Base Color'].default_value=(.02,.02,.02,1);return m
ecran=lum('ecran',1.7);led=lum('led',9);ledd=lum('ledd',3);bandeau=lum('bandeau',.35,(.12,.3,1));retro=lum('retro',.75,(.03,.14,1));retro2=lum('retro2',.42,(.04,.25,1));froid=lum('froid',5,(.75,.86,1))
def dalle(x,y,z0,z1,w,m,g):
    a=w/2;o=objet('dalle',[(x-a,y,z0),(x+a,y,z0),(x+a,y,z1),(x-a,y,z1)],[(0,1,2,3)]);pose(o,m,0,False);return gr(o,g)
# ---------- sol, estrade ronde ----------
box(0,6,-.3,70,70,.3,sol,0)
cyl(0,-.2,0,4.3,.13,laque,n=160,bev=.02);cyl(0,-.2,.128,4.18,.012,sol,n=160,bev=.004)
def anneau(r,l,h,z,m,g=None,a0=0,a1=360,n=160,cx=0,cy=0):
    V=[];F=[];ferme=a1-a0>=360;k=n if ferme else n+1
    for i in range(k):
        a=math.radians(a0+(a1-a0)*i/n);c,s=math.cos(a),math.sin(a)
        for rr,zz in((r-l/2,z),(r+l/2,z),(r+l/2,z+h),(r-l/2,z+h)):V.append((cx+rr*c,cy+rr*s,zz))
    for i in range(n):
        j=(i+1)%k
        for q in range(4):F.append((i*4+q,i*4+(q+1)%4,j*4+(q+1)%4,j*4+q))
    o=objet('anneau',V,F);pose(o,m,0,False)
    return gr(o,g) if g else o
anneau(4.31,.03,.05,.04,led,'mur',cy=-.2);anneau(3.2,.03,.006,.14,acier,cy=-.2);anneau(2.0,.03,.006,.14,acier,cy=-.2)
# ---------- le grand mur d'images ----------
LM,HM,ZM,YM=9.0,4.4,1.15,4.0
dalle(0,YM-.02,ZM,ZM+HM,LM,ecran,'mur');box(0,YM+.25,ZM-.12,LM+.3,.5,HM+.24,noir,.03)
for x in(-1,1):box(x*(LM/2+.07),YM-.05,ZM-.1,.1,.1,HM+.2,metal,.015)
for z in(ZM-.07,ZM+HM+.07):box(0,YM-.05,z-.05,LM+.24,.1,.1,metal,.015)
# socle laqué sous le mur, liseré et marche
box(0,YM+.1,0,LM+2.2,.9,ZM-.12,laque,.03);gr(box(0,YM-.36,ZM-.2,LM+2.2,.02,.035,led,.004),'mur');gr(box(0,YM-.36,.05,LM+2.2,.02,.03,ledd,.004),'mur')
for i in range(15):box(-LM/2+i*LM/14,YM-.355,.14,.03,.02,ZM-.42,acier,.004)
# fond de plateau : grand mur sombre à lames, rétroéclairé en bleu
box(0,YM+1.6,0,40,.3,10,anthra,0)
for i in range(-34,35):
    x=i*.42
    if abs(x)<LM/2+.6:continue
    box(x,YM+1.38,0,.2,.14,9,bleu if i%3 else noir,.02)
gr(dalle(-12,YM+1.44,0,9,14.6,retro,'amb'),'amb');gr(dalle(12,YM+1.44,0,9,14.6,retro,'amb'),'amb')
# ---------- ailes en biais de chaque côté : panneaux rétroéclairés, lames verticales, colonne lumineuse ----------
for s in(-1,1):
    with at(s*(LM/2+.75),YM-.4,s*28):
        # l'aile part du mur et vient vers la caméra
        with at(0,0,0):
            L_=3.4
            pose(objet('aile',[(0,0,0),(0,-L_,0),(0,-L_,7.2),(0,0,7.2)],[(0,1,2,3)] if s>0 else [(3,2,1,0)]),retro2,0,False).lightgroup='amb'
            for k in range(13):
                y=-.14-k*L_/13;box(-s*.07,y,0,.16,.11,7.2,noir if k%4 else acier,.015)
            for z in(1.15,2.6,4.05,5.5):box(-s*.09,-L_/2,z,.2,L_,.07,noir,.01)
            gr(box(-s*.2,-.02,0,.05,.05,7.2,led,.006),'mur');gr(box(-s*.2,-L_-.02,0,.05,.05,7.2,led,.006),'mur')
            box(-s*.1,-L_-.12,0,.3,.22,7.2,laque,.03)
# deux totems lumineux devant les ailes
for s in(-1,1):
    with at(s*6.9,1.2,s*-12):
        box(0,0,0,.62,.3,3.6,laque,.03);gr(box(0,-.16,.25,.46,.012,3.1,lum('totem',1.3,(.55,.75,1)),.003),'amb');gr(box(0,-.165,3.42,.62,.02,.03,led,.003),'mur')
# ---------- plafond : pont de projecteurs ----------
Z=6.35
for y in(-3.2,.4,3.2):
    for dz in(0,.34):tube([(-11,y,Z+dz),(11,y,Z+dz)],.03,acier)
    for i in range(44):
        x=-11+i*.5;tube([(x,y,Z),(x+.25,y,Z+.34),(x+.5,y,Z)],.012,acier)
def projo(x,y,z,cible,ech=1):
    d=(Vector(cible)-Vector((x,y,z))).normalized();M=Matrix.Translation((x,y,z))@d.to_track_quat('-Z','Y').to_matrix().to_4x4()
    PILE.append(M);cyl(0,0,-.34*ech,.13*ech,.34*ech,noir,.11*ech,n=20,bev=.01);o=cyl(0,0,-.345*ech,.1*ech,.008,froid,n=20,bev=0);o.lightgroup='amb';PILE.pop()
    tube([(x,y,z),(x,y,Z)],.018,acier)
for i in range(9):projo(-6.4+i*1.6,.4,Z-.18,(-2.4+i*.6,-2.2,1))
for i in range(7):projo(-6+i*2,3.2,Z-.18,(-4+i*1.33,-3,0),.9)
# ---------- le bureau du présentateur : plateau blanc, façade à bandeau lumineux, pieds laqués ----------
YD=-.55;LD=3.5
box(0,YD,0,LD-.1,.78,.1,laque,.02);gr(box(0,YD-.4,.012,LD,.02,.03,led,.004),'mur')
box(0,YD,.1,LD-.3,.6,.78,anthra,.02)
dalle(0,YD-.305,.2,.8,LD-.5,bandeau,'amb')                                # le bandeau défilant (dessiné par le jeu)
box(0,YD-.31,.8,LD-.38,.04,.06,chrome,.008);box(0,YD-.31,.14,LD-.38,.04,.06,chrome,.008)
for s in(-1,1):box(s*(LD/2-.2),YD-.31,.14,.06,.04,.72,chrome,.008)
box(0,YD+.02,.88,LD+.25,1.02,.07,blanc,.03,sub=0)
gr(box(0,YD-.47,.865,LD+.1,.012,.012,led,.003),'mur')
for s in(-1,1):box(s*(LD/2+.02),YD+.05,0,.12,.86,.88,blanc,.04)
# sur le bureau : tasse, feuilles, tablette, micro
ZT=.95
tour([(0,0),(.042,0),(.047,.01),(.047,.105),(.04,.105),(.04,.018),(0,.018)],-1.05,YD-.05,ZT,ceram,32);tube([(-1.0,YD-.05,ZT+.03),(-.965,YD-.05,ZT+.035),(-.955,YD-.05,ZT+.06),(-.965,YD-.05,ZT+.085),(-1.0,YD-.05,ZT+.085)],.008,ceram)
for k in range(5):box(.55+R.uniform(-.01,.01),YD-.1+R.uniform(-.01,.01),ZT+k*.0015,.21,.297,.0015,papier,0,(0,0,8+R.uniform(-4,4)))
box(1.15,YD-.02,ZT,.26,.19,.009,laque,.004,(0,0,-14))
tube([(-.2,YD+.12,ZT),(-.2,YD+.1,ZT+.12),(-.2,YD,ZT+.2),(-.2,YD-.08,ZT+.2)],.006,caout);cyl(-.2,YD-.13,ZT+.2,.014,.06,noir,n=14,rot=(90,0,0));cyl(-.2,YD+.12,ZT,.04,.012,noir,n=20)
cyl(-.62,YD+.15,ZT,.034,.19,verre,n=24);cyl(-.62,YD+.15,ZT+.004,.03,.12,mat('eau','#cfe6f5',.02,trans=1,ior=1.33),n=24)
# ---------- lumières ----------
def L(g,*a,**k):return gr(lampe(*a,**k),g)
def spot(g,x,y,z,w,cible,angle=30,doux=.5,r=.12,col='#ffffff'):
    o=L(g,x,y,z,w,col,r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
ciel('#0a1230',.02);S.world.lightgroup='amb'
L('amb',0,-3,9,320,'#dfe8ff',type='AREA',taille=12)
for i in range(5):spot('amb',-4+i*2,-5.5,6.2,900,(-1.2+i*.6,YD,.9),22,.7,.15,'#fff1dc')       # face, sur le bureau
for i in range(7):spot('amb',-6+i*2,3.0,6.1,520,(-5+i*1.66,-2.5,0),34,.8,.1,'#9db8ff')        # contre-jours froids sur le sol
for s in(-1,1):
    spot('amb',s*9.5,1,.2,1200,(s*8.4,3.6,6),70,.9,.2,'#2a5cff');spot('amb',s*7.5,-2,6.0,700,(s*6.8,1.2,1.5),30,.8,.2,'#cfe0ff')
# groupe « mur » : un peu de la couleur du mur sur le sol et le bureau, au-delà de ce que la dalle donne déjà
for s in(-1,1):spot('mur',s*8.5,2.6,.25,900,(s*7.6,3.4,6),60,.9,.2)
# groupe « alerte » : rampes au sol et projecteurs, tout en blanc ici, rougis par le jeu
for s in(-1,1):
    for i in range(4):spot('alerte',s*(5.6+i*1.1),2.4-i*1.1,.2,1500,(s*(5.9+i*.9),3.3-i*.9,6),64,.9,.15)
    spot('alerte',s*6,-4,6.2,2600,(s*2.2,-.6,.4),40,.9,.3)
spot('alerte',0,-6.5,6.2,2400,(0,YD,.8),30,.9,.3);L('alerte',0,2.5,6.2,900,'#ffffff',type='AREA',taille=8)
# ---------- caméra : à l'horizontale, cadrée par décalage, pour que le mur reste un rectangle droit ----------
yc,zc,LV,HAUT=-9.0,1.6,12.4,6.0     # recul, hauteur, largeur vue au niveau du mur, haut du cadre 16/9 au niveau du mur
D=YM-yc;c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.matrix_world=Matrix.Translation((0,yc,zc))@Matrix.Rotation(PI/2,4,'X');c.sensor_width=36;c.lens=36*D/LV;c.sensor_fit='HORIZONTAL';c.clip_start=.3
HV=LV*9/16;mz=HAUT-HV/2;c.shift_y=(mz-zc)/LV
W,H=int(1920*ECH),int(1080*ECH)
def proj(x,y,z):
    d=y-yc;return[round(.5+x*D/d/LV,5),round(.5-(zc+(z-zc)*D/d-mz)/HV,5)]
info={'mur':proj(-LM/2,YM-.02,ZM+HM)+proj(LM/2,YM-.02,ZM),'bandeau':proj(-(LD-.5)/2,YD-.305,.8)+proj((LD-.5)/2,YD-.305,.2),'sol':proj(0,YM-.4,0)[1]}
# ---------- rendu : un groupe de lumière par image, débruité ----------
S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.use_denoising=False;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=5;q.transmission_bounces=8;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
VL.cycles.denoising_store_passes=True;S.render.resolution_x=W;S.render.resolution_y=H;S.render.use_persistent_data=False;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='plateau_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);it=fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.filepath=SORTIE+'/plateau_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/plateau.json','w'));print(json.dumps(info))
