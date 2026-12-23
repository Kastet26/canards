"""Le grand plateau télé : le studio, calculé d'avance avec Blender (module Python bpy, rendu Cycles).
   Chaque plan est rendu une seule fois, mais les lumières sont séparées par groupes (ambiance, bandeaux LED, mur d'écran, contre-jours, face,
   public, cuves) : le jeu les recolore et les dose en direct. Sortie : une image en niveaux de gris par groupe, plus scene.json (places des écrans et des projecteurs).
   PLAN=large|face|finale  SPP=échantillons  ECH=échelle  python studio.py dossier_de_sortie"""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector,Matrix
from kit import *
PLAN=os.environ.get('PLAN','face');SPP=int(os.environ.get('SPP','160'));ECH=float(os.environ.get('ECH','1'));SORTIE=sys.argv[1] if len(sys.argv)>1 else '/tmp'
R=random.Random(11);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','led','mur','dos','face']+(['cuveG','cuveD'] if PLAN=='finale' else ['pub'])
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g if g in GROUPES else '';return o
# ---------- matières ----------
noir=mat('noir','#0c0d10',.42);sombre=mat('sombre','#1b1d22',.5);metal=mat('metal','#8f959e',.28,me=1);acier=mat('acier','#5b6068',.35,me=1);laque=mat('laque','#0a0b0e',.12,coat=1)
fin=mat('fin','#8a857d',.42,me=.35);pave=mat('pave','#15161a',.55);chrome=mat('chrome','#d8dce2',.09,me=1);or_=mat('or','#c9a25a',.22,me=1);caout=mat('caout','#101114',.7)
def solm(N,L,b,co):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.7;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector'])
    m=N.new('ShaderNodeMapRange');m.inputs[3].default_value=.07;m.inputs[4].default_value=.2;L.new(n.outputs[0],m.inputs[0]);L.new(m.outputs[0],b.inputs['Roughness'])
sol=mat('sol','#0d0e12',.12,coat=.6,tex=solm)
def lum(nom,f):
    m=mat(nom,'#ffffff',.5);b=m.node_tree.nodes['Principled BSDF'].inputs;b['Emission Color'].default_value=(1,1,1,1);b['Emission Strength'].default_value=f;b['Base Color'].default_value=(.02,.02,.02,1);return m
led=lum('led',7);ledd=lum('ledd',2.6);ecran=lum('ecran',1.5);lent=lum('lent',5)
# ---------- la scène : disque laqué, liseré, marches ----------
cyl(0,0,-.5,7.6,.5,laque,n=160,bev=.03);cyl(0,0,-.004,7.45,.012,sol,n=160,bev=.004)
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
anneau(7.56,.09,.05,-.12,led,'led');anneau(7.5,.05,.02,.0,or_)
for r in(2.2,3.6,5.2):anneau(r,.035,.006,.006,acier)
anneau(1.62,.045,.012,.006,ledd,'led')
for i in range(24):
    a=i/24*2*PI;box(math.cos(a)*4.4,math.sin(a)*4.4,.004,1.5,.02,.006,acier,0,(0,0,math.degrees(a)))
for k in range(3):cyl(0,0,-.5,7.95+.35*(2-k),.13*(k+1),noir,n=160)
for k in range(3):anneau(7.95+.35*(2-k)-.02,.03,.015,-.5+.13*(k+1)-.03,ledd,'led')
cyl(0,0,-.52,40,.02,pave,n=48)
# ---------- le mur d'écran et l'estrade au bandeau ----------
LM,HM,ZM,YM=10.5,5.0,1.2,5.5           # largeur, hauteur, bas et profondeur du mur
LB,ZB0,ZB1,YB=9.56,.242,1.143,4.2      # bandeau des candidats
def dalle(x,y,z0,z1,w,m,g):
    a=w/2;o=objet('dalle',[(x-a,y,z0),(x+a,y,z0),(x+a,y,z1),(x-a,y,z1)],[(0,1,2,3)]);pose(o,m,0,False);return gr(o,g)
