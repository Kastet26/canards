"""Les photos du dossier « La disparue du lac ». photos.py <scène> [variante] [largeur] [échantillons]
   scènes : affiche ponton futs barque salle bidon objet solene"""
import sys,math,random,time
import os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','manoir','outils'))  # kit.py : les aides Blender du manoir
BASE=os.environ.get('LAC3D',os.path.expanduser('~/lac3d'))+'/'  # dossier de travail : rendus dans out/, textures dans tex/
from kit import *
import bpy,bmesh
from mathutils import Matrix,Vector,Euler
T=BASE+'tex/';OUT=BASE+'out/';os.makedirs(OUT,exist_ok=True)
A=sys.argv[1:];SC=A.pop(0);VAR=A.pop(0) if SC in('futs','objet') else '0';LARG=int(A[0]) if A else 480;SPP=int(A[1]) if len(A)>1 else 16
t0=time.time();vide();Rd=random.Random(5)

# ---------- matières ----------
def M():
    return dict(
     bois_g=bois('bois_g','#8b8474','#55503f',ru=.8,coat=0,ech=1.2),bois_gy=bois('bois_gy','#8b8474','#55503f',ru=.8,coat=0,ech=1.2,axe=1),
     bois_b=bois('bois_b','#7a5a38','#4a341e',ru=.6,coat=.1,ech=1.5),bois_by=bois('bois_by','#7a5a38','#4a341e',ru=.6,coat=.1,ech=1.5,axe=1),
     chanvre=mat('chanvre','#b79a66',ru=.9,bump=.6,bs=300),acier=mat('acier','#b9bcc0',ru=.28,me=1),rouille=mat('rouille','#6b4a36',ru=.7,me=.6,bump=.5,bs=80,var=.3),
     cire=mat('cire','#f0bd08',ru=.32,coat=.6,bump=.08,bs=25),noir=mat('noir','#141416',ru=.5),blanc=mat('blanc','#ebe8de',ru=.45),
     papier=mat('papier','#efe9d8',ru=.9))
