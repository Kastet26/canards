"""Ni oui ni non : le bureau de l'interrogatoire, vu exactement du dessus, calculé d'avance avec Blender (module Python bpy, rendu Cycles).
   Une seule image, plus large que l'écran (3:2) pour convenir au 16:9 comme au 4:3. Les lumières sont séparées en trois groupes
   que l'écran du jeu dose en direct :
     amb    = la pièce la nuit : le jour bleu d'un store, le cadran du vumètre
     lampe  = la lampe de bureau, qui s'allume quand un invité passe sur le gril
     alerte = le gyrophare du buzz (calculé en blanc, rougi par le jeu)
   Les deux bobines du magnétophone sont rendues à part, sur fond transparent : l'écran les fait tourner.
   Sorties : bureau_<groupe>.exr, bobine_<g|d>_<amb|lampe>.exr et bureau.json (la place de chaque objet, en mètres : le jeu y écrit).
   SPP=échantillons  ECH=échelle  python bureau.py dossier_de_sortie"""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector,Matrix
from kit import *
SPP=int(os.environ.get('SPP','220'));ECH=float(os.environ.get('ECH','1'));SORTIE=sys.argv[1] if len(sys.argv)>1 else '/tmp'
os.makedirs(SORTIE,exist_ok=True)
R=random.Random(11);vide();S=bpy.context.scene;VL=S.view_layers[0]
GROUPES=['amb','lampe','alerte']
for g in GROUPES:VL.lightgroups.add(name=g)
def gr(o,g):o.lightgroup=g;return o
LV=1.6;HV=LV*2/3                      # ce que voit la caméra, en mètres : 1,60 × 1,067

# ---------- matières ----------
noyer=bois('noyer','#4a2c17','#24130a',ru=.36,coat=.45,ech=.9)
cuir=mat('cuir','#143526',.52,bump=.35,bs=420,sheen=.25,var=.16)
dorure=mat('dorure','#c9a24a',.32,me=1)
papier=mat('papier','#f1e8d2',.82,var=.035,bs=7);papier2=mat('papier2','#e9dfc6',.85,var=.04,bs=9);carte=mat('carte','#f4efe2',.8,var=.03,bs=8)
kraft=mat('kraft','#b58d57',.84,bump=.08,bs=300,var=.1);isorel=mat('isorel','#3b2616',.6,bump=.1,bs=500,var=.12)
simili=mat('simili','#15161a',.55,bump=.4,bs=700);alu=mat('alu','#b4b7bb',.3,me=1,bump=.02,bs=900);aluf=mat('aluf','#6d7177',.34,me=1)
chrome=mat('chrome','#dfe2e6',.07,me=1);bakelite=mat('bakelite','#0d0d0f',.28,coat=.5);ivoire=mat('ivoire','#e9e2cf',.3,coat=.4)
rouge=mat('rouge','#a3161a',.3,coat=.5);flasque=mat('flasque','#cfccc2',.42,coat=.15);bande=mat('bande','#3a2315',.24,coat=.3)
noir=mat('noir','#060607',.6);email=mat('email','#0c0d10',.16,coat=.9);ceram=mat('ceram','#f1eee6',.16,coat=.8);cafe=mat('cafe','#1c0d06',.05,coat=1)
verre_r=mat('verre_r','#7c0f12',.08,coat=1)
def lum(nom,f,col):
    m=mat(nom,'#ffffff',.6);b=m.node_tree.nodes['Principled BSDF'].inputs;b['Emission Color'].default_value=(*lin(col)[:3],1);b['Emission Strength'].default_value=f;b['Base Color'].default_value=lin(col);return m
cadran=lum('cadran',.55,'#f4dfa6');email_b=mat('email_b','#f3eedf',.35,coat=.5)

def anneau(r,l,h,z,m,x=0,y=0,n=96):
    V=[];F=[]
    for i in range(n):
        a=2*PI*i/n;c,s=math.cos(a),math.sin(a)
        for rr,zz in((r-l/2,z),(r+l/2,z),(r+l/2,z+h),(r-l/2,z+h)):V.append((x+rr*c,y+rr*s,zz))
    for i in range(n):
        j=(i+1)%n
        for q in range(4):F.append((i*4+q,i*4+(q+1)%4,j*4+(q+1)%4,j*4+q))
    return pose(objet('anneau',V,F),m,min(l,h)*.3,True,0,2)
def cercle(x,y,z,r,rt,m,n=40):
    return tube([(x+r*math.cos(2*PI*i/n),y+r*math.sin(2*PI*i/n),z) for i in range(n)],rt,m,ferme=True)