dalle(0,YM-.02,ZM,ZM+HM,LM,ecran,'mur');box(0,YM+.2,ZM-.1,LM+.24,.4,HM+.2,noir,.03)
for x in(-1,1):box(x*(LM/2+.09),YM-.06,ZM-.1,.12,.12,HM+.2,metal,.02);gr(box(x*(LM/2+.19),YM-.03,ZM-.1,.035,.05,HM+.2,led,.005),'led')
for z in(ZM-.09,ZM+HM+.09):box(0,YM-.06,z-.06,LM+.3,.12,.12,metal,.02)
gr(box(0,YM-.03,ZM+HM+.17,LM+.42,.05,.035,led,.005),'led')
box(0,(YB+YM)/2+.05,0,12.4,YM-YB+.1,ZB1+.03,laque,.03);dalle(0,YB-.012,ZB0,ZB1,LB,ecran,'mur')
gr(box(0,YB-.02,ZB1+.005,12.3,.03,.02,led,.002),'led');gr(box(0,YB-.02,.05,12.3,.03,.03,ledd,.002),'led')
for x in(-1,1):box(x*(LB/2+.05),YB-.02,ZB0-.03,.06,.05,ZB1-ZB0+.06,metal,.01)
# ---------- arches derrière le mur, ailes à lamelles ----------
def arche(r,y,ep,prof,m,strip=True,zc=1.6):
    V=[];F=[];n=96
    for i in range(n+1):
        a=PI*i/n;c,s=math.cos(a),math.sin(a)
        for rr,yy in((r-ep/2,y),(r+ep/2,y),(r+ep/2,y+prof),(r-ep/2,y+prof)):V.append((rr*c*1.18,yy,zc+rr*s))
    for i in range(n):
        for q in range(4):F.append((i*4+q,i*4+(q+1)%4,(i+1)*4+(q+1)%4,(i+1)*4+q))
    pose(objet('arche',V,F),m,0,False)
    if strip:
        c=tube([((r-ep/2-.02)*math.cos(PI*i/48)*1.18,y-.02,zc+(r-ep/2-.02)*math.sin(PI*i/48)) for i in range(49)],.022,led);gr(c,'led')
    for x in(-1,1):box(x*r*1.18,y+prof/2,-.5,ep*1.18,prof,zc+.5,m,0)
for i,r in enumerate((6.3,7.5,8.8,10.2)):arche(r,6.3+i*.75,.5,.45,mat('arc','#4a4c55',.38,coat=.5) if i%2 else mat('arc2','#2c2e36',.3,coat=.6))
box(0,10.2,-.5,46,.3,14,mat('fond','#3a3d48',.85),0)
for c in(-1,1):
    for i in range(15):
        a=math.radians(14+i*4.6);rr=10.4;x=c*rr*math.sin(a)*1.0+c*3.1;y=-rr*math.cos(a)+13.6
        box(x,y,-.3,.13,.5,5.6+1.6*math.sin(i*.42),fin,.02,(0,0,c*math.degrees(a)*.8))
        if i%3==1:gr(box(x-c*.22,y-.1,-.2,.03,.03,5.2+1.4*math.sin(i*.42),led,.004),'led')
# ---------- poutres et projecteurs ----------
def poutre(a,b,w=.34,m=acier):
    a,b=Vector(a),Vector(b);d=(b-a);n=max(2,int(d.length/.5));t=d.normalized();u=t.cross(Vector((0,0,1)));u=(u if u.length>.1 else Vector((1,0,0))).normalized();v=u.cross(t)
    P=[u*w/2+v*w/2,-u*w/2+v*w/2,-u*w/2-v*w/2,u*w/2-v*w/2]
    for p in P:tube([a+p,b+p],.026,m)
    for q in range(4):
        L=[a+d*(i/n)+P[(q+(i%2))%4] for i in range(n+1)]
        for i in range(n):tube([L[i],L[i+1]],.013,m)
LYRES=[]
def lyre(x,y,z,cible,taille=1):
    LYRES.append((x,y,z-.42*taille));d=(Vector(cible)-Vector((x,y,z-.35*taille))).normalized();q=d.to_track_quat('Z','Y').to_matrix().to_4x4()
    box(x,y,z-.16*taille,.3*taille,.24*taille,.14*taille,noir,.02)
    PILE.append(Matrix.Translation((x,y,z-.42*taille))@q@Matrix.Scale(taille,4))
    cyl(0,0,-.2,.13,.36,noir,.16,24);cyl(0,0,.155,.15,.02,chrome,n=24);gr(cyl(0,0,.17,.12,.012,lent,n=24),'dos');PILE.pop()
    for s in(-1,1):box(x+s*.2*taille,y,z-.5*taille,.04*taille,.12*taille,.38*taille,noir,.01)