def eau_plan(taille=200,col='#07121a',ru=.06,force=.35,ech=5):
    def f(N,L,b,co):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,2.4,1);L.new(co.outputs['Object'],mp.inputs[0])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=ech;n.inputs['Detail'].default_value=6;L.new(mp.outputs[0],n.inputs['Vector']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=force;u.inputs['Distance'].default_value=.06;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return plan(0,0,0,taille,taille,mat('eau',col,ru=ru,tex=f,ior=1.33))
def coque(L=3.2,W=1.3,H=.42,m_ext=None,m_int=None,n=26,k=9):
    """barque à fond rond : poupe en x=0 (tableau), proue en x=L"""
    V=[]
    for i in range(n):
        t=i/(n-1);w=W/2*math.sin(PI*(.16+.84*t))**.55 if t<1 else 0.0;hh=H*(1+.28*t*t)
        for j in range(k):
            a=(-90+180*j/(k-1))*PI/180;V.append((L*t,max(w,.012)*math.copysign(abs(math.sin(a))**.75,a),hh*(1-math.cos(a)**1.25)))
    Fa=[(i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1) for i in range(n-1) for j in range(k-1)]
    Fa.append(tuple(range(k)))
    o=objet('coque',V,Fa);pose(o,m_int,0,True);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.03;so.offset=1
    o.data.materials.append(m_ext);so.material_offset=1;so.material_offset_rim=1
    return o
def barque(m_ext,m_int,bancs=True,L=3.2,W=1.3,H=.42):
    coque(L,W,H,m_ext,m_int)
    def larg(t):return W/2*math.sin(PI*(.16+.84*t))**.55
    if bancs:
        for t in(.32,.62):box(L*t,0,H*.52,.24,larg(t)*1.86,.03,m_int,bev=.006)
    # plancher à claire-voie
    for i in range(-2,3):box(L*.45,i*.11,.035,L*.62,.085,.016,m_int,bev=.004)
    forme([(L*.8,-larg(.8)),(L*.995,0),(L*.8,larg(.8))],.02,m_int,z=H*1.19,bev=.004)
def rame(m):
    tube([(0,0,0),(1.9,0,0)],.022,m);box(2.22,0,-.008,.66,.14,.016,m,bev=.006)
def lovee(r0,r1,tours,m,ep=.011,z=0):
    P=[];n=tours*22
    for i in range(n+1):
        a=i/22*2*PI;r=r0+(r1-r0)*i/n;P.append((r*math.cos(a),r*math.sin(a),z+ep*(1+.35*math.sin(i*1.7))))
    tube(P,ep,m,res=3)
def image_plan(x,y,z,w,h,fichier,rot=(0,0,0),ru=.8,nom=None):
    o=plan(0,0,0,w,h,image(nom or fichier,T+fichier,ru=ru));o.matrix_world=PILE[-1]@Matrix.Translation((x,y,z))@Euler([math.radians(v) for v in rot]).to_matrix().to_4x4();return o
def flash(cam_p,cible,w=900,dx=.12,dz=.1,r=.03,col='#fff4e6'):
    p=Vector(cam_p)+Vector((dx,0,dz));lampe(p.x,p.y,p.z,w,col,r=r)
def cire_plie(m):
    """le ciré jaune plié en quatre"""
    box(0,0,0,.42,.3,.05,m,bev=.02,sub=1);box(.01,.005,.05,.4,.29,.045,m,bev=.02,sub=1);box(-.01,0,.095,.37,.27,.04,m,bev=.02,sub=1)
    box(.12,0,.135,.16,.2,.03,m,bev=.014,sub=1,rot=(0,0,8))
    for i in range(3):cyl(-.13,-.09+i*.09,.133,.012,.008,MATS['noir'],n=12,bev=.002)

# ---------- scènes ----------
def s_affiche():
    m=M()
    for i in range(-7,8):box(i*.2,0,-.04,.195,2.6,.04,m['bois_by'],bev=.004)
    image_plan(0,.02,.002,.62,.877,'affiche.png',rot=(0,0,1.2),ru=.9)
    image_plan(-.56,.33,.002,.3,.21,'annonce.png',rot=(0,0,-4));image_plan(.55,-.3,.002,.26,.172,'perdu.png',rot=(0,0,5))
    pun=mat('punaise','#c9302c',ru=.3,coat=.5);lai=mat('laiton','#c9a34a',ru=.3,me=1)
    for x,y in[(-.28,.43),(.28,.435),(-.285,-.39),(.287,-.4)]:boule(x,y,.006,.012,pun,ech=(1,1,.6),n=14)
    for x,y in[(-.56,.41),(.55,-.24)]:boule(x,y,.006,.011,lai,ech=(1,1,.6),n=14)
    camera((0,-.1,1.5),(0,0,0),lens=44);bpy.context.scene.camera.matrix_world=Matrix.Translation((.03,-.1,1.62))@Euler((math.radians(4),0,math.radians(-2))).to_matrix().to_4x4();lampe(.75,-.6,1.3,260,'#fff4e6',r=.03);ciel('#060708',.5)
def s_ponton():
    m=M();eau_plan()
    for i in range(64):box(0,-3+i*.152,.42,1.5,.14,.035,m['bois_g'],bev=.006,rot=(0,0,Rd.uniform(-.6,.6)))
    for i in range(7):
        for s in(-1,1):cyl(s*.78,-2.6+i*1.5,-1,.07,1.95+(.0 if i else .0),m['bois_gy'],n=14,bev=.01)
    for s in(-1,1):box(s*.7,1.9,.3,.1,9.8,.12,m['bois_gy'],bev=.01)
    coul=[('#d9d6cc','#b9b3a3'),('#2f6f8f','#c9c2ae'),('#b5402f','#c9c2ae'),('#3e7d4f','#c9c2ae')]
    def bq(x,y,rot,i,num):
        with at(x,y,rot,.02):
            barque(mat('ext'+str(i),coul[i][0],ru=.4,coat=.2,bump=.1,bs=12),mat('int'+str(i),coul[i][1],ru=.6,bump=.15,bs=18))
            image_plan(2.86,0,.535,.3,.3,f'num{num}.png',rot=(0,0,-90))
            with at(.3,.38,6,.5):rame(MATS['bois_b'])
            with at(.3,-.38,-6,.5):rame(MATS['bois_b'])
    bq(-1.62,-1.2,86,1,1);bq(-1.7,1.9,94,2,2);bq(1.66,1.85,88,3,4);bq(-1.6,5.0,90,0,5)
    for sx,py,nn in[(-1,.4,1),(-1,3.4,2),(1,3.4,4),(-1,6.4,5)]:image_plan(sx*.78,py-.075,.78,.16,.16,f'num{nn}.png',rot=(90,0,0),nom=f'pl{nn}')
    # la place n° 3, vide : l'anneau, le bout qui pend dans l'eau, la plaque
    with at(.78,.4,0,0):
        tube([(.09,0,.62),(.13,.0,.56),(.09,0,.5),(.05,0,.56),(.09,0,.62)],.008,m['rouille'],ferme=True)
        tube([(.1,0,.5),(.16,-.02,.3),(.3,-.1,.06),(.42,-.3,-.02),(.5,-.6,-.06)],.014,m['chanvre'])
    box(.78,.318,.7,.46,.012,.17,m['bois_b'],bev=.002);image_plan(.78,.31,.785,.44,.147,'num3.png',rot=(90,0,0),nom='pl3')
    # le panneau
    cyl(-.9,-.6,.4,.045,1.5,m['bois_gy'],n=12);box(-.9,-.65,1.5,.92,.03,.64,m['bois_b'],bev=.004);image_plan(-.9,-.668,1.82,.88,.606,'panneau.png',rot=(90,0,0),ru=.6)
    lovee(.06,.2,3,m['chanvre'],z=.458);[lovee(.06,.2,3,m['chanvre'],z=.458)]
    for o in bpy.context.scene.objects[-2:]:o.matrix_world=Matrix.Translation((.35,-.6,0))@o.matrix_world
    # l'autre rive, des lampions au loin
    nu=mat('rive','#020304',ru=1);box(0,95,0,400,6,7,nu,bev=0)
    for i in range(46):
        x=Rd.uniform(-70,70);c=Rd.choice(['#ffb060','#ffd9a0','#ff7a50','#8fd0ff']);boule(x,91.5,Rd.uniform(.6,3.2),Rd.uniform(.05,.11),mat('l'+c,c,em=60),n=8)
    cp=(.2,-3.5,1.8);camera(cp,(.0,1.9,.45),lens=27);flash(cp,None,w=1250,dx=.14,dz=.14,r=.04);ciel('#0a1626',.06)
def bache(x,y,z,w,d,m,seed=3,amp=.05):
    nx,ny=40,40;rr=random.Random(seed);ph=[(rr.uniform(4,11),rr.uniform(4,11),rr.uniform(0,6)) for _ in range(5)];V=[]
    for j in range(ny):
        for i in range(nx):
            u=i/(nx-1);v=j/(ny-1);zz=sum(math.sin(a*u+b*v+c) for a,b,c in ph)*amp/2;V.append((w*(u-.5),d*(v-.5),zz))
    Fa=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)];o=objet('bache',V,Fa);o.matrix_basis=Matrix.Translation((x,y,z));pose(o,m,0,True,sub=1);return o