# ---------- le bureau, le sous-main en cuir ----------
box(0,0,-.06,3.2,2.4,.06,noyer,0)
box(0,0,0,1.46,.96,.004,cuir,.003)
for x,y,w,d in((0,.455,1.40,.004),(0,-.455,1.40,.004),(.70,0,.004,.914),(-.70,0,.004,.914)):box(x,y,.0038,w,d,.0006,dorure,.0002)

# ---------- la feuille du procès-verbal (le jeu y écrit la question) ----------
PAPIER=dict(x=0,y=.272,w=1.02,h=.31,rot=-.8)
with at(.012,.266,2.1):box(0,0,.004,1.02,.31,.0012,papier2,.0004)
with at(PAPIER['x'],PAPIER['y'],PAPIER['rot']):box(0,0,.0052,PAPIER['w'],PAPIER['h'],.0012,papier,.0004)

# ---------- à gauche : la chemise kraft et la fiche du suspect ----------
FICHE=dict(x=-.535,y=-.168,w=.245,h=.315,rot=5)
with at(-.535,-.165,5):
    box(0,0,.004,.29,.385,.003,kraft,.001);box(.09,.2,.004,.09,.03,.003,kraft,.001)          # la chemise et son onglet
    box(.004,-.006,.007,.29,.385,.0015,kraft,.0006,rot=(0,0,-1.5))
with at(FICHE['x'],FICHE['y'],FICHE['rot']):
    box(0,0,.0088,FICHE['w'],FICHE['h'],.0012,carte,.0004)
    # le trombone
    tube([(-.085,.165,.0108),(-.085,.125,.0108),(-.075,.118,.0108),(-.066,.125,.0108),(-.066,.172,.0108),(-.076,.18,.0108),(-.092,.172,.0108),(-.092,.135,.0108)],.0012,chrome)

# ---------- à droite : la planchette des mots interdits ----------
PLANCHE=dict(x=.535,y=-.178,w=.25,h=.31,rot=-4)
with at(.535,-.165,-4):
    box(0,0,.004,.29,.39,.005,isorel,.002)
    box(0,-.013,.009,PLANCHE['w'],PLANCHE['h'],.0012,papier,.0004)
    box(0,.168,.009,.12,.036,.011,chrome,.004);box(0,.176,.02,.07,.014,.006,aluf,.002);cyl(-.045,.168,.02,.005,.002,aluf);cyl(.045,.168,.02,.005,.002,aluf)

# ---------- au centre : le magnétophone à bandes ----------
MX,MY=0,-.115;BOB=[]                                   # centre de l'appareil ; BOB : les flasques, rendues à part
def bobine(x,y,rb):
    cyl(x,y,.053,.012,.022,chrome,n=24,bev=.003)                                    # l'axe
    cyl(x,y,.0545,rb,.009,bande,n=96,bev=.001)                                     # la bande enroulée
    cyl(x,y,.0545,.033,.0095,flasque,n=48,bev=.001)                                 # le noyau
    P=[anneau(.0965,.017,.0022,.0655,flasque,x,y),anneau(.036,.02,.0022,.0655,flasque,x,y),cyl(x,y,.0655,.019,.0045,aluf,n=36,bev=.001)]
    for k in range(3):
        a=math.radians(90+k*120);c,s=math.cos(a),math.sin(a)
        P.append(box(x+.066*c,y+.066*s,.0655,.05,.03,.0022,flasque,.0008,rot=(0,0,math.degrees(a))))
        P.append(cyl(x+.011*c,y+.011*s,.0698,.0032,.0012,noir,n=12,bev=.0003))
    return P
