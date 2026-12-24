"""Film « Nuit de Noël au jardin » : deux bonshommes de neige devant un chalet, la nuit.
   ECH=1 SPP=128 QUOI=tout|fond|calques python neige.py dossier_de_sortie
   Écrit le décor (fond.png), un calque par élément qui bouge et calques.json (rectangles et repères, en pixels du décor)."""
import sys,os,math,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
ECH=float(os.environ.get('ECH',1));SPP=int(os.environ.get('SPP',128));QUOI=os.environ.get('QUOI','tout');SORTIE=sys.argv[-1]
EXPO=.55
W,H=int(1920*ECH),int(1080*ECH);os.makedirs(SORTIE,exist_ok=True)
vide()

# ---------- matières ----------
neige=mat('neige','#eef2fb',ru=.62,sss=.55,bump=.5,bs=38)
neige.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(.35,.42,.55)
charbon=mat('charbon','#0b0b0d',ru=.78,bump=.5,bs=45)
carotte=mat('carotte','#e9731c',ru=.55,bump=.2,bs=30,var=.12)
feutre=mat('feutre','#131316',ru=.95,sheen=.7,bump=.1,bs=200)
ruban=mat('ruban','#b3161f',ru=.5,sheen=.4)
alu=mat('alu','#c4c8cc',ru=.3,me=1,bump=.04,bs=12)
bakelite=mat('bakelite','#141414',ru=.35)
laineR=mat('laineR','#b3202a',ru=.95,sheen=.8,bump=.6,bs=140)
laineV=mat('laineV','#1d7a48',ru=.95,sheen=.8,bump=.6,bs=140)
brindille=mat('brindille','#3b2a1d',ru=.85,bump=.5,bs=60,var=.2)
mur=bois('mur','#5a3a26','#7a5236',ru=.7,coat=0,ech=.5)
bardeau=mat('bardeau','#2a2320',ru=.8)
vitre=mat('vitre','#ffc56e',em=7)
vitre2=mat('vitre2','#ffb050',em=3)
blanc=mat('blanc','#e9e4da',ru=.6)
porte=bois('porte','#6b2b22','#7d3a2c',ru=.5,coat=.3,ech=.6,axe=1)
sapinM=mat('sapin','#10281b',ru=.85,bump=.8,bs=18,var=.3)
piquet=bois('piquet','#4a3526','#62483a',ru=.8,coat=0,ech=1.5,axe=1)
fonte=mat('fonte','#17191c',ru=.45,me=.9)
verreLant=mat('verreLant','#ffcf8a',em=14)
houx=mat('houx','#1c5a2c',ru=.5)
baie=mat('baie','#c01a22',ru=.3,coat=.6)
plumeB=mat('plumeB','#6b4f38',ru=.9,sheen=.5,bump=.3,bs=90)
plumeO=mat('plumeO','#e2601c',ru=.9,sheen=.5,bump=.3,bs=90)
plumeC=mat('plumeC','#e8e2d6',ru=.9,sheen=.5)
bec=mat('bec','#2a2420',ru=.4)

# ---------- le jardin ----------
bpy.ops.mesh.primitive_grid_add(x_subdivisions=220,y_subdivisions=220,size=90,location=(0,28,0))
sol=bpy.context.object;sol.data.materials.append(neige)
for p in sol.data.polygons:p.use_smooth=True
t=bpy.data.textures.new('dunes','CLOUDS');t.noise_scale=3.2;t.noise_depth=3
m=sol.modifiers.new('d','DISPLACE');m.texture=t;m.strength=.5;m.texture_coords='GLOBAL';m.mid_level=.62

def sapin(x,y,h,r):
    with at(x,y):
        cyl(0,0,0,r*.09,h*.2,brindille)
        n=12
        for i in range(n):
            f=i/(n-1);z=h*(.1+.7*f);rr=r*(1-.86*f)*(1+.12*math.sin(i*2.7+x));hh=h*.26*(1-.5*f)
            deforme(deforme(tour([(0,0),(rr,-.12*rr),(rr*.6,hh*.4),(0,hh)],0,0,z,sapinM,n=36,rot=(3*math.sin(i+x),3*math.cos(i*1.7),i*37)),.5,.6),.25,.2)
            deforme(tour([(rr*.3,hh*.36),(rr*.8,.02),(rr*.84,.08),(rr*.5,hh*.46),(0,hh*.96),(0,hh*.86)],0,0,z+.03,neige,n=36,rot=(3*math.sin(i+x),3*math.cos(i*1.7),i*37)),.45,.5)