def jerrican(m):
    box(0,0,0,.35,.165,.42,m,bev=.035);box(0,0,.41,.2,.12,.05,m,bev=.02)
    for dy in(-.045,0,.045):tube([(-.07,dy,.44),(-.05,dy,.5),(.07,dy,.5),(.09,dy,.44)],.009,m)
    cyl(.135,0,.44,.03,.05,MATS['noir'],n=14)
    for s in(-1,1):box(0,s*.083,.19,.22,.004,.02,m,bev=.001,rot=(0,38,0));box(0,s*.083,.19,.22,.004,.02,m,bev=.001,rot=(0,-38,0))
def bidon_carre(m,bouchon):
    box(0,0,0,.26,.26,.36,m,bev=.045,sub=1);cyl(.07,.07,.36,.035,.035,bouchon,n=16);tube([(-.1,-.02,.355),(-.07,-.02,.41),(.0,-.02,.41),(.02,-.02,.355)],.014,m)
def fut(m,r=.29,h=.88,bande=None):
    pr=[(0,0),(r-.02,0),(r,.02)];
    for k in(1,2):pr+=[(r,h*k/3-.035),(r+.012,h*k/3-.015),(r+.012,h*k/3+.015),(r,h*k/3+.035)]
    pr+=[(r,h-.02),(r+.008,h-.01),(r+.008,h),(r-.02,h),(r-.03,h-.025),(0,h-.025)];tour(pr,0,0,0,m,n=40)
    cyl(r*.55,0,h-.03,.03,.02,MATS['acier'],n=12)
    if bande:tour([(r+.002,h*.42),(r+.002,h*.6)],0,0,0,bande,n=40)
def s_futs(v):
    m=M();eau_plan(col='#04090d')
    ext=mat('ext','#2a3d33',ru=.5,bump=.2,bs=14);inte=bois('inte','#5e5441','#3a3226',ru=.75,coat=0,ech=1.3);barque(ext,inte,bancs=False,L=4.2,W=1.75,H=.55)
    box(1.05,0,.3,.26,1.45,.035,inte,bev=.006);box(3.0,0,.36,.26,1.3,.035,inte,bev=.006)
    toile=mat('toile','#33402f',ru=.55,bump=.5,bs=60,coat=.15);bache(2.55,.05,.12,1.0,1.5,toile,amp=.07)
    if v=='0':
        mj=mat('jerri','#4d5a38',ru=.55,me=.4,bump=.3,bs=30,var=.25)
        for x,y,r in[(1.62,-.32,12),(1.7,.22,-8),(2.08,-.08,84)]:
            with at(x,y,r,.05):jerrican(mj)
        with at(2.03,.47,40,.14):
            o=bpy.context.scene.objects
        with at(1.45,.62,0,.05):pass
    elif v=='1':
        mb=mat('pehd','#e8e6da',ru=.42,sss=.2,bump=.05,bs=30,var=.08);rg=mat('bouchon','#c22a22',ru=.4)
        for x,y,r in[(1.58,-.3,8),(1.62,.2,-14),(1.98,-.05,30),(2.02,.42,-5)]:
            with at(x,y,r,.05):bidon_carre(mb,rg)
    elif v=='2':
        mb=mat('bleu','#1d4fa8',ru=.35,coat=.3,bump=.08,bs=20,var=.12);ja=mat('bandej','#e8c21a',ru=.4)
        for x,y in[(1.6,-.33),(1.72,.36)]:
            with at(x,y,Rd.uniform(0,90),.05):fut(mb,bande=ja)
    else:
        mg=mat('gris','#8d9197',ru=.45,me=.3,bump=.1,bs=24,var=.15)
        for i,(x,y,r) in enumerate([(1.55,-.3,48),(1.6,.26,28),(2.0,-.02,40)]):
            with at(x,y,r,.05):
                fut(mg,r=.2,h=.6);image_plan(-.2015,0,.36,.17,.17,'eclair.png',rot=(90,0,-90),ru=.5,nom='ecl'+str(i))
    cp=(.25,-.95,1.75);camera(cp,(1.85,.08,.28),lens=32);flash(cp,None,w=950,dx=.1,dz=.1,r=.03);ciel('#060b12',.05)
