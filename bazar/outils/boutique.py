"""Le bazar de minuit : la boutique en 3D (Blender en module Python, rendu Cycles).
   Un comptoir, un présentoir de velours sous un projecteur, une caisse enregistreuse en laiton, des étagères de bric-à-brac.
   SPP=160 ECH=1 python boutique.py rendus/   écrit une image par groupe de lumières (amb, spot, lune, ens) et boutique.json (repères).
   objets.py importe ce fichier pour poser chaque objet du catalogue sur le présentoir, avec les mêmes lumières et la même caméra."""
import bpy,sys,os,math,json,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
GROUPES=['amb','spot','lune','ens']
ZC=.95;YP=.02;ZP=ZC+.078                      # dessus du comptoir, centre et dessus du présentoir
CAM=(0,-3.4,1.55);VISE=(0,0,1.40);FOCALE=35     # la caméra
LARG,HAUT=2880,1620
def gr(o,g):o.lightgroup=g;return o
def construit():
    R=random.Random(4);vide();S=bpy.context.scene;VL=S.view_layers[0]
    for g in GROUPES:VL.lightgroups.add(name=g)
    noyer=bois('noyer','#2c1a10','#4a2e1b',.36,.5);chene=bois('chene','#3d2817','#5e4028',.45,.3,ech=.8);plateau=bois('plateau','#3a2213','#5a3820',.22,.8,ech=.6)
    laiton=mat('laiton','#c79a45',.27,me=1,bump=.05,bs=160);laitonv=mat('laiton vieux','#a8843e',.42,me=1,bump=.25,bs=28,var=.18)
    velours=mat('velours','#520610',.84,sheen=.3,bump=.05,bs=400);velours.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value=(.75,.05,.09,1);rideau=mat('rideau','#0b322f',.85,sheen=.22,bump=.04,bs=300)
    mur=mat('mur','#16201f',.85,var=.12,bs=3);noir=mat('noir','#0a0a0c',.25,coat=.6);creme=mat('creme','#e9dcc0',.6);marbre=mat('marbre','#d9d4cc',.12,coat=.8,var=.2,bs=6)
    # ---------- les murs, le rideau ----------
    box(0,2.3,-.2,9,.1,4.4,mur,0);box(0,1.0,3.25,9,3,.1,mat('plafond','#0d0f10',.9),0)
    def pli(u,v):
        x=-1.42+2.84*u;f=.5+.5*v;return(x*(1-.05*(1-v))+.012*math.sin(v*5+x*3),1.93+f*(.07*math.sin(x*15.5)+.035*math.sin(x*37+1.3))+.02*math.sin(x*4),.5+v*2.7)
    grille(120,24,pli,rideau);cyl(-1.5,1.9,3.2,.022,3.0,laiton,rot=(0,90,0),n=16)
    for x in(-1.5,1.5):boule(x,1.9,3.2,.05,laiton)
    # ---------- les étagères ----------
    def bibelot(x,y,z,l):
        """un objet au hasard, de largeur l au plus"""
        t=R.choice('lllbbvvjgtcoh');P=['#5a1420','#123a2c','#14284a','#8a6420','#3a2414','#c9b88a','#6a2a14','#2a2a30','#7a8a6a','#a8502a']
        if t=='l':                                  # des livres
            a=x-l/2
            while a<x+l/2-.03:
                w=R.uniform(.022,.05);h=R.uniform(.16,.27);box(a+w/2,y+R.uniform(-.02,.02),z,w,R.uniform(.13,.17),h,mat('liv'+str(R.randrange(10)),R.choice(P),.6),.004,rot=(0,R.choice([0,0,0,4,-5]),0));a+=w+.003
        elif t=='b':                                # une bouteille
            r=R.uniform(.035,.05);h=R.uniform(.2,.3);tour([(0,0),(r,0),(r,h*.55),(r*.9,h*.66),(r*.3,h*.8),(r*.3,h),(0,h)],x,y,z,mat('bou'+str(R.randrange(5)),R.choice(['#1c3a22','#3a2408','#12243a','#4a3a10','#2a0a10']),.06,coat=1),n=20)
            cyl(x,y,z+h,r*.26,.02,mat('bouchon','#9a7a4a',.8),n=10,bev=.002)
        elif t=='v':                                # un vase
            r=R.uniform(.05,.08);h=R.uniform(.16,.28);tour([(0,0),(r*.6,0),(r,h*.35),(r*.8,h*.7),(r*.4,h*.88),(r*.55,h),(r*.45,h),(0,h*.9)],x,y,z,mat('vase'+str(R.randrange(6)),R.choice(['#1a4a5a','#e0d8c8','#7a2018','#c89a30','#2a3a6a','#3a5a3a']),.12,coat=1),n=28)
        elif t=='j':                                # un bocal de bonbons
            r=R.uniform(.05,.07);h=R.uniform(.13,.2);cyl(x,y,z,r,h,mat('bocalf','#a8c0b8',.05,coat=1),n=24,bev=.01);cyl(x,y,z+h,r*.9,.03,laitonv,n=24,bev=.006)
            for i in range(9):boule(x+R.uniform(-r,r)*.55,y-r*.7,z+R.uniform(.02,h-.02),.014,mat('bonbon'+str(i%4),['#d83a3a','#e8c83a','#3a9ad8','#58b858'][i%4],.3,coat=.5),n=8)
        elif t=='g':                                # un globe
            r=min(l*.42,R.uniform(.08,.11));cyl(x,y,z,r*.55,.02,noyer,n=20);cyl(x,y,z+.02,.012,r*.5,laiton,n=10);boule(x,y,z+r*1.45,r,mat('globe','#2a5a6a',.3,coat=.4,var=.5,bs=4));tore(x,y,z+r*1.45,r*1.08,.006,laiton,rot=(90,0,25),arc=.5,n=24,k=8)
        elif t=='t':                                # une boîte en fer
            w=R.uniform(.1,min(.2,l));h=R.uniform(.07,.14);box(x,y,z,w,R.uniform(.1,.15),h,mat('fer'+str(R.randrange(6)),R.choice(P),.3,me=.7,bump=.05),.008);box(x,y,z+h,w+.006,.14,.012,laitonv,.004)
        elif t=='c':                                # un chandelier
            cyl(x,y,z,.05,.012,laiton,n=20);tour([(0,0),(.016,0),(.01,.05),(.02,.09),(.008,.16),(.03,.2),(.03,.21),(0,.21)],x,y,z+.012,laiton,n=16);cyl(x,y,z+.222,.011,.09,mat('cire','#e8dcc0',.5,sss=.4),n=10,bev=.003)
        elif t=='o':                                # une pendule
            r=min(l*.45,R.uniform(.08,.12));box(x,y,z,r*2.2,.1,r*2.5,chene,.02);cyl(x,y-.052,z+r*1.3,r*.85,.012,creme,rot=(90,0,0),n=28,bev=.003);tore(x,y-.06,z+r*1.3,r*.86,.012,laiton,rot=(90,0,0),n=28,k=8)
            box(x,y-.068,z+r*1.3,.006,.004,r*.6,noir,0,rot=(0,35,0));box(x,y-.068,z+r*1.3,.006,.004,r*.42,noir,0,rot=(0,-80,0))
        else:                                       # une lanterne allumée
            box(x,y,z,.09,.09,.016,laitonv,.004);box(x,y,z+.016,.075,.075,.12,mat('verre lanterne','#ffd9a0',.2,em=.35),.004);tour([(0,0),(.062,0),(.02,.05),(.02,.06),(0,.06)],x,y,z+.136,laitonv,n=4,rot=(0,0,45))
            gr(lampe(x,y-.12,z+.08,R.uniform(3,6),'#ffb060',.03),'amb')
    for s in(-1,1):
        x0,x1=s*1.52,s*3.6;cx=(x0+x1)/2;lw=abs(x1-x0)
        box(cx,2.2,.85,lw,.04,2.2,mat('fond etagere','#1a100a',.7),0)
        for x in(x0,cx,x1):box(x,2.0,.85,.07,.42,2.25,noyer,.008)
        for i,z in enumerate([.95,1.39,1.83,2.27,2.71]):
            box(cx,2.0,z-.04,lw,.42,.04,chene,.006)
            if z>2.7:continue
            for k in range(2):
                a=(x0 if k==0 else cx)*s if False else min(x0,cx,x1)+k*lw/2+.08;b=a+lw/2-.16;x=a
                while x<b-.08:
                    l=min(R.uniform(.11,.24),b-x);bibelot(x+l/2,2.02+R.uniform(-.03,.03),z,l);x+=l+R.uniform(.0,.035)
        box(cx,1.98,2.92,lw+.1,.5,.09,noyer,.02)
    # ---------- le comptoir ----------
    box(0,.05,0,7.4,.84,ZC-.05,noyer,.01);box(0,.03,ZC-.05,7.6,.96,.05,plateau,.016)
    for i in range(7):
        x=-3.15+i*1.05;box(x,-.385,.2,.86,.03,.52,noyer,.02);box(x,-.395,.25,.7,.02,.42,chene,.03)
    box(0,-.4,.82,7.4,.03,.035,laiton,.01);box(0,-.4,.1,7.4,.04,.1,noyer,.01)
    # ---------- le présentoir ----------
    PRES=[tour([(0,0),(.33,0),(.335,.012),(.318,.022),(.30,.03),(.30,.05),(.292,.056),(0,.056)],0,YP,ZC,noyer,n=64),
          tore(0,YP,ZC+.041,.301,.006,laiton,n=64,k=8),
          cyl(0,YP,ZC+.056,.282,.022,velours,n=64,bev=.009)]
    # ---------- la caisse enregistreuse ----------
    with at(-1.30,.08,-14,ZC):
        box(0,0,0,.58,.47,.03,marbre,.006);box(0,.02,.03,.52,.4,.2,laitonv,.03);box(0,-.2,.045,.44,.03,.12,noyer,.01);boule(0,-.222,.105,.016,laiton)
        box(0,-.11,.2,.5,.26,.05,laitonv,.02,rot=(-24,0,0))
        for r in range(4):
            for c in range(7):
                with at(-.186+c*.062,-.185+r*.05,0,.262+r*.022):cyl(0,0,0,.019,.02,laiton,n=14,bev=.004,rot=(-24,0,0));cyl(0,-.008,.019,.0155,.004,creme if (r+c)%3 else noir,n=14,bev=.001,rot=(-24,0,0))
        box(0,.1,.23,.46,.2,.2,laitonv,.035);box(0,-.003,.275,.36,.012,.11,noir,.004);box(0,-.006,.262,.38,.008,.012,laiton,.003);box(0,-.006,.386,.38,.008,.012,laiton,.003)
        for i,t in enumerate('0349'):texte(t,-.12+i*.08,-.011,.33,.085,creme,ext=.002)
        tour([(0,0),(.2,0),(.2,.012),(.16,.03),(.1,.045),(.04,.05),(0,.05)],0,.1,.43,laiton,n=4,rot=(0,0,45),ech=(1.15,.52,1))
        cyl(0,.1,.475,.02,.03,laiton,n=12);boule(0,.1,.52,.028,laiton)
        cyl(.26,.02,.15,.014,.07,laiton,rot=(0,90,0),n=12);box(.33,.02,.08,.016,.02,.14,laiton,.006);cyl(.33,.02,.08,.016,.06,noyer,rot=(0,90,0),n=12,bev=.006)
    # ---------- à droite : lampe de banquier, livres, sonnette, gramophone ----------
    with at(1.22,.14,12,ZC):
        tour([(0,0),(.09,0),(.095,.012),(.05,.024),(.014,.04),(.012,.27),(0,.27)],0,0,0,laiton);tube([(0,0,.27),(0,-.02,.33),(0,-.08,.36)],.01,laiton)
        ab=mat('abat-jour','#0f6a3c',.12,coat=1,em=.5);grille(24,10,lambda u,v:((u-.5)*.3,-.09+.075*math.cos(v*PI),.345+.07*math.sin(v*PI)),ab)
        gr(lampe(0,-.09,.33,26,'#ffd9a0',type='AREA',taille=.16,cible=(0,-.12,0)),'amb')
    with at(1.56,.1,-20,ZC):
        for i,(c,w) in enumerate([('#5a1420',.26),('#123a2c',.23),('#8a6420',.2)]):box(0,0,i*.045,w,.17,.042,mat('pile'+str(i),c,.55),.006,rot=(0,0,i*13-9));box(.004,0,i*.045+.005,w-.01,.16,.032,creme,.002,rot=(0,0,i*13-9))
        tour([(0,0),(.055,0),(.058,.01),(.05,.035),(.025,.052),(0,.056)],0,-.01,.135,laiton,n=32);cyl(0,-.01,.19,.008,.012,noir,n=10)
    with at(-.78,.2,0,ZC):                         # un petit plateau de monnaie et son cordon
        cyl(0,0,0,.075,.008,laiton,n=32,bev=.003);tore(0,0,.01,.07,.005,laiton,n=32,k=8)
        for i in range(5):cyl(R.uniform(-.035,.035),R.uniform(-.035,.035),.009+i*.0022,.012,.002,mat('piece','#c9a23a',.3,me=1),n=16,bev=.0006)
    with at(2.05,1.35,-35,0):                      # le gramophone, en retrait sur un guéridon
        cyl(0,0,0,.25,.03,noyer);cyl(0,0,.03,.035,.86,noyer,n=16);cyl(0,0,.89,.3,.03,plateau,n=40)
        box(0,0,.92,.36,.36,.16,chene,.02);cyl(0,0,1.08,.15,.012,noir,n=40);tube([(0,.12,1.1),(0,.2,1.25),(0,.12,1.5),(0,-.02,1.6)],.016,laiton)
        tour([(.02,0),(.03,.1),(.06,.22),(.12,.33),(.22,.42),(.36,.47),(.365,.475),(.22,.425),(.12,.335),(.06,.225),(.03,.105),(.02,.005)],0,-.02,1.6,mat('pavillon','#b88a3a',.3,me=1,var=.2,bs=3),n=48,rot=(-62,0,0))
    # ---------- suspensions ----------
    for x,y in((-1.75,1.15),(1.75,1.15),(-3.1,.6),(3.1,.6)):
        cyl(x,y,2.62,.004,.7,noir,n=6);tour([(.02,.2),(.05,.19),(.16,.02),(.165,0),(.155,0),(.045,.17),(.02,.18)],x,y,2.44,laitonv,n=32)
        boule(x,y,2.5,.035,mat('ampoule','#ffcf8a',.3,em=22),n=16);gr(lampe(x,y,2.46,150,'#ffb868',.05),'amb')
    # ---------- lumières ----------
    def L(g,*a,**k):return gr(lampe(*a,**k),g)
    def spot(g,x,y,z,w,cible,angle=30,doux=.5,r=.08,col='#ffffff'):
        o=L(g,x,y,z,w,col,r,'SPOT',cible=cible);o.data.spot_size=math.radians(angle);o.data.spot_blend=doux;return o
    ciel('#141a2a',.05);S.world.lightgroup='amb'
    L('amb',0,-2.6,3.0,60,'#ffc890',type='AREA',taille=3,cible=(0,.5,1))                       # le rebond chaud de la pièce
    for s in(-1,1):spot('amb',s*2.4,.2,3.1,420,(s*2.5,2.0,1.7),62,.9,.2,'#ffc080')            # les étagères
    spot('spot',.55,-1.75,3.12,460,(0,YP,ZP+.16),17,.55,.05,'#fff2dc')                        # le projecteur du présentoir
    spot('spot',-.5,1.35,3.1,240,(0,YP,ZP+.2),20,.6,.05,'#ffe6c0')                             # son contre-jour
    spot('lune',3.3,-1.2,2.5,900,(0,YP,ZP+.15),38,.9,.4,'#7da2ff');spot('lune',3.4,.8,2.9,700,(1.6,2.1,1.6),60,.9,.5,'#6d92ff')
    spot('lune',-3.4,-1.6,2.2,260,(-1.2,.1,1.2),40,.9,.5,'#7da2ff')
    L('ens',0,1.2,.75,170,'#ffffff',type='AREA',taille=1.6,cible=(0,2.0,2.0))                    # l'enseigne : une lueur qui monte le long du rideau
    for s in(-1,1):spot('ens',s*1.0,.9,3.1,260,(s*2.7,2.1,1.5),70,.9,.3)
    # ---------- caméra ----------
    cam=camera(CAM,VISE,FOCALE);c=cam.data;c.sensor_width=36;c.sensor_fit='HORIZONTAL';c.clip_start=.2
    c.dof.use_dof=True;c.dof.focus_distance=(Vector(CAM)-Vector((0,YP,ZP+.2))).length;c.dof.aperture_fstop=2.6
    S.render.resolution_x=LARG;S.render.resolution_y=HAUT
    return S,VL,PRES