for x,y,h,r in[(-10.5,13,7.5,2.6),(-12.5,17,9,3),(2.2,17,8.5,2.9),(5.2,14.5,7,2.5),(8.3,16.5,9.5,3.2),(11.5,13.5,7.5,2.6),(14.5,18,10,3.3),(-1.5,22,10,3.4),(-16,15,8,2.8),(0.6,19.5,7,2.4)]:sapin(x,y,h,r)

# le chalet, à gauche au fond
with at(-5.6,13.2):
    box(0,0,0,7.4,5,3.1,mur,bev=.03)
    for s in(-1,1):
        box(0,s*1.55,3.05,7.9,3.9,.16,bardeau,rot=(s*-38,0,0))
        deforme(box(0,s*1.5,3.2,7.9,3.75,.3,neige,bev=.12,rot=(s*-38,0,0),sub=2),.1,.6)
    # pignon de face caché par le toit : on bouche les deux triangles
    forme([(-3.7,0),(3.7,0),(0,0)],.01,mur)
    box(2.2,.9,4.1,.7,.7,1.9,mur,bev=.03);deforme(box(2.2,.9,6,.86,.86,.22,neige,bev=.1,sub=2),.05,.3)
    for wx in(-2.3,.2):
        box(wx,-2.52,1.15,1.25,.06,1.35,vitre,bev=0)
        box(wx,-2.56,1.15,1.45,.08,.1,blanc);box(wx,-2.56,2.42,1.45,.08,.1,blanc);box(wx,-2.56,1.78,1.3,.05,.05,blanc);box(wx,-2.56,1.15,.05,.05,1.35,blanc)
        for s in(-1,1):box(wx+s*.68,-2.56,1.15,.1,.08,1.37,blanc)
        deforme(box(wx,-2.62,1.02,1.6,.26,.16,neige,bev=.07,sub=2),.03,.2)
        lampe(wx,-3.1,1.8,160,'#ffb45e',r=.5)
    box(2.35,-2.52,0,1.05,.08,2.15,porte,bev=.02);box(2.35,-2.56,1.5,.4,.03,.4,vitre2,bev=0)
    bpy.ops.mesh.primitive_torus_add(major_radius=.24,minor_radius=.07,location=(0,0,0));c=bpy.context.object;c.matrix_basis=Matrix.Translation((2.35,-2.62,1.5))@Matrix.Rotation(PI/2,4,'X');pose(c,houx)
    # la guirlande du bord du toit
    cols=['#ff4030','#ffd040','#40c0ff','#50e070','#ff70c0']
    for i in range(30):
        boule(-3.7+i*.255,-3.05+.02*math.sin(i*1.3),2.72-.06*abs(math.sin(i*.9)),.045,mat('g'+str(i%5),cols[i%5],em=22))
    lampe(0,-3.3,2.5,60,'#ffa070',r=.6)

# la clôture
for i in range(-34,35):
    x=i*.42;hz=1.02+.05*math.sin(i*2.1)
    box(x,6.6,0,.16,.045,hz,piquet,bev=.01,rot=(0,0,2*math.sin(i*3.3)))
    deforme(box(x,6.6,hz-.02,.2,.09,.11,neige,bev=.04,sub=1),.03,.12)
for z in(.38,.82):box(0,6.66,z,30,.05,.1,piquet)

# la lanterne du jardin, derrière eux
with at(.25,2.7):
    cyl(0,0,0,.05,2.25,fonte);cyl(0,0,0,.13,.1,fonte)
    box(0,0,2.25,.3,.3,.04,fonte);box(0,0,2.29,.22,.22,.34,verreLant,bev=0)
    for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)):box(sx*.12,sy*.12,2.27,.025,.025,.38,fonte,bev=0)
    tour([(0,0),(.24,0),(.06,.16),(0,.2)],0,0,2.63,fonte,n=4,rot=(0,0,45))
    deforme(boule(0,0,2.78,.2,neige,ech=(1,1,.5)),.04,.2)
    lampe(0,0,2.46,900,'#ffb060',r=.16)