def s_barque():
    m=M();eau_plan(col='#3d4a50',ru=.08,force=.12,ech=3)
    ext=mat('ext','#e6e2d6',ru=.42,coat=.2,bump=.12,bs=12);inte=mat('inte','#c1b79d',ru=.62,bump=.2,bs=20)
    with at(0,0,0,.02):
        barque(ext,inte)
        # liseré bleu
        with at(1.02,-.36,-4,.44):rame(m['bois_b'])
        with at(1.02,.36,4,.44):rame(m['bois_b'])
        with at(1.02,.0,90,.255):cire_plie(m['cire'])
        with at(.52,0,0,.052):lovee(.05,.19,4,m['chanvre'])
        jm=image('marque',T+'marque1.png',ru=.5)
        image_plan(2.86,0,.535,.3,.3,'num3.png',rot=(0,0,-90));image_plan(-.012,0,.25,.8,.176,'libellule.png',rot=(90,0,-90),ru=.5)
    brume=mat('brume','#cfd3d6',em=.55,ru=1);box(0,60,0,300,2,26,brume,bev=0);box(-60,0,0,2,300,26,brume,bev=0);box(60,0,0,2,300,26,brume,bev=0)
    cp=(-2.3,-2.7,2.0);camera(cp,(1.4,.05,.2),lens=38);ciel('#c9ccd0',.75);lampe(-20,-10,30,.6,'#ffe9d8',type='SUN',taille=30,cible=(0,0,0))
def s_salle():
    m=M();car=None
    def carrel(nom,c,ech):
        def f(N,L,b,co):
            br=N.new('ShaderNodeTexBrick');br.offset=0;br.inputs['Scale'].default_value=ech;br.inputs['Color1'].default_value=lin(c);br.inputs['Color2'].default_value=lin(c);br.inputs['Mortar'].default_value=lin('#7d7a72');br.inputs['Mortar Size'].default_value=.012;br.inputs['Brick Width'].default_value=.5;br.inputs['Row Height'].default_value=.5
            L.new(co.outputs['Object'],br.inputs['Vector']);L.new(br.outputs['Color'],b.inputs['Base Color']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.4;u.inputs['Distance'].default_value=.01;L.new(br.outputs['Fac'],u.inputs['Height']);u.invert=True;L.new(u.outputs[0],b.inputs['Normal'])
        return mat(nom,c,ru=.18,tex=f)
    o=plan(0,.34,.9,6,2.6,carrel('faience','#dfe6e2',5.));o.matrix_world=Matrix.Translation((0,.34,.9))@Matrix.Rotation(PI/2,4,'X')
    plan(0,-.6,0,6,3,carrel('sol','#9fa9a6',3.3))
    cer=mat('ceram','#f1f0ea',ru=.12,coat=.5)
    # le lavabo : un bloc creusé
    b=box(0,0,.72,.66,.5,.2,cer,bev=.06,sub=2);cr=boule(0,-.03,.93,.24,cer,ech=(1.12,.82,.72),n=48);bo=b.modifiers.new('bool','BOOLEAN');bo.object=cr;bo.operation='DIFFERENCE';cr.hide_render=True;cr.display_type='WIRE'
    cyl(0,0,0,.09,.74,cer,r2=.13,n=32);cyl(0,-.03,.757,.022,.006,m['acier'],n=16)
    cyl(0,.19,.92,.022,.1,m['acier'],n=16);tube([(0,.19,1.0),(0,.17,1.06),(0,.1,1.07),(0,.06,1.03)],.014,m['acier']);
    for s in(-1,1):cyl(s*.11,.19,.92,.02,.045,m['acier'],n=12);boule(s*.11,.19,.975,.022,m['acier'],n=12)
    # les ciseaux
    with at(.2,-.2,-150,.927,1.3):
        for s in(-1,1):
            with at(0,0,s*9,0):
                forme([(0,-.011),(.15,-.003),(.155,.0),(0,.011)],.004,m['acier'],bev=.001);tube([(-.02,s*.012,.002),(-.05,s*.035,.002),(-.085,s*.03,.002),(-.085,s*.0,.002),(-.05,s*-.004,.002),(-.02,s*.008,.002)],.006,MATS['noir'],ferme=True)
        cyl(0,0,.003,.006,.004,m['acier'],n=10)
    # les mèches de cheveux coupées
    chev=mat('cheveux','#2a180e',ru=.3,coat=.3)
    def meche(cx,cy,cz,L,n,ang,ecart,courbe=.5,zf=None):
        k1=Rd.uniform(.6,1.6)*Rd.choice((-1,1));k2=-k1*Rd.uniform(.5,1.5);larg=Rd.uniform(.012,.022)
        for i in range(n):
            off=Rd.gauss(0,larg);a=ang+Rd.uniform(-.08,.08);x=cx-math.sin(ang)*off+Rd.uniform(-.006,.006);y=cy+math.cos(ang)*off+Rd.uniform(-.006,.006);P=[];LL=L*Rd.uniform(.8,1.12)
            for j in range(13):
                t=j/12;P.append((x,y,(zf(x,y) if zf else cz)+.0008+Rd.uniform(0,.0025)));a+=(k1*(1-t)+k2*t)*.19+Rd.uniform(-.03,.03);x+=math.cos(a)*LL/12;y+=math.sin(a)*LL/12
            tube(P,.00065,chev,res=3)
    def fond(x,y):
        d=math.hypot(x/1.12,(y+.03)/.82);return .93-.172*math.sqrt(max(0,1-(d/.24)**2))+.004 if d<.238 else .925
    meche(-.12,-.1,0,.26,110,.5,.5,zf=fond);meche(.1,.05,0,.24,100,2.9,.6,zf=fond);meche(-.02,-.14,0,.2,80,1.5,.9,zf=fond);meche(.05,-.02,0,.22,90,4.2,.8,zf=fond)
    meche(-.27,-.19,.925,.22,70,-.3,.35);meche(.12,-.215,.925,.14,40,2.4,.5)
    for cx,cy,a in[(-.5,-.55,.4),(-.25,-.72,2.),(.42,-.5,1.1),(.1,-.62,3.)]:meche(cx,cy,.003,.26,60,a,.6)
    # le repère des gendarmes
    with at(-.22,-.19,20,.925):pass
    jm=image('marque',T+'marque4.png',ru=.5);
    with at(.33,.12,-25,.925):
        o=objet('rep',[(-.035,-.03,0),(.035,-.03,0),(.035,.03,0),(-.035,.03,0),(-.035,0,.07),(.035,0,.07)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)]);u=o.data.uv_layers.new()
        for p in o.data.polygons:
            if len(p.vertices)==4:
                for k,li in enumerate(p.loop_indices):u.data[li].uv=[(0,0),(1,0),(1,1),(0,1)][k]
        pose(o,jm,0,False)
    # un verre à dents, un savon
    tour([(0,0),(.03,0),(.034,.1),(.031,.1),(.028,.006),(0,.006)],-.24,.14,.925,mat('verre','#dfeef0',ru=.03,trans=1),n=24);box(.02,.17,.925,.08,.05,.022,mat('savon','#d8c9a0',ru=.4,sss=.3),bev=.01,sub=1)
    cp=(.3,-.92,1.82);camera(cp,(0,-.04,.88),lens=32);flash(cp,None,w=430,dx=.1,dz=.1,r=.03);ciel('#0b0c0d',.4)