with at(MX,MY):
    box(0,0,.004,.62,.40,.045,simili,.014);box(0,0,.049,.592,.372,.004,alu,.004)
    for sx in(-1,1):
        for sy in(-1,1):cyl(sx*.281,sy*.171,.053,.0055,.0016,chrome,n=16,bev=.0006)
    BOB.append(bobine(-.155,.08,.080));BOB.append(bobine(.155,.08,.055))
    # le bloc des têtes, les guides et la bande tendue entre les deux bobines
    box(0,-.052,.053,.135,.038,.015,aluf,.005);box(0,-.052,.068,.09,.02,.002,alu,.001)
    for sx in(-1,1):cyl(sx*.098,-.045,.053,.0065,.017,chrome,n=20,bev=.002)
    def brin(a,b):
        dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy);box((a[0]+b[0])/2,(a[1]+b[1])/2,.0575,L,.0011,.0065,bande,.0002,rot=(0,0,math.degrees(math.atan2(dy,dx))))
    def tangente(c,r,p,cote):
        dx,dy=p[0]-c[0],p[1]-c[1];d=math.hypot(dx,dy);a=math.atan2(dy,dx)+cote*math.acos(r/d);return(c[0]+r*math.cos(a),c[1]+r*math.sin(a))
    brin(tangente((-.155,.08),.080,(-.105,-.045),-1),(-.1045,-.045));brin(tangente((.155,.08),.055,(.105,-.045),1),(.1045,-.045));brin((-.098,-.0518),(.098,-.0518))
    # le bandeau des commandes : vumètre, compteur, voyant, boutons, touches
    VU=dict(x=MX,y=MY-.128,w=.158,h=.074)
    box(0,-.128,.0525,.176,.092,.0035,bakelite,.003);box(0,-.128,.0558,VU['w'],VU['h'],.0012,cadran,.0004).lightgroup='amb'
    for sx in(-1,1):
        cyl(sx*.22,-.128,.053,.031,.02,bakelite,n=48,bev=.004);cyl(sx*.22,-.128,.073,.02,.003,chrome,n=36,bev=.001)
        box(sx*.22+.012,-.128+.012,.0755,.016,.003,.0012,rouge,.0004,rot=(0,0,45))
    COMPTEUR=dict(x=MX-.128,y=MY-.086,w=.062,h=.026);box(-.128,-.086,.0525,.07,.034,.0025,chrome,.002);box(-.128,-.086,.0535,.062,.026,.002,noir,.0006)
    VOYANT=dict(x=MX+.128,y=MY-.086,r=.011);cyl(.128,-.086,.053,.016,.004,chrome,n=32,bev=.0015);boule(.128,-.086,.057,.011,verre_r,ech=(1,1,.55))
    for i in range(5):box(-.1+i*.05,-.183,.053,.043,.028,.011,rouge if i==4 else ivoire,.004)
# la bobine qui dépasse : petite étiquette de marque
REELS=[dict(x=MX-.155,y=MY+.08,r=.107),dict(x=MX+.155,y=MY+.08,r=.107)]

# ---------- en haut à droite : le chronomètre ----------
CHRONO=dict(x=.61,y=.292,r=.0615)
cyl(CHRONO['x'],CHRONO['y'],.004,.076,.02,chrome,n=96,bev=.006);anneau(.0685,.011,.004,.0225,chrome,CHRONO['x'],CHRONO['y'])
cyl(CHRONO['x'],CHRONO['y'],.0236,.064,.0012,email_b,n=96,bev=.0003)
with at(CHRONO['x'],CHRONO['y']):
    box(0,.084,.006,.02,.02,.014,chrome,.004);cyl(0,.097,.006,.013,.014,chrome,n=32,bev=.003);cercle(0,.118,.013,.019,.0028,chrome)
    for a in(-38,38):
        with at(0,0,a):box(0,.082,.008,.012,.014,.01,chrome,.003)

# ---------- en haut à gauche : la lampe de bureau ----------
LAMPE=dict(x=-.615,y=.35)
tete=tour([(0,.43),(.03,.43),(.052,.415),(.086,.35),(.09,.338),(.086,.338),(.05,.405),(0,.415)],LAMPE['x'],LAMPE['y'],0,email,n=64)
bras=tube([(LAMPE['x'],LAMPE['y'],.43),(-.70,.44,.50),(-.82,.56,.46),(-1.0,.74,.2)],.009,chrome)
rot=cyl(LAMPE['x'],LAMPE['y'],.425,.02,.02,chrome,n=32,bev=.004)
for o in(tete,bras,rot):o.visible_shadow=False

# ---------- le café et les menottes ----------
with at(.712,.062):
    cyl(0,0,.004,.072,.009,ceram,n=64,bev=.004);tour([(0,.012),(.03,.012),(.043,.03),(.046,.07),(.0425,.07),(.04,.032),(.028,.018),(0,.018)],0,0,0,ceram,n=64);cyl(0,0,.05,.0415,.002,cafe,n=48,bev=.0004)
    tube([(.044,.012,.06),(.066,.02,.058),(.07,0,.05),(.066,-.02,.04),(.044,-.012,.035)],.0045,ceram)
with at(-.665,.128,18):
    for s in(-1,1):
        cercle(s*.056,0,.011,.04,.0058,chrome,n=48);box(s*.056,.043,.004,.036,.022,.013,chrome,.005);cyl(s*.056,.043,.017,.004,.001,noir,n=12,bev=.0003)
    for i,(x,a) in enumerate(((-.012,0),(0,90),(.012,0))):
        t=cercle(x,.043,.0075,.0085,.0018,chrome,n=20)
        if a:t.matrix_world=t.matrix_world@Matrix.Translation((x,.043,.0075))@Matrix.Rotation(PI/2,4,'X')@Matrix.Translation((-x,-.043,-.0075))