# ---------- les bonshommes ----------
REP={};CALQUES={}
def coal(p,r,graine=0):
    return deforme(boule(p[0],p[1],p[2],r,charbon,ech=(1,.8,.9),n=16),r*.35,r*1.2)
def sur(c,r,az,el):
    """point de la tête (centre c, rayon r) : az vers la droite du visage, el vers le haut ; le visage regarde -Y"""
    return(c[0]+r*math.sin(az)*math.cos(el),c[1]-r*math.cos(az)*math.cos(el),c[2]+r*math.sin(el))
BOUCHES={'sourire':[(u*.44,-.40+.17*u*u) for u in(-1,-.6,-.2,.2,.6,1)],
         'plat':[(u*.36,-.40) for u in(-1,-.5,0,.5,1)],
         'o':[(.17*math.cos(a),-.44+.12*math.sin(a)) for a in[i/7*2*PI for i in range(7)]],
         'grand':[(.27*math.cos(a),-.50+.22*math.sin(a)) for a in[i/9*2*PI for i in range(9)]],
         'triste':[(u*.42,-.33-.16*u*u) for u in(-1,-.6,-.2,.2,.6,1)]}
def bonhomme(nom,x,y,rot,r1,r2,r3,echarpe,bras_cote):
    G={'tete':[],'bouches':{},'bras':[],'echarpe':[],'chapeau':[]}
    with at(x,y,rot):
        deforme(deforme(boule(0,0,r1*.8,r1,neige,ech=(1,1,.88),n=96),.34,.55),.05,.1)
        z2=r1*1.5+r2*.72;deforme(deforme(boule(0,0,z2,r2,neige,ech=(1,1,.92),n=96),.26,.45),.04,.09)
        zt=z2+r2*.7+r3*.74;c=(0,0,zt)
        G['tete'].append(deforme(deforme(boule(0,0,zt,r3,neige,n=96),.13,.34),.03,.08))
        for i,(dz,dx) in enumerate([(.34,.02),(.02,-.02),(-.3,.03)]):coal((dx,-r2*math.cos(dz/r2*.9)-.005,z2+dz*r2*1.6),.05)
        for s in(-1,1):G['tete'].append(coal(sur(c,r3*.97,s*.36,.26),.052))
        p=sur(c,r3*.9,0,-.04)
        G['tete'].append(tour([(0,0),(.062,0),(.05,.12),(.022,.3),(0,.36)],p[0],p[1],p[2],carotte,n=20,rot=(92,0,6)))
        for k,L in BOUCHES.items():G['bouches'][k]=[coal(sur(c,r3*.98,a,e),.037) for a,e in L]
        # l'écharpe : un boudin autour du cou et un pan qui pend
        bpy.ops.mesh.primitive_torus_add(major_radius=r3*.72,minor_radius=.085,major_segments=48,minor_segments=14,location=(0,0,0));e=bpy.context.object
        e.matrix_basis=Matrix.Translation((0,0,zt-r3*.78))@Matrix.Rotation(math.radians(6),4,'X')@Matrix.Scale(1.25,4,(0,0,1));G['echarpe'].append(deforme(pose(e,echarpe),.03,.1))
        G['echarpe'].append(deforme(box(-bras_cote*.14,-r3*.74,zt-r3*.78-.52,.17,.06,.56,echarpe,bev=.025,rot=(-12,bras_cote*8,0),sub=1),.02,.1))
        # les bras : celui du côté de l'autre bonhomme bouge (calque), l'autre est dans le décor
        for s in(-1,1):
            ep=(s*r2*.82,0,z2+r2*.25);L=.95
            pts=[ep,(ep[0]+s*.35,-.08,ep[2]+.16),(ep[0]+s*.7,-.16,ep[2]+.24),(ep[0]+s*L,-.2,ep[2]+.42)]
            T=[tube(pts,.03,brindille,rs=[1.25,1,.8,.5])]
            m=pts[2];T.append(tube([m,(m[0]+s*.16,m[1]-.03,m[2]+.22),(m[0]+s*.2,m[1]-.05,m[2]+.36)],.017,brindille,rs=[1,.8,.4]))
            T.append(tube([pts[3],(pts[3][0]+s*.12,pts[3][1],pts[3][2]-.1)],.012,brindille))
            T.append(tube([pts[3],(pts[3][0]+s*.02,pts[3][1]-.02,pts[3][2]+.16)],.012,brindille))
            if s==bras_cote:G['bras']=T;REP[nom+'_epaule']=tuple((PILE[-1]@Vector(ep)))
        REP[nom+'_cou']=tuple(PILE[-1]@Vector((0,-r3*.3,zt-r3*.8)));REP[nom+'_bouche']=tuple(PILE[-1]@Vector(sur(c,r3,0,-.42)))
        REP[nom+'_nez']=tuple(PILE[-1]@Vector((p[0],p[1]-.36,p[2])));REP[nom+'_sommet']=tuple(PILE[-1]@Vector((0,0,zt+r3)))
        REP[nom+'_tete']=tuple(PILE[-1]@Vector(c))
        return G,c,r3