def cassette(m_corps,etiq,m_et=None):
    box(0,0,0,.1,.064,.012,m_corps,bev=.002);image_plan(0,.006,.0123,.086,.03,etiq,ru=.6)
    for s in(-1,1):cyl(s*.021,-.006,.0115,.0065,.001,MATS['noir'],n=12)
def s_bidon():
    m=M()
    # la vase
    nx=ny=140;V=[]
    for j in range(ny):
        for i in range(nx):
            x=(i/(nx-1)-.5)*6;y=(j/(ny-1)-.5)*6;V.append((x,y,.05*math.sin(x*2.1+1)*math.cos(y*1.7)+.03*math.sin(x*5.3+y*4.1)+.015*math.sin(x*11-y*9)))
    Fa=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)];o=objet('vase',V,Fa)
    def f(N,L,b,co):
        vo=N.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=11;vo.inputs['Randomness'].default_value=1;L.new(co.outputs['Object'],vo.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(0,0,0,1);r.color_ramp.elements[1].position=.07;L.new(vo.outputs[0],r.inputs[0])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=8;L.new(co.outputs['Object'],n.inputs['Vector']);c=N.new('ShaderNodeValToRGB');c.color_ramp.elements[0].color=lin('#2e261d');c.color_ramp.elements[1].color=lin('#6a5b46');L.new(n.outputs[0],c.inputs[0])
        mx=N.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.8;L.new(c.outputs[0],mx.inputs[1]);L.new(r.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],b.inputs['Base Color'])
        u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.9;u.inputs['Distance'].default_value=.03;L.new(r.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
        rr=N.new('ShaderNodeMapRange');rr.inputs[3].default_value=.12;rr.inputs[4].default_value=.6;L.new(n.outputs[0],rr.inputs[0]);L.new(rr.outputs[0],b.inputs['Roughness'])
    pose(o,mat('vase','#4a3f30',ru=.35,tex=f),0,True)
    bleu=mat('bidon','#1e63c4',ru=.38,coat=.25,bump=.12,bs=18,var=.18);couv=mat('couv','#16181b',ru=.45,bump=.1,bs=30)
    # le bidon couché, ouvert
    with at(0,0,0,0):
        r,h=.2,.6;pr=[(0,0),(r-.03,0),(r,.03)]+[(r,h*.2),(r+.01,h*.23),(r+.01,h*.27),(r,h*.3),(r,h*.62),(r+.01,h*.65),(r+.01,h*.69),(r,h*.72)]+[(r,h-.07),(r-.03,h-.04),(r-.03,h),(r-.045,h),(r-.045,.014),(0,.014)]
        o=tour(pr,-.18,.05,.19,bleu,n=44,rot=(0,82,18))
        cv=tour([(0,0),(.19,0),(.2,.012),(.2,.05),(.185,.055),(.185,.02),(0,.02)],.72,-.42,.1,couv,n=40,rot=(10,-8,0))
        tour([(.205,.0),(.215,.008),(.215,.03),(.205,.038)],.72,-.42,.105,mat('cercle','#b9bcc0',ru=.35,me=1),n=40,rot=(10,-8,0))
    # ce qu'il y avait dedans
    k7=mat('k7','#2a2b2f',ru=.35);k7b=mat('k7b','#d9d3c2',ru=.4)
    with at(.62,.28,24,.075):cassette(k7,'k7a.png')
    with at(.72,.14,-12,.09):cassette(k7b,'k7b.png')
    with at(.86,.33,58,.08):cassette(k7,'k7c.png')
    with at(.5,.02,-30,.07):   # le baladeur
        box(0,0,0,.095,.13,.036,mat('balad','#e3b21c',ru=.4,coat=.3),bev=.008);box(0,.01,.036,.07,.05,.002,mat('fen','#22262b',ru=.1),bev=.0005)
        for i in range(4):box(-.03+i*.02,-.045,.036,.014,.014,.004,MATS['noir'],bev=.002)
    env=mat('env','#e6dcc0',ru=.85,bump=.2,bs=80)
    with at(.98,.02,-18,.085):
        for i in range(5):box(Rd.uniform(-.006,.006),Rd.uniform(-.006,.006),i*.004,.16,.11,.0035,env,bev=.0006,rot=(0,0,Rd.uniform(-3,3)))
        tube([(-.085,.0,.0),(-.085,0,.022),(.085,0,.022),(.085,0,0)],.0022,m['chanvre']);tube([(0,-.058,0),(0,-.058,.022),(0,.058,.022),(0,.058,0)],.0022,m['chanvre'])
    for x,y in[(.78,-.12),(.86,-.17)]:cyl(x,y,.07,.016,.05,MATS['noir'],n=18);cyl(x,y,.12,.0165,.006,mat('capu','#8a8d90',ru=.4),n=18)
    # la chaîne et le lest
    box(-.95,.5,-.02,.3,.3,.22,mat('lest','#7d7b74',ru=.9,bump=.5,bs=25),bev=.02,rot=(4,-6,20));ch=m['rouille']
    for i in range(15):
        t=i/14;x=-.82+(-.2+.82)*t;y=.44+(.22-.44)*t;z=.2-.17*math.sin(t*PI*.5)-(.02 if i>3 else 0)
        tube([(-.022,0,0),(0,0,.012),(.022,0,0),(0,0,-.012)],.005,ch,ferme=True);o=bpy.context.scene.objects[-1];o.matrix_world=Matrix.Translation((x,y,max(z,.03)))@Matrix.Rotation(-.35,4,'Z')@Matrix.Rotation((i%2)*PI/2,4,'X')
    cp=(1.55,-1.3,1.05);camera(cp,(.38,.05,.06),lens=44);ciel('#c3ccd6',1.0);lampe(-6,-8,10,2.2,'#fff3e0',type='SUN',taille=20,cible=(0,0,0))
def bureau():
    box(0,0,-.05,3,2,.05,bois('bureau','#4a3020','#2a1a10',ru=.35,coat=.4,ech=.6),bev=.004);box(0,0,0,1.1,.8,.004,mat('sous_main','#25382f',ru=.7,bump=.3,bs=120),bev=.002)
def cle(mm,L=.06):
    tube([(0,0,0),(L,0,0)],.0028,mm);tube([(-.011,0,0),(0,.011,0),(.011,0,0),(0,-.011,0)],.0026,mm,ferme=True)
    for d in(.6,.75,.9):box(L*d,-.005,-.0014,.004,.008,.0028,mm,bev=0)
def s_objet(v):
    m=M();bureau()
    lai=mat('laiton','#c9a34a',ru=.3,me=1)
    if v=='yann':
        marine=mat('marine','#16203a',ru=.92,sheen=.12,bump=.25,bs=220);vis=mat('visiere','#0c0d10',ru=.22,coat=.6)
        with at(-.07,.05,0,.004):
            tour([(0,0),(.098,0),(.1,.035),(.125,.062),(.122,.078),(.06,.088),(0,.09)],0,0,0,marine,n=44)
            tour([(.1015,.004),(.1015,.034)],0,0,0,mat('bandeau','#0b0f1c',ru=.6),n=44)
            P=[(.1*math.cos(math.radians(a_)),.1*math.sin(math.radians(a_))) for a_ in range(205,340,9)]+[(.168*math.cos(math.radians(a_)),.15*math.sin(math.radians(a_))-.012) for a_ in range(331,208,-9)]
            forme(P,.005,vis,z=.004,bev=.0015,rot=(-9,0,0))
            tube([(.102*math.cos(math.radians(a_)),.102*math.sin(math.radians(a_)),.03) for a_ in range(214,332,12)],.0035,lai)
            boule(0,-.1035,.022,.009,lai,ech=(1,.5,1),n=12)
        liege=mat('liege','#b98a55',ru=.95,bump=.8,bs=140,var=.2)
        with at(.2,-.08,35,.004):
            tour([(0,0),(.022,0),(.026,.01),(.026,.05),(.022,.06),(0,.06)],0,0,.026,liege,n=22,rot=(0,90,0));tube([(.06,0,.026),(.075,.012,.012),(.09,0,.006),(.075,-.012,.012)],.0018,m['acier'],ferme=True)
            with at(.105,.006,20,.004):cle(lai)
            with at(.1,-.012,-25,.004):cle(m['acier'],.05)
    elif v=='mado':
        vi=image('vichy',T+'vichy.png',ru=.85);o=plan(0,0,.005,.62,.62,vi,rot=12)
        inox=mat('inox','#c5c8cc',ru=.22,me=1);tour([(0,0),(.17,0),(.18,.006),(.185,.016),(.178,.016),(.172,.008),(0,.008)],-.02,.01,.006,inox,n=48)
        verre=mat('verre','#eef4f4',ru=.02,trans=1,ior=1.5);pastis=mat('pastis','#e9df9a',ru=.1,trans=.55,sss=.4)
        for x,y in[(-.08,.04),(.05,-.04)]:
            tour([(0,0),(.028,0),(.032,.11),(.0295,.11),(.026,.008),(0,.008)],x,y,.015,verre,n=28);cyl(x,y,.024,.025,.055,pastis,r2=.0275,n=24,bev=.002)
        tour([(0,0),(.045,0),(.055,.06),(.05,.1),(.03,.13),(.032,.15),(.028,.15),(.026,.13),(.045,.1),(.05,.06),(.041,.006),(0,.006)],.02,.09,.015,mat('carafe','#f0e6c0',ru=.25,coat=.4),n=36)
        image_plan(.21,-.17,.012,.2,.066,'mado.png',rot=(0,0,-14),ru=.7)
    elif v=='gerard':
        ec=image('echarpe',T+'echarpe.png',ru=.8,sheen=.5)
        for i,(x,y,r,z) in enumerate([(-.06,.02,18,.004),(-.03,.03,24,.012),(-.0,.035,15,.02)]):
            o=plan(x,y,z+.004,.11,.42-i*.05,ec,rot=r);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.006
        fr=mat('frange','#d2a93c',ru=.35,me=.8)
        for i in range(14):
            with at(-.06,.02,18,.006):tube([(-.05+i*.0077,-.21,0),(-.05+i*.0077+Rd.uniform(-.003,.003),-.245,0)],.0016,fr)
        # le tampon de la mairie et son empreinte
        bt=bois('manche','#6a3d22','#3d2212',ru=.3,coat=.5,ech=4);tour([(0,0),(.03,0),(.03,.012),(.012,.02),(.01,.05),(.02,.065),(.022,.085),(.012,.1),(0,.102)],.16,-.1,.004,bt,n=30)
        image_plan(.2,.09,.0055,.11,.11,'tampon.png',rot=(0,0,-12),ru=.8)
        with at(.03,-.2,-8,.012):tube([(0,0,0),(.12,0,0)],.0055,mat('stylo','#151515',ru=.2,coat=.6));tube([(.12,0,0),(.14,0,0)],.0035,lai);tube([(-.004,0,0),(.03,0,0)],.0062,lai)
    else:
        jaune=mat('casque','#d99400',ru=.34,coat=.3)
        with at(-.07,.05,12,.004):
            tour([(.132,0),(.136,.004),(.12,.01),(.113,.07),(.092,.108),(.05,.132),(0,.138)],0,0,0,jaune,n=48)
            P=[(.118*math.cos(math.radians(a_)),.118*math.sin(math.radians(a_))) for a_ in range(215,330,9)]+[(.17*math.cos(math.radians(a_)),.165*math.sin(math.radians(a_))-.006) for a_ in range(322,220,-9)]
            forme(P,.005,jaune,z=.004,bev=.0015,rot=(-6,0,0))
        with at(.14,-.12,-52,.004):
            alu=mat('torche','#22252a',ru=.35,me=.7);tour([(0,0),(.017,0),(.017,.13),(.028,.16),(.028,.19),(0,.19)],0,0,.028,alu,n=24,rot=(0,90,0));tour([(0,0),(.024,0),(.024,.002),(0,.002)],.1905,0,.028,mat('lentille','#fff2c0',em=6),n=20,rot=(0,90,0))
            l=bpy.data.lights.new('sp','SPOT');l.energy=9;l.spot_size=.9;l.color=(1,.9,.7);o=bpy.data.objects.new('sp',l);bpy.context.scene.collection.objects.link(o);o.matrix_world=PILE[-1]@Matrix.Translation((.2,0,.03))@Matrix.Rotation(-PI/2,4,'Y')
        with at(.13,.13,10,.004):
            tube([(0,.03,0),(.03,0,0),(0,-.03,0),(-.03,0,0)],.0022,m['acier'],ferme=True)
            for a,L_ in[(10,.07),(40,.06),(75,.075),(120,.055),(-30,.065)]:
                with at(.03*math.cos(math.radians(a)),.03*math.sin(math.radians(a)),a,.002):
                    with at(.012,0,0,0):cle(lai if a%20 else m['acier'],L_)
    cp=(.12,-.62,.62);camera(cp,(.03,0,.03),lens=48);ciel('#1a1612',.5)
    l=lampe(-.5,-.3,.9,34,'#ffd9a8',type='AREA',taille=.5,cible=(0,0,0));lampe(.6,.2,.5,6,'#a8c4ff',type='AREA',taille=.6,cible=(0,0,0))
def s_solene():
    """l'image du jeu : la silhouette au ciré jaune au bout du ponton, la nuit du feu d'artifice"""
    m=M();eau_plan(col='#081520',ru=.05,force=.22,ech=3.2)
    for i in range(80):box(0,-4+i*.152,.42,1.6,.14,.035,m['bois_g'],bev=.006,rot=(0,0,Rd.uniform(-.6,.6)))
    for i in range(7):
        for s in(-1,1):cyl(s*.83,-3.6+i*1.9,-1,.07,1.98,m['bois_gy'],n=14,bev=.01)
    ext=mat('ext','#d9d6cc',ru=.4,coat=.2);inte=mat('inte','#b9b3a3',ru=.6)
    with at(-1.75,3.2,96,.02):barque(mat('ext2','#2f6f8f',ru=.4),inte)
    with at(1.75,1.2,84,.02):barque(mat('ext3','#b5402f',ru=.4),inte)
    # Solène, de dos, capuche relevée
    ci=m['cire'];botte=mat('botte','#1d2b22',ru=.3,coat=.4)
    with at(.1,5.0,0,.455):
        for s in(-1,1):tour([(0,0),(.06,0),(.062,.05),(.05,.34),(.055,.36),(0,.36)],s*.085,0,0,botte,n=18);box(s*.085,.05,0,.1,.2,.07,botte,bev=.03)
        tour([(0,.36),(.225,.36),(.228,.4),(.2,1.0),(.195,1.24),(.16,1.36),(.1,1.43),(0,1.45)],0,0,0,ci,n=40,ech=(1,.7,1))
        boule(0,.01,1.55,.15,ci,ech=(1,1.05,1.22));tour([(0,0),(.13,0),(.16,.1),(.13,.2),(0,.24)],0,0,1.3,ci,n=24,ech=(1.05,.85,1))
        for s_ in(-1,1):tube([(s_*.17,0,1.37),(s_*.235,.0,1.12),(s_*.245,.03,.84),(s_*.235,.05,.72)],.058,ci,rs=[1,1,.9,.8])
    nu=mat('rive','#03060a',ru=1);box(0,120,0,500,6,9,nu,bev=0)
    for i in range(70):
        x=Rd.uniform(-90,90);c=Rd.choice(['#ffb060','#ffd9a0','#ff7a50','#8fd0ff','#ffe08a']);boule(x,116.5,Rd.uniform(.6,3.6),Rd.uniform(.06,.15),mat('l'+c,c,em=70),n=8)
    cp=(.55,-2.3,1.95);camera(cp,(.05,5.0,1.2),lens=36);ciel('#0d1a30',.35)
    lampe(-10,-6,14,.5,'#9fb8ff',type='SUN',taille=4,cible=(0,4,0));lampe(1.2,1.5,2.6,260,'#ffb870',r=.2);lampe(.1,30,14,26000,'#ff9a70',r=2)

if SC=='affiche':s_affiche();ratio=3/4;ex=0
elif SC=='ponton':s_ponton();ratio=3/4;ex=.2
elif SC=='futs':s_futs(VAR);ratio=3/4;ex=.1
elif SC=='barque':s_barque();ratio=3/4;ex=-.4
elif SC=='salle':s_salle();ratio=3/4;ex=0
elif SC=='bidon':s_bidon();ratio=3/4;ex=-.3
elif SC=='objet':s_objet(VAR);ratio=1;ex=.2
elif SC=='solene':s_solene();ratio=3/4;ex=.6
nom=SC+('-'+VAR if SC in('futs','objet') else '')
rend(OUT+nom+'.png',LARG,round(LARG*ratio),SPP,expo=ex,look='AgX - Base Contrast')
print('fini',nom,round(time.time()-t0,1),'s')