Z=8.1
for y in(3.2,-1.4):
    poutre((-9,y,Z),(9,y,Z))
poutre((-7.6,4.4,Z-1),(7.6,4.4,Z-1),.3)
for x in(-9,9):poutre((x,-5,Z),(x,6,Z))
for i in range(9):lyre(-7.6+i*1.9,3.2,Z-.17,(-3.4+i*.85,-5,0))
for i in range(7):lyre(-7+i*7/3,-1.4,Z-.17,(-3+i,3,0),.95)
for i in range(6):lyre(-6.6+i*2.64,4.4,Z-1.15,(-8+i*3.2,-9,1),.8)
for x in(-9,9):
    for y in(-3.5,-.5,2.2,4.8):lyre(x,y,Z-.17,(0,0,0),.95)
# ---------- le public : des bustes tous différents, assis en gradins ----------
def bras(p,q,r):  # épaule, main levée
    return [p,((p[0]+q[0])/2*1.25,(p[1]+q[1])/2+.02,(p[2]+q[2])/2-.05),q]
def personne(k):
    r=random.Random(100+k);L=[];peau=mat('peau','#8a6a58',.6);tis=[mat('t%d'%i,c,.85) for i,c in enumerate(['#3a3f4c','#59403d','#2f4a45','#6b6458','#24262e'])][k%5];che=mat('chev%d'%(k%3),['#1a1513','#3a281c','#7a6248'][k%3],.55)
    e=r.uniform(.92,1.08);deb=len(bpy.data.objects);O=[]
    def aj(o):O.append(o);return o
    aj(boule(0,0,.30,.24,tis,(1.02*e,.62,1.35),n=20));aj(boule(0,0,.56,.21,tis,(1.12*e,.6,.55),n=20))
    aj(cyl(0,.01,.66,.062,.14,peau,n=14));aj(boule(0,.015,.875,.105,peau,(.86,1,1.18),n=20))
    h=k%5
    if h==0:aj(boule(0,-.012,.905,.112,che,(.9,1,1.05),n=18))
    elif h==1:aj(boule(0,-.02,.895,.118,che,(.95,1,1.1),n=18));aj(boule(0,-.05,.76,.11,che,(.98,.62,1.55),n=18))
    elif h==2:aj(boule(0,-.012,.90,.113,che,(.92,1,1.08),n=18));aj(boule(0,-.07,1.005,.05,che,n=14))
    elif h==3:aj(boule(0,-.005,.91,.125,che,(1.08,1.05,1.08),n=18))
    else:aj(boule(0,-.02,.90,.110,che,(.9,.95,1.02),n=18))
    m=k%4
    for s in(-1,1):
        ep=(s*.225*e,0,.57)
        if m==0:pts=[ep,(s*.30,.12,.42),(s*.05,.30,.60)]        # applaudit
        elif m==1:pts=[ep,(s*.34,.06,.80),(s*.27,.08,1.12)] if s>0 or k%8==1 else [ep,(s*.29,.05,.36),(s*.2,.24,.28)]
        elif m==2:pts=[ep,(s*.29,.10,.40),(s*.04,.28,.72)]
        else:pts=[ep,(s*.28,.04,.36),(s*.18,.25,.26)]
        aj(tube(pts,.05,tis,rs=[1.15,.95,.7]));aj(boule(*pts[-1],.052,peau,(.8,.9,1.2),n=12))
    c=bpy.data.collections.new('pers%d'%k)
    for o in O:
        for q in list(o.users_collection):q.objects.unlink(o)
        c.objects.link(o)
    return c
PERS=[personne(k) for k in range(20)]
def assis(x,y,z,rot,k):
    e=bpy.data.objects.new('p',None);e.instance_type='COLLECTION';e.instance_collection=PERS[k];S.collection.objects.link(e);s=R.uniform(.94,1.08);e.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Rotation(R.uniform(-.06,.06),4,'Y')@Matrix.Scale(s,4)