A,cA,rA=bonhomme('A',-1.72,0,30,.72,.5,.34,laineR,1)
B,cB,rB=bonhomme('B',1.78,.25,-30,.82,.58,.37,laineV,-1)
# A : le haut-de-forme, à part (il tombe)
with at(-1.72,0,30):
    z=cA[2]+rA*.86+.05
    with at(.03,.02,0,z):
        A['chapeau']=[tour([(0,0),(.4,0),(.41,.02),(.25,.045),(.235,.05),(.255,.42),(.24,.44),(0,.44)],0,0,0,feutre,n=48,rot=(-7,5,0)),
                      tour([(.243,.05),(.252,.05),(.258,.15),(.249,.15)],0,0,0,ruban,n=48,rot=(-7,5,0))]
# B : la casserole retournée, soudée à la tête
with at(1.78,.25,-30):
    z=cB[2]+rB*.8
    with at(0,0,20,z):
        B['tete']+=[tour([(.3,0),(.31,.005),(.285,.27),(.27,.285),(0,.29),(0,.275),(.262,.27),(.29,.01)],0,0,0,alu,n=48,rot=(6,-5,0)),
                    box(.52,.05,.2,.46,.045,.03,bakelite,bev=.012,rot=(0,-14,0))]
        REP['B_casserole']=tuple(PILE[-1]@Vector((0,0,.31)))
# le paquet de neige qui lui tombe dessus (posé à sa place finale)
with at(1.78,.25,-30):
    PAQUET=[deforme(boule(0,-.06,cB[2]+rB*.95+.34,.6,neige,ech=(1.12,1,.72),n=64),.2,.42),
            deforme(boule(-.3,-.3,cB[2]+rB*.5+.3,.3,neige,ech=(1,.9,.9),n=40),.1,.3),deforme(boule(.34,-.2,cB[2]+rB*.6+.28,.27,neige,n=40),.1,.3)]
# le rouge-gorge, posé sur la casserole
def oiseau(ouvert):
    O=[]
    with at(REP['B_casserole'][0],REP['B_casserole'][1],-70,REP['B_casserole'][2]+.1):
        O.append(boule(0,0,.03,.105,plumeB,ech=(1.25,1,1)));O.append(boule(.035,0,.015,.085,plumeO,ech=(1.05,.93,.95)))
        O.append(boule(.085,0,.115,.066,plumeB));O.append(boule(.105,0,.1,.05,plumeO,ech=(.9,.95,.85)))
        O.append(tour([(0,0),(.016,0),(0,.05)],.14,0,.115,bec,n=10,rot=(0,90,0)))
        for s in(-1,1):O.append(boule(.118,s*.042,.135,.011,charbon,n=10))
        O.append(box(-.19,0,.03,.14,.05,.012,plumeB,bev=.005,rot=(0,-16,0)))
        for s in(-1,1):
            O.append(tube([(.02,s*.03,-.07),(.03,s*.035,-.11)],.005,bec))
            if ouvert:O.append(box(-.02,s*.17,.07,.15,.24,.014,plumeB,bev=.006,rot=(s*-28,0,s*-12)))
            else:O.append(boule(-.03,s*.085,.035,.085,plumeB,ech=(1.15,.3,.75)))
        O.append(boule(.01,0,-.045,.07,plumeC,ech=(1.1,.9,.6)))
    return O
OIS={k:oiseau(k=='vol') for k in('pose','vol')}