def projette(S,p):
    """un point de la boutique -> sa place dans l'image (0 à 1, origine en haut à gauche)"""
    from bpy_extras.object_utils import world_to_camera_view
    v=world_to_camera_view(S,S.camera,Vector(p));return[round(v.x,5),round(1-v.y,5)]
def reglages_rendu(S,spp):
    S.render.engine='CYCLES';q=S.cycles;q.samples=spp;q.use_adaptive_sampling=True;q.adaptive_threshold=.012;q.max_bounces=10;q.diffuse_bounces=3;q.glossy_bounces=6;q.transmission_bounces=10;q.transparent_max_bounces=12
    q.sample_clamp_indirect=3;q.caustics_reflective=False;q.caustics_refractive=False;S.view_settings.view_transform='Raw';S.render.use_persistent_data=False
if __name__=='__main__':
    SORTIE=os.path.abspath(sys.argv[-1]);SPP=int(os.environ.get('SPP',160));ECH=float(os.environ.get('ECH',1))
    S,VL,PRES=construit();reglages_rendu(S,SPP);S.cycles.use_denoising=False;VL.cycles.denoising_store_passes=True;S.render.resolution_percentage=int(100*ECH)
    info={'pied':projette(S,(0,YP,ZP)),'haut':projette(S,(0,YP,ZP+.5)),'gauche':projette(S,(-.25,YP,ZP)),'droite':projette(S,(.25,YP,ZP)),'comptoir':projette(S,(0,-.45,ZC))[1],'caisse':projette(S,(-1.3,.08,ZC+.33))}
    nt=bpy.data.node_groups.new('compo','CompositorNodeTree');S.compositing_node_group=nt;S.render.use_compositing=True
    rl=nt.nodes.new('CompositorNodeRLayers');nt.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor');go=nt.nodes.new('NodeGroupOutput');nt.links.new(rl.outputs['Image'],go.inputs[0])
    fo=nt.nodes.new('CompositorNodeOutputFile');fo.directory=SORTIE;fo.file_name='boutique_';fo.format.media_type='IMAGE';fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='16'
    for g in GROUPES:
        dn=nt.nodes.new('CompositorNodeDenoise');s=next(o for o in rl.outputs if o.name in('Combined_'+g,'Image_'+g,'Combined '+g) or o.name.endswith(g));nt.links.new(s,dn.inputs['Image'])
        nt.links.new(rl.outputs['Denoising Normal'],dn.inputs['Normal']);nt.links.new(rl.outputs['Denoising Albedo'],dn.inputs['Albedo']);fo.file_output_items.new('RGBA',g);nt.links.new(dn.outputs[0],fo.inputs[g])
    # ZONE=x0,y0,x1,y1 (en pixels de l'image entière, y vers le bas) : ne recalcule que ce rectangle, que melange.py recolle dans l'image
    Z=os.environ.get('ZONE')
    if Z:
        x0,y0,x1,y1=[int(v) for v in Z.split(',')];S.render.use_border=True;S.render.use_crop_to_border=True
        S.render.border_min_x=x0/LARG;S.render.border_max_x=x1/LARG;S.render.border_min_y=1-y1/HAUT;S.render.border_max_y=1-y0/HAUT;info={'zone':[x0,y0,x1,y1]}
    S.render.filepath=SORTIE+'/boutique_tout.png';bpy.ops.render.render(write_still=True)
    json.dump(info,open(SORTIE+('/zone.json' if Z else '/boutique.json'),'w'));print(json.dumps(info))