# ---------- lumières ----------
ciel('#000000',0)
def L(g,*a,**k):return gr(lampe(*a,**k),g)
# amb : une nappe froide très douce, et le jour d'un store qui raye le bureau
L('amb',0,0,2.2,5.5,'#8fa6d8',type='AREA',taille=3.2,cible=(0,0,0))
sol=L('amb',2.2,1.5,2.4,2.2,'#a9c2ff',type='SUN',taille=1.1,cible=(0,0,0))
dirv=Vector((2.2,1.5,2.4)).normalized()
for i in range(-16,17):
    o=box(0,0,0,.058,3.4,.004,noir,0);o.matrix_world=Matrix.Translation(dirv*.75)@Matrix.Rotation(math.radians(-32),4,'Z')@Matrix.Translation((i*.105,0,0))@Matrix.Rotation(math.radians(22),4,'Y')
    o.visible_camera=False;o.visible_diffuse=False;o.visible_glossy=False
# lampe : la flaque chaude sous l'abat-jour, et un faisceau large qui éclaire toute la feuille
L('lampe',LAMPE['x']+.04,LAMPE['y']-.03,.33,4.2,'#ffc27a',r=.05)
sp=L('lampe',-.72,.62,1.25,440,'#ffd9a0',type='SPOT',r=.07,cible=(.02,.15,0));sp.data.spot_size=math.radians(78);sp.data.spot_blend=.75
L('lampe',-.2,.3,1.6,5,'#ffcf96',type='AREA',taille=1.2,cible=(0,.05,0))
# alerte : rasante, depuis la droite, plus une nappe
a1=L('alerte',1.5,-.25,.55,120,'#ffffff',type='SPOT',r=.06,cible=(0,-.05,0));a1.data.spot_size=math.radians(70);a1.data.spot_blend=.6
L('alerte',.3,-.2,1.8,7,'#ffffff',type='AREA',taille=1.6,cible=(0,0,0))

# ---------- caméra : exactement au-dessus, sans perspective ----------
camera((0,0,3),(0,0,0),ortho=LV)
W,H=int(1920*ECH),int(1280*ECH)
info=dict(LV=LV,HV=round(HV,5),papier=PAPIER,fiche=FICHE,planche=PLANCHE,vu=VU,compteur=COMPTEUR,voyant=VOYANT,chrono=CHRONO,bobines=REELS,lampe=LAMPE,magneto=dict(x=MX,y=MY,w=.62,h=.40))

# ---------- rendu ----------
S.render.engine='CYCLES';q=S.cycles;q.samples=SPP;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.max_bounces=8;q.diffuse_bounces=3;q.glossy_bounces=4;q.transmission_bounces=4;q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False
S.render.resolution_x=W;S.render.resolution_y=H;S.render.use_persistent_data=False;S.view_settings.view_transform='Raw'
plats=[o for P in BOB for o in P]
# 1. les deux bobines seules, sur fond transparent, dans un cadre serré : une fois dans la nuit (lumières « amb »), une fois sous la lampe
q.use_denoising=True;q.denoiser='OPENIMAGEDENOISE';S.render.film_transparent=True;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.image_settings.color_depth='16'
autres=[o for o in bpy.data.objects if o.type in('MESH','CURVE') and o not in plats];vis={o:o.visible_camera for o in autres}
for o in autres:o.visible_camera=False
for etat in('amb','lampe'):
    for o in bpy.data.objects:
        if o.type=='LIGHT':o.hide_render=o.lightgroup!=etat
    cadran.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.55 if etat=='amb' else 0
    for nom,P,B in(('g',BOB[0],REELS[0]),('d',BOB[1],REELS[1])):
        for o in plats:o.visible_camera=o in P
        r=S.render;r.use_border=True;r.use_crop_to_border=True
        r.border_min_x=(B['x']-B['r'])/LV+.5;r.border_max_x=(B['x']+B['r'])/LV+.5;r.border_min_y=(B['y']-B['r'])/HV+.5;r.border_max_y=(B['y']+B['r'])/HV+.5
        r.filepath=f'{SORTIE}/bobine_{nom}_{etat}.exr';bpy.ops.render.render(write_still=True)
cadran.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.55
S.render.use_border=False;S.render.film_transparent=False
for o,v in vis.items():o.visible_camera=v
for o in bpy.data.objects:
    if o.type=='LIGHT':o.hide_render=False
# 2. le bureau sans les flasques : une image par groupe de lumières, débruitée
for o in plats:o.hide_render=True
q.use_denoising=False;VL.cycles.denoising_store_passes=True
nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='bureau_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
for g in GROUPES:
    dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
    nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB';S.render.image_settings.color_depth='8'
S.render.filepath=SORTIE+'/bureau_tout.png';bpy.ops.render.render(write_still=True)
json.dump(info,open(SORTIE+'/bureau.json','w'));print(json.dumps(info))