# ---------- lumières et ciel ----------
w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;bg=N['Background']
co=N.new('ShaderNodeTexCoord');sep=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Generated'],sep.inputs[0])
ramp=N.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.48;ramp.color_ramp.elements[0].color=lin('#2c4372');ramp.color_ramp.elements[1].position=.95;ramp.color_ramp.elements[1].color=lin('#070d22');L.new(sep.outputs['Z'],ramp.inputs[0])
vo=N.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=140;L.new(co.outputs['Generated'],vo.inputs['Vector'])
st=N.new('ShaderNodeValToRGB');st.color_ramp.elements[0].position=0;st.color_ramp.elements[0].color=(9,9.5,11,1);st.color_ramp.elements[1].position=.028;st.color_ramp.elements[1].color=(0,0,0,1);L.new(vo.outputs['Distance'],st.inputs[0])
no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=40;L.new(co.outputs['Generated'],no.inputs['Vector'])
mu=N.new('ShaderNodeMixRGB');mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1;L.new(st.outputs[0],mu.inputs[1]);L.new(no.outputs[0],mu.inputs[2])
ad=N.new('ShaderNodeMixRGB');ad.blend_type='ADD';ad.inputs[0].default_value=1;L.new(ramp.outputs[0],ad.inputs[1]);L.new(mu.outputs[0],ad.inputs[2]);L.new(ad.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.55
lampe(7,9,9,3.2,'#9db8ff',type='SUN',taille=2.5,cible=(0,0,1))          # la lune, en contre-jour à droite
lampe(-3.5,-7,5,430,'#8fb0ff',type='AREA',taille=7,cible=(0,0,1.6))      # le bleu de la nuit, de face
lampe(4.5,-5,2.2,120,'#a9c2ff',type='AREA',taille=4,cible=(.5,0,1.7))
# la lune, dans le ciel à droite
boule(4.6,46,12.9,1.15,mat('lune','#e9f0ff',em=5.5))
cam=camera((0,-7.4,1.5),(0,0,1.95),lens=32);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=7.5;cam.data.dof.aperture_fstop=1.4

# ---------- rendus ----------
P=lambda n:os.path.join(SORTIE,n+'.png')
mobiles=A['tete']+A['chapeau']+A['bras']+A['echarpe']+B['tete']+B['bras']+B['echarpe']+PAQUET+OIS['pose']+OIS['vol']+[o for g in(A,B) for l in g['bouches'].values() for o in l]
jamais=PAQUET+OIS['pose']+OIS['vol']+[o for g in(A,B) for l in g['bouches'].values() for o in l]
if QUOI in('tout','fond'):
    rend_fond(P('fond'),W,H,mobiles,SPP,expo=EXPO,ombres=A['tete']+A['chapeau']+A['bras']+B['tete']+B['bras'])
if QUOI in('tout','calques'):
    S=max(48,SPP*2//3)
    SEULS=os.environ.get('NOMS','').split(',') if os.environ.get('NOMS') else None
    if SEULS and os.path.exists(os.path.join(SORTIE,'calques.json')):CALQUES.update(json.load(open(os.path.join(SORTIE,'calques.json')))['calques'])
    def calque(nom,objs,sans=jamais,spp=S):
        if SEULS and nom not in SEULS:return
        CALQUES[nom]=[round(v/ECH) for v in rend_calque(P(nom),W,H,objs,spp,expo=EXPO,sans=[o for o in sans if o not in objs])];print('calque',nom,CALQUES[nom],flush=True)
    calque('A_tete',A['tete']);calque('A_chapeau',A['chapeau']);calque('A_bras',A['bras']);calque('A_echarpe',A['echarpe'])
    calque('B_tete',B['tete']);calque('B_bras',B['bras']);calque('B_echarpe',B['echarpe'])
    for g,n in((A,'A'),(B,'B')):
        for k,l in g['bouches'].items():calque(n+'_bouche_'+k,l,spp=48)
    calque('paquet',PAQUET,sans=jamais+A['chapeau'])
    calque('oiseau_pose',OIS['pose'],spp=64);calque('oiseau_vol',OIS['vol'],spp=64)
    json.dump({'calques':CALQUES,'reperes':{k:[round(v/ECH,1) for v in point_ecran(p,W,H)] for k,p in REP.items()}},open(os.path.join(SORTIE,'calques.json'),'w'),indent=1)
print('fini')