NR=9
for i in range(NR):
    r=9.3+i*.92;z=-.5+i*.36
    anneau(r+.18,.92,.36 if i else .02,z-.36 if i else -.5,noir,None,-178,-2,120);gr(anneau(r-.27,.02,.012,z-.012,ledd,None,-178,-2,120),'led')
    n=int(PI*r/.66)
    for j in range(n):
        a=math.radians(-176)+math.radians(172)*(j+.5+R.uniform(-.12,.12)+(i%2)*.4)/n;x,y=r*math.cos(a),r*math.sin(a)
        if abs(x)<(1.1 if PLAN=='large' else 3.2):continue
        if math.sin(a*1)>-.12 and i>6:continue
        if R.random()<.05:continue
        assis(x,y+.0,z+.38,math.atan2(-y+1,-x)-PI/2,R.randrange(20))
        box(x*1.012,y*1.012,z,.46,.42,.34,caout,.06,(0,0,math.degrees(a)+90))
# ---------- les cuves de la finale ----------
if PLAN=='finale':
    verre=mat('verre','#ffffff',.02,trans=1,ior=1.46);XC,YC,RC,ZC0,ZC1=4.92,1.0,.92,1.12,4.86
    for s,g in((-1,'cuveG'),(1,'cuveD')):
        with at(s*XC,YC):
            cyl(0,0,0,1.18,.16,laque,n=72);cyl(0,0,.14,1.06,.86,noir,n=72);cyl(0,0,.98,1.1,.12,metal,n=72);gr(anneau(1.19,.03,.03,.05,led,None),'led')
            tour([(RC,ZC0-.02),(RC,ZC1),(RC-.045,ZC1),(RC-.045,ZC0-.02)],0,0,0,verre,96)
            cyl(0,0,ZC1-.02,1.06,.16,metal,n=72);cyl(0,0,ZC1+.12,.86,.12,noir,n=72);cyl(0,0,ZC1+.22,.22,.34,acier,n=32);cyl(0,0,ZC1+.5,.34,.07,metal,n=32)
            for q in range(12):
                a=q/12*2*PI;cyl(math.cos(a)*1.0,math.sin(a)*1.0,ZC1+.13,.035,.05,chrome,n=10);cyl(math.cos(a)*1.02,math.sin(a)*1.02,1.09,.035,.05,chrome,n=10)
            for q in range(4):
                a=q/4*2*PI+PI/4;cyl(math.cos(a)*1.0,math.sin(a)*1.0,1.05,.032,ZC1-1.03,chrome,n=14)
            for z in(2.05,2.99,3.93):anneau(RC+.012,.03,.045,z,metal)
            tube([(-s*.0,.2,ZC1+.5),(0,.35,ZC1+1.1),(0,1.6,ZC1+1.5),(0,3.4,ZC1+1.5),(0,5,ZC1+1.5)],.11,acier)
            l=lum('fl'+g,1.0);o=gr(cyl(0,0,1.16,.7,3.55,l,n=40),g);o.visible_camera=False;o.visible_transmission=False
            box(-s*.28,-1.05,.17,1.72,.06,.8,noir,.02)
# ---------- lumières ----------
def L(g,*a,**k):return gr(lampe(*a,**k),g)
B='#ffffff'
ciel('#ffffff',.012);S.world.lightgroup='amb'
L('amb',0,-2,11,520,B,type='AREA',taille=14);L('amb',0,-12,7,160,B,type='AREA',taille=9)
def spot(g,x,y,z,w,cible,angle=30,doux=.5,r=.12):
    o=L(g,x,y,z,w,B,r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
for i in range(9):spot('dos',-7.6+i*1.9,3.2,Z-.7,1500,(-3.4+i*.85,-5,0),24)
for i in range(6):spot('dos',-6.6+i*2.64,4.4,Z-1.6,1300,(-8+i*3.2,-9,1),30)
for c in(-1,1):
    for i in range(0,15,2):
        a=math.radians(14+i*4.6);x=c*10.4*math.sin(a)+c*3.1;y=-10.4*math.cos(a)+13.6;spot('dos',x-c*.3,y-.7,-.3,160,(x,y+.1,4),50,.8,.05)
    for i in range(4):spot('dos',c*(7+i*1.4),6+i*.7,.1,420,(c*(6+i*1.2),7+i*.6,9),46,.8,.05)
# halo derrière le mur et rampes au pied des arches
for i in range(4):
    r=5.9+i*1.2
    for a in range(12,180,26):
        x=math.cos(math.radians(a))*r*1.18;z=1.6+math.sin(math.radians(a))*r;L('dos',x*.93,6.2+i*.75,1.6+(z-1.6)*.93,34,B,.12,cible=None)
for c in(-1,1):
    for i in range(4):spot('dos',c*(7.2+i*1.35),6.0+i*.75,-.35,700,(c*(6.4+i*1.2),6.6+i*.75,8),60,.9,.06)
    for i in range(5):spot('dos',c*(6.2+i*1.7),9.6,-.3,900,(c*(5.4+i*1.6),10.1,9),50,.9,.08)
for i in range(7):spot('face',-7+i*7/3,-1.4-6,Z,900,(-.8+i*.27,.2,0),17,.6)
spot('face',0,-11,9,2600,(0,3,1),34,.9,.3)
if PLAN=='finale':
    for s in(-1,1):spot('face',s*4.9,-7,8.4,1500,(s*4.92,1,1.6),24,.7,.25)
if PLAN!='finale':
    for i in range(8):
        a=math.radians(-170+i*160/7);spot('pub',5.5*math.cos(a),5.5*math.sin(a)-.5,Z-.4,900,(12.5*math.cos(a),12.5*math.sin(a),1.4),70,.9,.2)
    for c in(-1,1):spot('pub',c*7,-16,9.5,1500,(c*9,-6,1),80,.9,.4)
# ---------- caméras : toujours à l'horizontale, cadrées par décalage, pour que le mur reste un rectangle droit ----------
CAM={'face':(-9.0,2.6,12.5,6.46),'finale':(-11.0,2.6,17.5,6.95),'large':(-18.6,5.1,24.5,9.35)}[PLAN]  # y, hauteur, largeur vue au niveau du mur, haut du cadre 16/9 au niveau du mur
yc,zc,LV,HAUT=CAM;D=YM-yc;c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam
cam.matrix_world=Matrix.Translation((0,yc,zc))@Matrix.Rotation(PI/2,4,'X');c.sensor_width=36;c.lens=36*D/LV;c.sensor_fit='HORIZONTAL';c.clip_start=.3
mz=HAUT-LV*9/16/2;c.shift_y=(mz-zc)/LV
W,H=int(2048*ECH),int(1536*ECH)
def proj(x,y,z):
    d=y-yc;return[round(.5+x*D/d/LV,5),round(.5-(zc+(z-zc)*D/d-mz)/(LV*.75),5)]
info={'mur':proj(-LM/2,YM,ZM+HM)+proj(LM/2,YM,ZM),'bandeau':proj(-LB/2,YB,ZB1)+proj(LB/2,YB,ZB0),'sol':proj(0,YB,0)[1],'horizon':proj(0,1e5,zc)[1],
 'lyres':[proj(*p) for p in LYRES if p[1]>yc+1 and -.05<proj(*p)[0]<1.05 and proj(*p)[1]>-.05]}
if PLAN=='finale':info['cuves']=[proj(s*XC-RC,YC-.0,ZC1)+proj(s*XC+RC,YC,ZC0) for s in(-1,1)];info['plaques']=[proj(s*(XC-.28)-.86,YC-1.08,.95)+proj(s*(XC-.28)+.86,YC-1.08,.19) for s in(-1,1)]
# ---------- rendu : un groupe de lumière par image, débruité ----------
S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.015;q.use_denoising=False;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=4;q.transmission_bounces=8;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
VL.cycles.denoising_store_passes=True;S.render.resolution_x=W;S.render.resolution_y=H;S.render.use_persistent_data=False;S.view_settings.view_transform='Raw'
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name=PLAN+'_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);it=fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.filepath=SORTIE+'/'+PLAN+'_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/'+PLAN+'.json','w'));print(json.dumps(info))
