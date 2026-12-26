"""Le bazar de minuit : les vrais produits du catalogue, modélisés un par un et posés sur le présentoir de la boutique.
   Chaque produit est calculé dans la boutique entière (mêmes lumières, mêmes reflets) mais seul, sur fond transparent, avec son ombre.
   SPP=72 ECH=1.25 python objets.py rendus/objets [ids…]     écrit un .exr par produit et objets.json (place de l'image dans celle de la boutique)
   Pour ajouter un produit : une fonction décorée par @objet('identifiant', k=taille, rz=tourné, incl=penché vers la caméra), puis sa ligne dans ../catalogue.js.
   Aucune marque, aucun logo : tout est modélisé ici. Les objets absurdes de la première version sont dans l'historique git (commit 31e02c5)."""
import bpy,sys,os,math,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import boutique as B
OBJ={}
def objet(nom,k=1,rz=0,incl=0):
    def d(f):OBJ[nom]=(f,k,rz,incl);return f
    return d
# ---------- matières ----------
def OR():return mat('o_or','#e2a626',.2,me=1)
def LAITON():return mat('o_laiton','#c79a45',.25,me=1)
def CHROME():return mat('o_chrome','#e8e8ea',.06,me=1)
def ACIER():return mat('o_acier','#b4b8bc',.3,me=1)
def FONTE():return mat('o_fonte','#2a2c30',.5,me=1,bump=.3,bs=70)
def VERRE(c='#ffffff'):return mat('o_verre'+c,c,0,trans=1,ior=1.5)
def EAU(c='#dff0f6'):return mat('o_eau'+c,c,0,trans=1,ior=1.33)
def PLAST(c,ru=.3):return mat('o_pl%s%s'%(c,ru),c,ru,coat=.4)
def CERAM(c):return mat('o_ce'+c,c,.12,coat=1)
def MAT(c,ru=.6,**k):return mat('o_m%s%s%s'%(c,ru,sorted(k.items())),c,ru,**k)
def BOISC():return bois('o_bois','#8a5426','#b57e42',.4,.3,ech=5)
def BOISF():return bois('o_boisf','#3a2012','#5c3820',.32,.6,ech=5)
def CUIR(c):return mat('o_cu'+c,c,.42,bump=.3,bs=110)
def KRAFT():return mat('o_kraft','#b98f56',.85,bump=.08,bs=220,var=.08)
def PAPIER(c='#efe6d0'):return mat('o_pa'+c,c,.8,bump=.04,bs=200)
def EMI(c,f):return mat('o_em%s%s'%(c,f),c,.4,em=f)
def CIRE(c):return mat('o_ci'+c,c,.42,sss=.5)
def NOIR():return mat('o_noir','#0c0c0e',.3,coat=.5)
def tronc(x,y,z,w,d,h,w2,d2,m,bev=.006):
    """boîte dont le dessus (w2 × d2) n'a pas la taille du dessous (w × d)"""
    a,b,c,e=w/2,d/2,w2/2,d2/2;o=B_objet('tronc',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-c,-e,h),(c,-e,h),(c,e,h),(-c,e,h)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    o.matrix_basis=Matrix.Translation((x,y,z));return pose(o,m,bev)
from kit import objet as B_objet
def bocal(r,h,m,ep=.004,col=.72):
    """bocal creux : fond, paroi, épaule, col"""
    rc=r*col;return tour([(0,0),(r-.004,0),(r,.006),(r,h*.78),(rc,h*.9),(rc,h),(rc-ep,h),(rc-ep,h*.9),(r-ep,h*.78),(r-ep,ep+.004),(0,ep+.004)],0,0,0,m,n=48)
def etiquette(x,y,z,m,rot=(0,0,0),w=.045,h=.07):
    box(x,y,z,w,.002,h,m,.001,rot=rot)
def ficelle(pts,r=.0012):return tube(pts,r,MAT('#d8c8a0',.9))

# ---------- aides pour les produits ----------
import random
def H(g):return random.Random(g)
def ell(x,y,z,rx,ry,rz,m,rot=(0,0,0),n=28):
    """ellipsoïde ; z = son centre"""
    return boule(x,y,z,1,m,ech=(rx,ry,rz),rot=rot,n=n)
def bosse(o,f=.05,t=.5,sub=1):
    """déforme un peu une forme trop parfaite (f et t dans les unités locales de l'objet)"""
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    tx=bpy.data.textures.new('b','CLOUDS');tx.noise_scale=t;tx.noise_depth=2;d=o.modifiers.new('d','DISPLACE');d.texture=tx;d.strength=f;d.mid_level=.5;d.texture_coords='LOCAL';return o
def bicolore(c1,c2,ech=4,p0=.35,p1=.65,det=3):
    """deux couleurs mêlées par un bruit (la robe d'une pomme, le feuillage d'un cyclamen)"""
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=ech;n.inputs['Detail'].default_value=det;L.new(co.outputs['Object'],n.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=p0;e[1].position=p1;e[0].color=lin(c1);e[1].color=lin(c2);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return f
def degrade(c1,c2,a,b_,axe=2):
    """dégradé le long d'un axe local de l'objet, de a à b"""
    def f(N,L,b,co):
        s=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Object'],s.inputs[0]);m=N.new('ShaderNodeMapRange');m.inputs['From Min'].default_value=a;m.inputs['From Max'].default_value=b_;L.new(s.outputs[axe],m.inputs['Value'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].color=lin(c1);e[1].color=lin(c2);L.new(m.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return f
def veines(c1,c2,ech=6,dist=7,p=.8,l=.07):
    """veines claires dans une matière sombre (le persillé d'une viande)"""
    def f(N,L,b,co):
        w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=ech;w.inputs['Distortion'].default_value=dist;w.inputs['Detail'].default_value=4;w.inputs['Detail Scale'].default_value=2.5;L.new(co.outputs['Object'],w.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=p;e[1].position=p+l;e[0].color=lin(c1);e[1].color=lin(c2);L.new(w.outputs['Fac'],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return f
def coupe(o,chair,z=0,haut=True):
    """tranche l'objet par un plan horizontal (garde le bas si haut=True) ; la tranche prend la matière « chair »"""
    c=box(0,0,z if haut else z-2,2,2,2,chair,0);c.hide_render=True;c.display_type='WIRE';o.data.materials.append(chair)
    b=o.modifiers.new('bo','BOOLEAN');b.object=c;b.operation='DIFFERENCE';b.solver='EXACT';return o
def lobes(profil,nl,amp,m,x=0,y=0,z=0,n=64,tors=0):
    """solide de révolution à côtes (poivron, potiron) : profil = [(rayon, hauteur)…]"""
    k=len(profil)-1
    def f(u,v):
        q=min(k-1,int(v*k));t=v*k-q;r=profil[q][0]*(1-t)+profil[q+1][0]*t;h=profil[q][1]*(1-t)+profil[q+1][1]*t;a=u*2*PI
        r*=1+amp*math.cos(nl*a+tors*v)*math.sin(PI*min(1,v*1.15));return(x+r*math.cos(a),y+r*math.sin(a),z+h)
    return grille(n+1,k*4+1,f,m)
def BOISP():return bois('o_peuplier','#d6b884','#ecd8ac',.7,0,ech=7)
def cagette(w=.40,d=.28,h=.085,papier=None,fond=None):
    """la cagette en peuplier du marché"""
    b=BOISP();e=.005
    for i in range(6):box(-w/2+w*(i+.5)/6,0,0,w/6-.004,d,e,b,.0008)
    for sx in(-1,1):
        for sy in(-1,1):box(sx*(w/2-.011),sy*(d/2-.011),0,.02,.02,h,b,.002)
        for k in range(2):box(sx*(w/2-.0025),0,.012+k*h*.52,e,d-.004,h*.34,b,.0008)
    for sy in(-1,1):
        for k in range(2):box(0,sy*(d/2-.0025),.012+k*h*.52,w-.004,e,h*.34,b,.0008)
    if papier:box(0,0,e,w-.03,d-.03,.002,papier,.0005)
    if fond:box(0,0,e,w-.014,d-.014,fond[1],fond[0],.004)                 # un lit qui remplit la cagette sous les pièces du dessus
def tas(fab,nx,ny,w,d,z,dz,couches=2,g=1,jit=.22,tourne=360):
    """range des pièces en couches dans un rectangle w × d ; fab(R,k) dessine une pièce à l'origine"""
    R=H(g);k=0
    for c in range(couches):
        ax,ay=nx-c,ny-c
        if ax<1 or ay<1:break
        for i in range(ax):
            for j in range(ay):
                x=(i-(ax-1)/2)*w/nx+R.uniform(-1,1)*jit*w/nx;y=(j-(ay-1)/2)*d/ny+R.uniform(-1,1)*jit*d/ny
                with at(x,y,rot=R.uniform(-tourne/2,tourne/2),z=z+c*dz):fab(R,k)
                k+=1
def papier_boucher(w=.36,d=.26):return box(0,0,0,w,d,.002,MAT('#f1e9df',.5,coat=.2),.0005)
def feuille(x,y,z,l,w,m,rot=(0,0,0)):return ell(x,y,z,l,w,.0018,m,rot=rot,n=16)
VERT=lambda:MAT('#3f6b22',.55)
@contextmanager
def penche(rx=0,ry=0,x=0,y=0,z=0):
    """tout ce qui est créé dans le bloc est penché (degrés) autour du point (x,y,z) ; rx > 0 : le haut vient vers la caméra"""
    PILE.append(PILE[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Rotation(math.radians(rx),4,'X')@Matrix.Translation((-x,-y,-z)));yield;PILE.pop()
def bractee(x,y,z,L,w,m,rot=(0,0,0),ep=.3,n=14):
    """feuille épaisse et pointue, debout (pointe vers +z), mince selon y ; z = son milieu"""
    return tour([(0,-L),(w*.75,-L*.6),(w,-L*.1),(w*.8,L*.45),(w*.35,L*.85),(0,L)],x,y,z,m,n=n,rot=rot,ech=(1,ep,1))
def contour(rx,ry,g=1,irr=.12,n=40):
    """contour arrondi irrégulier (une tranche de viande)"""
    R=H(g);f=[R.uniform(0,6.28) for _ in range(3)];P=[]
    for i in range(n):
        a=i/n*2*PI;k=1+irr*(math.sin(2*a+f[0])*.6+math.sin(3*a+f[1])*.4+math.sin(5*a+f[2])*.2);P.append((rx*math.cos(a)*k,ry*math.sin(a)*k))
    return P
def verre(r1,r2,h,ep=.0025,fond=.012,m=None):
    """verre droit ou évasé (r1 en bas, r2 en haut)"""
    return tour([(0,0),(r1-.003,0),(r1,.003),(r2,h),(r2-ep,h),(r1-ep,fond),(0,fond)],0,0,0,m or VERRE(),n=56)
def liquide(r1,r2,h,z0,z1,m,ep=.0025,jeu=.0006):
    """le liquide d'un verre(r1,r2,h), de z0 à z1"""
    f=lambda z:r1+(r2-r1)*z/h-ep-jeu;return tour([(0,z0),(f(z0),z0),(f(z1),z1),(0,z1)],0,0,0,m,n=56)
def pot(r1=.055,r2=.07,h=.1,m=None):
    """pot de fleurs en terre cuite avec sa terre"""
    m=m or mat('p_terre','#b5643c',.8,bump=.1,bs=120,var=.1);tour([(0,0),(r1,0),(r2*.97,h*.8),(r2*1.04,h*.8),(r2*1.04,h),(r2*.92,h),(r2*.9,h*.88),(0,h*.88)],0,0,0,m,n=48)
    cyl(0,0,h*.86,r2*.9,.006,MAT('#2a1c12',.95,bump=.6,bs=160),n=32,bev=.001)
def creuse(o,c):
    """enlève à l'objet o la forme c (qui reste cachée)"""
    c.hide_render=True;c.display_type='WIRE';b=o.modifiers.new('bo','BOOLEAN');b.object=c;b.operation='DIFFERENCE';b.solver='EXACT';return o
def planche(w=.34,d=.26):box(0,0,0,w,d,.014,BOISC(),.004)
INC=30      # les cagettes sont inclinées vers le public, comme au marché

# ---------- fruits et légumes : un kilo, ou une pièce, comme à l'étal ----------
def _tomate(R,k=0,r=.035):
    ell(0,0,r*.84,r,r,r*.84,mat('p_tomate','#c41c0e',.2,coat=.7,sss=.15));v=VERT()
    for a in range(5):feuille(.011*math.cos(a*1.257),.011*math.sin(a*1.257),r*1.675,.012,.0035,v,rot=(0,-16,math.degrees(a*1.257)))
    cyl(0,0,r*1.64,.0022,.012,v,n=8,bev=.0005)
@objet('tomates',k=.88,rz=-14,incl=INC)
def _():
    cagette(.31,.17,.05);tas(_tomate,4,2,.29,.15,.006,.05,1,g=2,jit=.06)
def _pomme(R,k=0,r=.037):
    m=mat('p_pomme','#b8281c',.28,coat=.5,tex=bicolore('#cfc04a','#a81a16',ech=1.1,p0=.38,p1=.6,det=2))
    ell(0,0,r*.93,r,r,r*.93,m,rot=(R.uniform(-15,15),R.uniform(-15,15),0));cyl(0,0,r*1.8,.0018,.016,MAT('#4a3018',.7),n=8,bev=.0005)
@objet('pommes',k=.86,rz=-14,incl=INC)
def _():
    cagette(.25,.18,.05);tas(_pomme,3,2,.23,.155,.006,.05,1,g=3,jit=.06)
@objet('bananes',k=.9,rz=24)
def _():
    j=mat('p_banane','#e2bb1e',.45,coat=.15,var=.1,bs=20);b=MAT('#4a3a1a',.7);Rb=.13
    for i in range(6):
        yi=(i-2.5)*.034;P=[]
        for q in range(9):
            t=q/8;f=-1.05+2.0*t;P.append((Rb*math.sin(f),yi*(1-.8*(1-t)**3),Rb*(1-math.cos(f))*.9+.02+abs(i-2.5)*.004))
        tube(P,.0175,j,rs=[.35,.8,1,1,1,1,.9,.6,.3]);ell(P[-1][0]+.004,P[-1][1],P[-1][2]+.004,.004,.004,.004,b)
    ell(-Rb*math.sin(1.05)-.004,0,Rb*(1-math.cos(1.05))*.9+.024,.018,.024,.012,MAT('#6a5a22',.7))
def _citron(R,k=0,r=.027):
    m=mat('p_citron','#e8c61c',.4,coat=.25,bump=.22,bs=45);ell(0,0,r,r*1.32,r,r,m)
    for s in(-1,1):ell(s*r*1.3,0,r,r*.22,r*.2,r*.2,m)
@objet('citrons',k=.84,rz=-14,incl=INC)
def _():
    cagette(.3,.14,.04);tas(_citron,4,2,.29,.125,.006,.045,1,g=4,tourne=50,jit=.06)
def _orange(R,k=0,r=.04):
    ell(0,0,r,r,r,r*.97,mat('p_orange','#e8801a',.42,coat=.2,bump=.25,bs=55),rot=(R.uniform(-30,30),R.uniform(-30,30),0));cyl(0,0,r*1.93,.004,.003,MAT('#4a6a22',.7),n=10,bev=.001)
@objet('oranges',k=.86,rz=-14,incl=INC)
def _():
    cagette(.27,.19,.05);tas(_orange,3,2,.25,.165,.006,.05,1,g=5,jit=.05)
def _clementine(R,k=0,r=.027):
    ell(0,0,r*.82,r,r,r*.82,mat('p_clem','#ea6a10',.4,coat=.25,bump=.2,bs=50));cyl(0,0,r*1.6,.003,.003,MAT('#4a6a22',.7),n=10,bev=.001)
    if k%3==0:feuille(.016,0,r*1.66,.022,.009,mat('p_clemf','#2f5a1e',.4,coat=.3),rot=(10,-12,R.uniform(0,360)))
@objet('clementines',k=.86,rz=-14,incl=INC)
def _():
    cagette(.25,.19,.04);tas(_clementine,4,3,.235,.17,.006,.04,1,g=6,jit=.08)
def _poire(R,k=0):
    m=mat('p_poire','#b7b43c',.4,coat=.2,tex=bicolore('#c4c048','#9a7228',ech=30,p0=.52,p1=.8))
    with penche(rx=-R.uniform(66,76)):
        tour([(0,0),(.02,.003),(.032,.02),(.035,.04),(.03,.06),(.021,.078),(.016,.092),(.011,.102),(0,.105)],0,0,0,m,n=32,sub=1);cyl(0,0,.103,.002,.02,MAT('#4a3018',.7),n=8,bev=.0005)
@objet('poires',k=.86,rz=-14,incl=INC)
def _():
    cagette(.27,.25,.05)
    for i in range(6):
        with at((i%3-1)*.082,(i//3-.5)*.118-.052,rot=(i*37)%14-7,z=.04):_poire(H(i),i)
def _champi(R,k=0):
    s=R.uniform(.9,1.2);b=mat('p_champi','#efe7d8',.75,var=.06,bs=30);t=(R.uniform(-28,28),R.uniform(-28,28),0)
    tour([(0,0),(.009,0),(.0095,.02),(0,.02)],0,0,0,b,n=18,rot=t,ech=(s,s,s));tour([(0,.016),(.014,.014),(.024,.018),(.026,.026),(.021,.036),(.011,.042),(0,.044)],0,0,0,b,n=26,rot=t,ech=(s,s,s))
@objet('champignons',k=.86,rz=-14,incl=INC)
def _():
    cagette(.28,.2,.045,fond=(MAT('#d8ceb8',.9),.012));tas(_champi,5,4,.26,.18,.018,.03,2,g=8,jit=.12)
def _carotte(R,k=0):
    m=mat('p_carotte','#e06a14',.5,bump=.3,bs=380,var=.08);L=R.uniform(.16,.19);s=-1 if k%2 else 1
    tour([(0,0),(.004,.001),(.011,.06),(.016,L-.012),(.012,L-.003),(.004,L)],-s*L/2,0,.017,m,n=20,rot=(0,90*s,0))
    for q in(-1,0,1):tube([(s*L/2,0,.017),(s*(L/2+.02),q*.006,.019),(s*(L/2+.04),q*.014,.018+abs(q)*.004)],.0026,VERT(),rs=[1,.9,.6])
@objet('carottes',k=.9,rz=-14,incl=INC)
def _():
    cagette(.3,.27,.04);tas(_carotte,1,8,.02,.27,.006,.03,1,g=9,jit=.06,tourne=8)
@objet('poireaux',k=1,rz=-32)
def _():
    R=H(5);v=mat('p_poireauf','#2f6a22',.5,var=.15,bs=20);bl=mat('p_poireau','#f2f0e0',.45,coat=.2,tex=degrade('#f4f2e4','#3f7a2c',.15,.29))
    for i,(y,z) in enumerate([(-.036,0),(0,0),(.036,0),(-.018,.031),(.018,.031)]):
        with at(R.uniform(-.012,.012),y,rot=R.uniform(-3,3),z=z):
            tour([(0,0),(.014,.002),(.017,.02),(.016,.3),(.012,.32),(0,.32)],-.24,0,.018,bl,n=24,rot=(0,90,0));ell(-.245,0,.018,.008,.013,.013,MAT('#cdbb8e',.9,bump=.6,bs=220))
            for q in range(4):ell(.16,(q-1.5)*.011,.02+q*.005,.11,.012,.003,v,rot=(R.uniform(-25,25),-5-q*3,(q-1.5)*8))
    for x in(-.14,.02):tore(x,0,.034,.058,.0022,MAT('#b8a070',.9),rot=(0,90,0),ech=(.62,1,1))
def _endive(R,k=0):
    m=mat('p_endive','#f3efdf',.4,coat=.3,tex=degrade('#f5f1e3','#e3d75c',.07,.135));s=-1 if k%2 else 1
    tour([(0,0),(.013,.002),(.022,.03),(.024,.07),(.019,.105),(.008,.132),(0,.138)],-s*.069,0,.024,m,n=24,rot=(0,90*s,0))
@objet('endives',k=.86,rz=-14,incl=INC)
def _():
    cagette(.2,.31,.04,papier=MAT('#2f3f96',.8));tas(_endive,1,6,.02,.3,.008,.03,1,g=10,jit=.05,tourne=8)
def _oignon(R,k=0):
    m=mat('p_oignon','#b8762a',.3,coat=.45,var=.22,bs=40)
    tour([(0,0),(.012,.002),(.03,.014),(.036,.032),(.031,.05),(.017,.062),(.006,.069),(.003,.078),(0,.08)],0,0,0,m,n=28,rot=(R.uniform(-14,14),R.uniform(-14,14),0),sub=1)
@objet('oignons',k=.86,rz=-14,incl=INC)
def _():
    cagette(.31,.17,.045);tas(_oignon,4,2,.29,.15,.006,.05,1,g=11,jit=.06)
def _patate(R,k=0):
    r=.031*R.uniform(.9,1.15);bosse(ell(0,0,r*.78,r*1.35,r,r*.78,mat('p_patate','#b89a66',.85,bump=.35,bs=45,var=.15),rot=(R.uniform(-10,10),0,0)),.12,.6)
@objet('patates',k=.86,rz=-14,incl=INC)
def _():
    cagette(.31,.21,.045,fond=(MAT('#6a5236',.9),.01));tas(_patate,4,3,.29,.19,.014,.04,1,g=12,jit=.08,tourne=60)
def _courgette(R,k=0):
    m=mat('p_courgette','#2c5a1c',.38,coat=.3,tex=bicolore('#234a16','#5f8a3a',ech=260,p0=.45,p1=.7));s=-1 if k%2 else 1;L=.2
    tour([(0,0),(.012,.003),(.019,.02),(.021,.1),(.019,.18),(.012,.197),(0,.2)],-s*L/2,0,.021,m,n=24,rot=(0,90*s,0));tour([(0,0),(.008,0),(.006,.02),(0,.02)],s*(L/2-.002),0,.021,MAT('#8f9a5a',.7),n=10,rot=(0,90*s,0))
@objet('courgettes',k=.86,rz=-14,incl=INC)
def _():
    cagette(.27,.2,.04);tas(_courgette,1,4,.02,.19,.006,.03,1,g=13,jit=.04,tourne=6)
def _poivron(R,k=0):
    c=['#b8160f','#e2b012','#2f6a1c'][k%3]
    lobes([(0,0),(.02,.002),(.036,.02),(.04,.05),(.038,.075),(.028,.09),(.012,.088),(0,.082)],3+k%2,.09,mat('p_poivron'+c,c,.15,coat=.9),tors=.6);cyl(0,0,.08,.006,.026,MAT('#4a7a2a',.5),r2=.004,n=12,bev=.002)
@objet('poivrons',k=.86,rz=-14,incl=INC)
def _():
    cagette(.3,.2,.05);tas(_poivron,3,2,.28,.17,.006,.05,1,g=14,jit=.05)
@objet('haricots',k=.86,rz=-14,incl=INC)
def _():
    cagette(.28,.2,.04,fond=(MAT('#3a6a26',.8),.02));R=H(9);m=mat('p_haricot','#3f7a26',.45,coat=.2,var=.12,bs=30)
    for i in range(150):
        a=R.gauss(0,.45);x=R.uniform(-.075,.075);y=R.uniform(-.06,.06);z=.03+(i/150)*.028;L=R.uniform(.09,.125);c=R.uniform(-.012,.012);dx,dy=math.cos(a),math.sin(a)
        tube([(x-dx*L/2,y-dy*L/2,z),(x-dy*c,y+dx*c,z+.003),(x+dx*L/2,y+dy*L/2,z)],.0036,m,rs=[.35,1,.3])
@objet('avocat',k=.6,rz=-22)
def _():
    P=[(0,0),(.018,.003),(.03,.02),(.034,.045),(.03,.07),(.022,.09),(.014,.104),(.006,.11),(0,.111)];pe=mat('p_avocat','#232f18',.5,bump=.6,bs=500);ch=mat('p_avochair','#dfe08a',.45,coat=.2)
    tour(P,-.085,.05,.034,pe,n=40,rot=(0,90,0),sub=1)
    with penche(rx=38,x=0,y=-.04,z=.034):
        coupe(tour(P,-.03,-.04,.034,pe,n=40,rot=(0,90,0),sub=1),ch,z=.034);ell(.012,-.04,.034,.017,.017,.015,MAT('#6a4424',.4,coat=.3))
@objet('kiwi',k=.5,rz=-12)
def _():
    pe=mat('p_kiwi','#7a5a30',.9,bump=.5,bs=90,var=.1);ch=mat('p_kiwichair','#8fb83a',.35,coat=.4);ell(-.04,.03,.026,.034,.026,.026,pe)
    with penche(rx=52,x=.04,y=-.02,z=.034):
        coupe(ell(.04,-.02,.034,.026,.026,.034,pe),ch,z=.034);ell(.04,-.02,.0345,.008,.006,.001,MAT('#eef0d0',.5))
        for i in range(18):a=i/18*2*PI;ell(.04+.013*math.cos(a),-.02+.011*math.sin(a),.0347,.0022,.001,.0008,NOIR(),rot=(0,0,math.degrees(a)))
@objet('artichaut',k=.62)
def _():
    v=mat('p_arti','#7d9646',.55,tex=degrade('#869e4c','#6d5a72',.004,.026));cyl(0,0,0,.011,.045,MAT('#8a9c52',.6),n=16,bev=.003);zc=.086;Rr=.043;Rz=.047;ell(0,0,zc,Rr*.9,Rr*.9,Rz*.9,MAT('#6f8a40',.6))
    for L,(phi,n) in enumerate([(124,8),(106,10),(88,10),(70,9),(52,8),(35,6),(18,4)]):
        f=math.radians(phi);r=Rr*math.sin(f);z=zc+Rz*math.cos(f);s=1-L*.07
        for i in range(n):a=(i+.5*(L%2))/n*360;ar=math.radians(a);bractee(r*math.sin(ar),-r*math.cos(ar),z,.024*s,.02*s,v,rot=(phi-90+9,0,a))
@objet('choufleur',k=.78)
def _():
    b=mat('p_chou','#f2ecd8',.8,bump=.8,bs=14);R=H(4);bosse(ell(0,0,.075,.085,.085,.06,b),.1,.35)
    for i in range(90):
        a=R.uniform(0,2*PI);t=R.uniform(0,1.3);r=.08*math.sin(t);ell(r*math.cos(a),r*math.sin(a),.075+.056*math.cos(t),.014,.014,.012,b)
    f=mat('p_choufeuille','#5a8a3a',.5,tex=bicolore('#3f7028','#6f9c48',ech=9,p0=.4,p1=.7));n_=MAT('#d8e2b4',.5)
    for i in range(13):
        a=i/13*360+R.uniform(-8,8);ar=math.radians(a);h=R.uniform(.05,.068);bractee(.086*math.sin(ar),-.086*math.cos(ar),.056,h,.052,f,rot=(9,0,a),ep=.16);bractee(.09*math.sin(ar),-.09*math.cos(ar),.05,h*.82,.007,n_,rot=(10,0,a),ep=.5,n=8)
@objet('pamplemousse',k=.72,rz=-12)
def _():
    pe=mat('p_pample','#f0b45a',.4,coat=.25,bump=.2,bs=50);pi=MAT('#f6ecc8',.7);ch=mat('p_pamplechair','#f07f72',.25,coat=.5,bump=.3,bs=450);r=.055;ell(-.055,.045,r*.95,r,r,r*.95,pe)
    with penche(rx=56,x=.06,y=-.04,z=r):
        coupe(ell(.06,-.04,r,r,r,r*.95,pe),pi,z=r);cyl(.06,-.04,r,r*.86,.0015,ch,n=48,bev=0);cyl(.06,-.04,r+.0012,.006,.001,pi,n=16,bev=0)
        for i in range(6):box(.06,-.04,r+.0012,r*1.7,.0022,.0008,pi,0,rot=(0,0,i/6*180))
@objet('baguettes',k=1,rz=-22)
def _():
    c=mat('p_baguette','#c58a3c',.7,bump=.35,bs=260,tex=bicolore('#d9a85a','#a8662a',ech=18,p0=.4,p1=.7));g=MAT('#ecd6a4',.85)
    def bag(y,z,a):
        with at(0,y,rot=a,z=z):
            tour([(0,0),(.012,.004),(.024,.03),(.028,.1),(.028,.5),(.024,.57),(.012,.596),(0,.6)],-.3,0,.024,c,n=24,rot=(0,90,0),ech=(.85,1,1))
            for i in range(5):ell(-.2+i*.1,0,.047,.045,.008,.004,g,rot=(0,0,32))
    bag(-.062,0,2);bag(0,0,-1);bag(.062,0,1.5);bag(-.03,.043,-2)

# ---------- boucherie, charcuterie ----------
def _papier(w=.36,d=.27):box(0,0,0,w,d,.003,MAT('#f3ebe2',.45,coat=.3),.001)
def _gras(P,z,r=.005,part=(0,1)):
    n=len(P);a,b=int(part[0]*n),int(part[1]*n);tube([(P[i%n][0],P[i%n][1],z) for i in range(a,b+1)],r,MAT('#f3e6d2',.4,coat=.3),ferme=part==(0,1))
@objet('entrecote',k=.86,rz=-12,incl=34)
def _():
    _papier(.34,.26);P=contour(.128,.08,g=11,irr=.2);forme(P,.024,mat('p_boeuf','#7a1210',.38,coat=.4,tex=bicolore('#7c1311','#c99a88',ech=60,p0=.69,p1=.74,det=6)),z=.003,bev=.008)
    _gras(P,.015,.0095,(.0,.7));g=MAT('#f0dfca',.4,coat=.3);tube([(-.07,.035,.0265),(-.03,.012,.0275),(.01,.02,.0275),(.045,-.005,.0265)],.0045,g,rs=[.5,1.2,.9,.4]);ell(.03,.03,.024,.014,.008,.005,g,rot=(0,0,-30))
def _roti(L,Rr,m,n=7,gras=None,hg=1.5):
    P=[(0,0)]+[(Rr*min(1,.55+5*t,.55+5*(1-t))*(1+.05*abs(math.sin(PI*t*n))),L*t) for t in [i/60 for i in range(61)]]+[(0,L)]
    tour(P,-L/2,0,Rr*.9,m,n=36,rot=(0,90,0),ech=(.9,1,1))
    if gras:coupe(tour([(r*1.035,h) for r,h in P],-L/2,0,Rr*.9,gras,n=36,rot=(0,90,0),ech=(.9,1,1)),gras,z=Rr*hg,haut=False)
    for i in range(1,n):tore(-L/2+L*i/n,0,Rr*.9,Rr*1.0,.0022,MAT('#efe6d0',.9),rot=(0,90,0),ech=(.92,1,1))
    tube([(-L/2+.012,0,Rr*1.82),(0,0,Rr*1.86),(L/2-.012,0,Rr*1.82)],.0022,MAT('#efe6d0',.9))
@objet('filetboeuf',k=.86,rz=-20,incl=22)
def _():
    _papier(.34,.2);
    with at(0,0,z=.003):_roti(.27,.043,mat('p_filet','#6a1213',.42,coat=.3,bump=.2,bs=60,var=.15),gras=MAT('#f1e2cc',.45,coat=.2),hg=1.62)
@objet('rotiporc',k=.86,rz=-20,incl=22)
def _():
    _papier(.32,.22)
    with at(0,0,z=.003):_roti(.23,.052,mat('p_porc','#d88a82',.45,coat=.25,bump=.1,bs=50,var=.08),n=6,gras=MAT('#f4ead8',.45,coat=.2),hg=1.45)
@objet('escalope',k=.86,rz=-12,incl=34)
def _():
    planche(.34,.26);m=mat('p_veau','#dc968e',.4,coat=.3,tex=bicolore('#d98f88','#ecbcb2',ech=30,p0=.5,p1=.75,det=3))
    forme(contour(.095,.07,g=5,irr=.14),.008,m,x=-.055,y=.03,z=.014,bev=.003,rot=(0,0,12));forme(contour(.09,.066,g=8,irr=.14),.008,m,x=.055,y=-.03,z=.0225,bev=.003,rot=(3,-4,-20))
@objet('jambon',k=.86,rz=-12,incl=34)
def _():
    planche(.34,.26);m=mat('p_jambon','#e88a98',.4,coat=.25,tex=bicolore('#ec94a0','#de7888',ech=14,p0=.4,p1=.7))
    for i in range(4):
        P=[(x,y if y>-.045 else -.045) for x,y in contour(.098,.07,g=2,irr=.05,n=48)];x=-.06+i*.04;z=.014+i*.004
        with penche(ry=-5,x=x,z=z):forme(P,.0035,m,x=x,y=.01-i*.012,z=z,bev=.001,rot=(0,0,-6+i*4));_g=[(px+x,py+.01-i*.012) for px,py in P]
        with penche(ry=-5,x=x,z=z):_gras(_g,z+.0018,.0032,(.02,.48))
# ---------- marée ----------
def _coquille(Rr=.062,creux=1):
    m=mat('p_stjacques','#c98f6f',.5,tex=bicolore('#d6a482','#9a5a48',ech=22,p0=.35,p1=.7))
    def f(u,v):
        a=(u-.5)*2.25;r=Rr*(v**.8);z=creux*(.016*math.sin(PI*v**.7)*math.cos(a*.6)+.0022*v*math.cos(u*2*PI*14));return(r*math.sin(a),r*math.cos(a)-Rr*.5,z+.004)
    o=grille(57,14,f,m);s=o.modifiers.new('so','SOLIDIFY');s.thickness=.0035;box(0,-Rr*.5,.002,Rr*.62,.014,.004,m,.0015);return o
@objet('saintjacques',k=.86,rz=-14,incl=INC)
def _():
    cagette(.3,.22,.04,fond=(MAT('#e6eef2',.25,coat=.6,bump=.9,bs=30),.014));R=H(3)
    for i,(x,y,a) in enumerate([(-.09,.045,10),(.02,.055,-18),(.1,.04,8),(-.055,-.04,-12)]):
        with at(x,y,rot=a+180,z=.016+(i%2)*.004):_coquille()
    with at(.075,-.045,rot=170,z=.018):
        _coquille(creux=-.6);cyl(0,.004,.004,.02,.014,MAT('#f6efe2',.3,coat=.5),n=28,bev=.005);tore(0,.004,.008,.027,.007,MAT('#e8742a',.35,coat=.5),arc=.45,rot=(0,0,200),ech=(1,1,.8))
def _huitre(R,k=0):
    L=R.uniform(.046,.054);o=bosse(ell(0,0,.012,L,L*.62,.014,mat('p_huitre','#7d766a',.85,bump=.9,bs=5,tex=bicolore('#8f887a','#4f4a44',ech=2.2,p0=.35,p1=.7)),rot=(0,0,0)),.35,.5)
    coupe(o,mat('p_nacre','#f1eee6',.18,coat=.8),z=.015);ell(.004,0,.0155,L*.62,L*.4,.005,mat('p_huitrechair','#c9c0a8',.25,coat=.7,sss=.2));tore(.004,0,.0165,L*.5,.0025,MAT('#4a463e',.4),ech=(1,.62,.6),n=24,k=8)
@objet('huitres',k=.9,incl=34)
def _():
    tour([(0,0),(.12,0),(.165,.018),(.17,.018),(.17,.022),(.12,.006),(0,.006)],0,0,0,ACIER(),n=64);bosse(cyl(0,0,.008,.15,.012,mat('p_glace','#eef6fa',.2,coat=.6,bump=.9,bs=40,sss=.3),n=48,bev=.006),.006,.02,sub=0);R=H(6)
    for i in range(9):
        a=i/9*360;ar=math.radians(a)
        with at(.108*math.sin(ar),-.108*math.cos(ar),rot=a+90+R.uniform(-8,8),z=.017):_huitre(R,i)
    for i in range(3):
        a=i/3*360+20;ar=math.radians(a)
        with at(.04*math.sin(ar),-.04*math.cos(ar),rot=a+90,z=.02):_huitre(R,i)
    pe=mat('p_citron','#e8c61c',.4,coat=.25,bump=.22,bs=45)
    with at(0,0,z=.02):coupe(ell(0,0,0,.026,.026,.03,pe),MAT('#f3e58a',.3,coat=.5,bump=.3,bs=300),z=.012)
def _moule(R,k=0,ouverte=False):
    m=mat('p_moule','#16182a',.22,coat=.7,tex=degrade('#2a2c48','#0c0c16',-.6,.9,axe=0));P=[(0,0),(.006,.004),(.012,.02),(.0135,.04),(.009,.058),(0,.066)]
    if ouverte:
        for s in(-1,1):tour(P,-.033,0,.012,m,n=18,rot=(s*24,90,0),ech=(.5,1,1))
        ell(.002,0,.02,.02,.009,.008,MAT('#e9892a',.4,coat=.4))
    else:tour(P,-.033,0,.012,m,n=18,rot=(R.uniform(-30,30),90,0),ech=(.72,1,1))
@objet('moules',k=.78,rz=-18)
def _():
    e=mat('p_cocotte','#1c1e24',.25,coat=.8);tour([(0,0),(.1,0),(.125,.012),(.13,.1),(.134,.104),(.13,.108),(.122,.1),(.117,.02),(0,.014)],0,0,0,e,n=64)
    for s in(-1,1):tore(s*.142,0,.092,.022,.006,e,rot=(90,0,90),ech=(1,.8,1))
    R=H(8);bosse(ell(0,0,.09,.118,.118,.03,MAT('#101220',.3,coat=.5)),.02,.1,sub=0)
    for i in range(58):
        a=R.uniform(0,2*PI);t=R.uniform(0,1)**.6;r=.1*t
        with at(r*math.cos(a),r*math.sin(a),rot=R.uniform(0,360),z=.096+.03*(1-t*t)+R.uniform(0,.008)):
            with penche(rx=R.uniform(-25,25),z=.012):_moule(R,i,ouverte=i%5==0)
def _crevette(R,k=0):
    m=mat('p_crevette','#f08a62',.3,coat=.6,tex=bicolore('#f6a67e','#e8643e',ech=160,p0=.4,p1=.65,det=1));Rc=.02;P=[]
    for q in range(9):t=q/8;f=-.6+3.5*t;P.append((Rc*math.cos(f)*(1+.35*t),0,Rc*math.sin(f)*(1+.35*t)))
    tube(P,.0085,m,rs=[1.05,1.15,1.1,1,.9,.78,.62,.45,.3]);x,_,z=P[-1];ell(x-.004,0,z-.003,.008,.007,.0018,m,rot=(0,35,0));x,_,z=P[0];ell(x+.004,0,z-.006,.0015,.0015,.0015,NOIR())
    for s in(-1,1):tube([(x,s*.003,z-.007),(x+.02,s*.012,z-.03),(x+.012,s*.02,z-.055)],.0006,MAT('#e88a66',.5))
@objet('crevettes',k=.8,incl=30)
def _():
    tour([(0,0),(.09,0),(.15,.016),(.156,.018),(.15,.022),(.09,.007),(0,.007)],0,0,0,CERAM('#f2f0ea'),n=64);R=H(12)
    for i in range(34):
        a=R.uniform(0,2*PI);t=R.uniform(0,1)**.55;r=.1*t
        with at(r*math.cos(a),r*math.sin(a),rot=R.uniform(0,360),z=.012+.045*(1-t)+R.uniform(0,.006)):
            with penche(rx=R.uniform(55,95),z=.0):_crevette(R,i)
    pe=mat('p_citron','#e8c61c',.4,coat=.25,bump=.22,bs=45)
    with at(.115,-.06,rot=30,z=.02):
        with penche(rx=60):coupe(ell(0,0,.0,.024,.024,.03,pe),MAT('#f3e58a',.3,coat=.5,bump=.3,bs=300),z=.0)
# ---------- fleurs ----------
def _soliflore(c='#ffffff',h=.16):
    tour([(0,0),(.03,0),(.034,.01),(.03,h*.45),(.013,h*.8),(.014,h),(.011,h),(.0105,h*.8),(.027,h*.45),(.03,.016),(0,.014)],0,0,0,VERRE(c),n=48);tour([(0,.016),(.0285,.016),(.0262,h*.42),(0,h*.42)],0,0,0,EAU(),n=40)
def _tige(P,r=.0035):return tube(P,r,MAT('#3f6b22',.5))
@objet('rose',k=.92,rz=-8)
def _():
    _soliflore(h=.13);_tige([(0,0,.02),(.002,0,.12),(-.005,0,.2),(.003,0,.27)],.0038);v=mat('p_rosef','#2f5a22',.4,coat=.3);r=mat('p_rose','#8a0c16',.5,sheen=.3,tex=degrade('#5a060d','#a8121e',-.03,.035))
    for z,s in((.15,1),(.195,-1)):
        tube([(0,0,z),(s*.03,-.01,z+.02),(s*.05,-.014,z+.026)],.0016,MAT('#3f6b22',.5))
        for q,(dx,dz) in enumerate([(.078,.03),(.05,.048),(.052,.006)]):bractee(s*dx,-.016,z+dz,.024,.014,v,rot=(80,s*(60-q*40),0),ep=.12)
    for i in range(5):bractee(.003+.014*math.cos(i*1.257),.014*math.sin(i*1.257),.268,.018,.007,v,rot=(0,118,math.degrees(i*1.257)),ep=.3,n=8)
    zc=.308;ell(.003,0,zc,.022,.022,.03,r)
    for L,(n,rr,th,sz) in enumerate([(3,.012,-10,.85),(4,.019,-4,.95),(5,.026,3,1.05),(5,.033,11,1.12),(6,.039,21,1.15)]):
        for i in range(n):
            a=(i+.37*L)/n*360;ar=math.radians(a);ell(.003+rr*math.sin(ar),-rr*math.cos(ar),zc+.004-L*.004,.026*sz,.006,.036*sz,r,rot=(th,0,a),n=20)
@objet('tulipe',k=.92,rz=10)
def _():
    tour([(0,0),(.034,0),(.04,.012),(.036,.07),(.018,.1),(.016,.12),(.019,.126),(.014,.126),(.012,.1),(0,.1)],0,0,0,CERAM('#2d4a6a'),n=48);_tige([(0,0,.1),(.004,0,.17),(-.004,0,.24),(.002,0,.3)],.0045)
    f=mat('p_tulipef','#5f8f4a',.45,coat=.2)
    for s,L,t in((1,.1,26),(-1,.085,-32)):bractee(s*.034,0,.125+L*.85,L,.024,f,rot=(4,t,90),ep=.14)
    p=mat('p_tulipe','#e8a614',.4,coat=.3,sheen=.3,tex=degrade('#f2c81e','#d8441a',-.04,.05));zc=.345
    for L,(rr,th) in enumerate([(.017,-7),(.023,-3)]):
        for i in range(3):a=(i+.5*L)/3*360;ar=math.radians(a);bractee(.002+rr*math.sin(ar),-rr*math.cos(ar),zc,.05,.03,p,rot=(th,0,a),ep=.3)
@objet('cyclamen',k=.9)
def _():
    pot(.05,.065,.085);R=H(7);f=mat('p_cyclf','#2f5a32',.4,coat=.3,tex=bicolore('#24502c','#9fb8a0',ech=2.2,p0=.5,p1=.72));fl=mat('p_cycl','#d8387a',.45,sheen=.5,tex=degrade('#8a1a52','#e85a96',-.018,.0))
    for L,(n,rr,z,th) in enumerate([(9,.075,.105,66),(7,.045,.125,40),(4,.02,.14,14)]):
        for i in range(n):
            a=(i+.5*L)/n*360+R.uniform(-10,10);ar=math.radians(a);ell(rr*math.sin(ar),-rr*math.cos(ar),z+R.uniform(-.006,.006),.034,.004,.031,f,rot=(th+R.uniform(-8,8),0,a),n=20)
    for i in range(7):
        a=i/7*360+R.uniform(-15,15);ar=math.radians(a);rr=R.uniform(.012,.04);h=R.uniform(.2,.25);x,y=rr*math.sin(ar),-rr*math.cos(ar);tube([(x*.3,y*.3,.1),(x*.8,y*.8,h-.03),(x,y,h),(x*1.25,y*1.25,h-.012)],.0018,MAT('#8a4a42',.5))
        for q in range(5):
            b=q/5*360+a;br=math.radians(b);bractee(x*1.25+.007*math.sin(br),y*1.25-.007*math.cos(br),h+.008,.022,.011,fl,rot=(18,0,b),ep=.18,n=10)
@objet('azalee',k=.9)
def _():
    tour([(0,0),(.06,0),(.085,.1),(.089,.1),(.089,.106),(.078,.106),(.056,.008),(0,.008)],0,0,0,CERAM('#efe9dc'),n=56);R=H(11);cyl(0,0,.02,.012,.1,MAT('#4a3420',.8),n=10,bev=.002)
    bosse(ell(0,0,.2,.125,.125,.095,mat('p_azaf','#234a24',.5,bump=.9,bs=40,var=.2)),.12,.3);fl=mat('p_aza','#e24a86',.5,sheen=.4,tex=bicolore('#ee6a9c','#c82a6a',ech=3,p0=.4,p1=.7));ja=MAT('#f6e08a',.5);fe=mat('p_azaf2','#2f6a2c',.4,coat=.3)
    for i in range(120):
        u=R.uniform(-.25,1);a=R.uniform(0,2*PI);s=math.sqrt(1-u*u);x,y,z=.128*s*math.cos(a),.128*s*math.sin(a),.2+.098*u;az=math.degrees(math.atan2(x,-y));th=math.degrees(math.acos(max(-1,min(1,u))))
        if i%4==3:ell(x,y,z,.02,.009,.002,fe,rot=(th,0,az),n=10);continue
        for q in range(5):
            with at(x,y,rot=az,z=z):
                with penche(rx=-th):ell(.011*math.cos(q*1.257),.011*math.sin(q*1.257),.004,.012,.009,.0025,fl,rot=(0,0,math.degrees(q*1.257)),n=12)
        with at(x,y,rot=az,z=z):
            with penche(rx=-th):ell(0,0,.006,.003,.003,.003,ja,n=8)

# ---------- énergie ----------
def _litre(c,liq):
    """un litre dans une bouteille graduée, le pistolet de la pompe dans le goulot"""
    bocal(.045,.21,VERRE(),col=.45);tour([(0,.009),(.0405,.009),(.0405,.152),(0,.152)],0,0,0,mat('p_carb'+liq,liq,.04,trans=.7,ior=1.4,em=.45),n=40);texte('1 L',0,-.0462,.09,.034,MAT('#f6f6f2',.5),ext=.0008)
    for z in(.04,.066,.092,.118,.144):box(-.03,-.0452,z,.012,.001,.0016,MAT('#f6f6f2',.5),0)
    a=ACIER();p=PLAST(c);n=MAT('#141416',.6)
    with penche(ry=10,x=0,z=.2):
        tube([(0,0,.16),(0,0,.25),(.03,0,.3),(.09,0,.323)],.0095,a);box(.15,0,.298,.13,.04,.05,p,.012);box(.205,0,.2,.042,.036,.11,p,.012,rot=(0,-16,0));box(.15,0,.3,.06,.042,.046,n,.008)
        tube([(.095,0,.3),(.1,0,.22),(.15,0,.195),(.2,0,.2)],.0045,n);box(.14,0,.243,.075,.018,.006,a,.002,rot=(0,10,0))
        tube([(.21,0,.325),(.25,0,.332),(.275,.01,.27),(.25,.03,.12),(.2,.06,.03)],.0115,n)
    tube([(.222,.06,.04),(.2,.075,.014),(.1,.11,.0115),(-.02,.1,.0115),(-.075,.04,.0115)],.0115,n)
@objet('gazole',k=.95,rz=-12)
def _():_litre('#e6b416','#d9b430')
@objet('sp95',k=.95,rz=-12)
def _():_litre('#2c8a3c','#cfdc7a')
@objet('fioul',k=1,rz=28)
def _():
    n=MAT('#1a1a1e',.7);pn=MAT('#141416',.85,bump=.3,bs=200);a=mat('p_cuve','#c9ccd0',.22,me=1,var=.06,bs=8);r=PLAST('#b8231c');vi=mat('p_vitre','#101820',.05,coat=1)
    box(-.02,0,.045,.5,.1,.022,n,.004)
    for x in(-.19,-.09,.17):
        for s in(-1,1):cyl(x,s*.078+(.016 if s>0 else .016),.04,.04,.032,pn,rot=(90,0,0),bev=.008,n=32);cyl(x,s*.078+(.0165 if s>0 else -.0155),.04,.02,.002,ACIER(),rot=(90,0,0),bev=0,n=16)
    box(.185,0,.06,.11,.15,.15,r,.022);box(.2415,0,.132,.004,.128,.062,vi,.001);box(.246,0,.05,.012,.152,.03,ACIER(),.004)
    for s in(-1,1):box(.2,s*.0755,.132,.06,.003,.055,vi,.001);cyl(.2405,s*.052,.095,.012,.004,EMI('#fff2c8',2),rot=(0,90,0),bev=0,n=16)
    tour([(0,0),(.045,.004),(.066,.02),(.07,.04),(.07,.32),(.066,.34),(.045,.356),(0,.36)],-.25,0,.14,a,n=48,rot=(0,90,0))
    for x in(-.2,-.07,.06):tore(x,0,.14,.0708,.0035,ACIER(),rot=(0,90,0),n=48)
    for x in(-.14,-.01):cyl(x,0,.207,.022,.012,ACIER(),n=24,bev=.003)
    box(-.07,-.0708,.117,.17,.004,.05,r,.002);texte('FIOUL',-.07,-.0732,.142,.036,MAT('#f4f2ec',.5),ext=.001);tore(-.268,0,.075,.026,.008,n,rot=(0,90,0));box(-.262,0,.06,.02,.11,.014,ACIER(),.003)
@objet('butane',k=1,rz=-10)
def _():
    b=mat('p_butane','#3a6ea8',.38,coat=.35,var=.1,bs=10);tour([(0,.02),(.1,.02),(.135,.032),(.15,.07),(.15,.4),(.142,.445),(.105,.488),(.05,.505),(0,.508)],0,0,0,b,n=64);tour([(.1,0),(.116,0),(.116,.055),(.1,.055)],0,0,0,b,n=64)
    tour([(.08,.47),(.09,.47),(.09,.585),(.094,.59),(.09,.595),(.08,.595)],0,0,0,b,n=64);tore(0,0,.235,.1505,.003,b,n=64);cyl(0,0,.5,.018,.045,LAITON(),n=20,bev=.003);cyl(0,0,.545,.024,.02,PLAST('#c8281e'),n=24,bev=.004)
    texte('13 KG',0,-.1512,.3,.05,MAT('#eef0f2',.6),ext=.001)
@objet('eau',k=.86,rz=-16)
def _():
    c=CHROME();cyl(-.05,0,0,.03,.012,c,n=40,bev=.004);cyl(-.05,0,.012,.02,.07,c,n=40,bev=.004);tube([(-.05,0,.08),(-.05,0,.21),(-.03,0,.275),(.03,0,.285),(.062,0,.24),(.062,0,.2)],.011,c);cyl(.062,0,.19,.013,.012,c,n=24,bev=.002)
    cyl(-.05,-.02,.05,.008,.02,c,rot=(90,0,0),n=16,bev=.002);box(-.05,-.062,.05,.014,.05,.008,c,.003,rot=(-20,0,0));cyl(.062,0,.03,.0035,.16,EAU(),n=12,bev=0)
    with at(.062,0):verre(.03,.037,.1);liquide(.03,.037,.1,.012,.072,EAU())
# ---------- artisans ----------
@objet('plombier',k=.9,rz=-14)
def _():
    cu=mat('p_cuivre','#c8703a',.25,me=1,var=.1,bs=30);la=LAITON();cyl(-.17,0,.05,.011,.27,cu,rot=(0,90,0),bev=0,n=24);cyl(.1,0,.05,.011,.2,cu,bev=0,n=24);boule(.1,0,.05,.015,la);cyl(.1,0,.25,.011,.1,cu,rot=(0,-90,0),bev=0,n=24);boule(.1,0,.25,.015,la)
    for x,y,z,r_ in((.07,0,.05,(0,90,0)),(.1,0,.065,(0,0,0)),(.1,0,.225,(0,0,0)),(.085,0,.25,(0,-90,0))):cyl(x,y,z,.014,.012,la,rot=r_,n=6,bev=.002)
    cyl(0,0,.25,.016,.014,la,rot=(0,-90,0),n=6,bev=.002);cyl(-.012,0,.25,.013,.03,c_:=CHROME(),rot=(0,-90,0),n=20,bev=.004)
    boule(-.04,0,.05,.021,la);cyl(-.075,0,.05,.017,.016,la,rot=(0,90,0),n=6,bev=.002);cyl(-.021,0,.05,.017,.016,la,rot=(0,90,0),n=6,bev=.002);cyl(-.04,0,.066,.006,.022,la,n=12,bev=.001);box(-.04,0,.086,.062,.014,.012,PLAST('#c8281e'),.005,rot=(0,0,35))
    P=[(-.13,-.011),(.04,-.013),(.065,-.03),(.1,-.03),(.1,-.012),(.075,-.012),(.075,.012),(.1,.012),(.1,.03),(.065,.03),(.04,.013),(-.13,.011)];forme(P,.008,c_,x=-.03,y=-.055,z=.034,bev=.002,rot=(72,-12,0))
    tore(.12,-.07,.009,.021,.009,MAT('#f4f4f2',.5))
@objet('electricien',k=.9,rz=-16)
def _():
    box(0,.035,0,.24,.03,.21,MAT('#e6e2d8',.9,bump=.05,bs=300),.002);pl=PLAST('#f4f2ec',.35);creuse(box(0,.005,.065,.085,.03,.085,pl,.007),cyl(0,.012,.1075,.0195,.03,pl,rot=(90,0,0),n=40,bev=0))
    for s in(-1,1):cyl(s*.0095,.0115,.1075,.0026,.002,NOIR(),rot=(90,0,0),n=12,bev=0)
    cyl(0,.012,.1185,.0024,.013,CHROME(),rot=(90,0,0),n=12,bev=.0008)
    for i,c in enumerate(('#2a5fc8','#b8281e','#8ac83a')):
        x=.07+i*.012;P=[(x,.03,.19),(x,.03,.235),(x+.02,-.02,.25),(x+.06,-.06,.2+i*.012),(x+.07,-.09,.12+i*.02)];tube(P,.0032,PLAST(c));cyl(P[-1][0]+.001,P[-1][1]-.004,P[-1][2]-.016,.0015,.016,mat('p_cuivre','#c8703a',.25,me=1),rot=(-14,-4,0),n=8,bev=0)
    with at(-.03,-.085,rot=14):cyl(-.13,0,.014,.013,.085,PLAST('#e2641a'),rot=(0,90,0),n=24,bev=.006);cyl(-.05,0,.014,.0085,.02,NOIR(),rot=(0,90,0),n=20,bev=.003);cyl(-.03,0,.014,.003,.1,ACIER(),rot=(0,90,0),n=12,bev=.001)
    with at(-.085,-.01):cyl(0,0,0,.0135,.03,mat('p_culot','#b9b3a4',.3,me=1,bump=.5,bs=300),n=24,bev=.003);tour([(0,.028),(.013,.028),(.016,.045),(.03,.072),(.032,.09),(.026,.11),(.012,.121),(0,.123)],0,0,0,mat('p_ampoule','#fff6da',.15,trans=.5,em=.6),n=40)
@objet('garagiste',k=.92,rz=-24)
def _():
    pn=MAT('#141416',.85,bump=.4,bs=220);tour([(.07,-.036),(.1,-.043),(.132,-.04),(.141,-.03),(.142,0),(.141,.03),(.132,.04),(.1,.043),(.07,.036)],0,0,.142,pn,n=72,rot=(90,0,0))
    for y in(-.016,0,.016):tore(0,y,.142,.1415,.0022,MAT('#08080a',.9),rot=(90,0,0),n=72,k=8);cyl(0,.05,.142,.07,.1,MAT('#1c1c20',.5),rot=(90,0,0),n=48,bev=.004);a=mat('p_jante','#c4c7cc',.2,me=1)
    tore(0,-.048,.142,.066,.007,a,rot=(90,0,0),n=64);cyl(0,-.04,.142,.024,.014,a,rot=(90,0,0),n=32,bev=.003)
    for i in range(5):
        t=i/5*2*PI;box(.04*math.sin(t),-.046,.142+.04*math.cos(t)-.026,.02,.008,.052,a,.003,rot=(0,math.degrees(t),0));cyl(.014*math.sin(t+.6),-.054,.142+.014*math.cos(t+.6),.0035,.004,CHROME(),rot=(90,0,0),n=6,bev=.0008)
    c=CHROME()
    with at(.16,-.1,rot=-28):
        with penche(rx=-24):
            tube([(-.085,0,.1),(.085,0,.1)],.0062,c);tube([(0,0,.015),(0,0,.185)],.0062,c)
            for x,z,r_ in((-.097,.1,(0,90,0)),(.075,.1,(0,90,0)),(0,.003,(0,0,0)),(0,.175,(0,0,0))):cyl(x,0,z,.0105,.022,c,rot=r_,n=6,bev=.002)
@objet('carrossier',k=.9,rz=-18)
def _():
    a=ACIER();ro=PLAST('#c41a1a',.12)
    with at(-.09,.02):cyl(0,0,0,.056,.115,a,n=48,bev=.004);tore(0,0,.115,.055,.004,a,n=48);cyl(0,0,.108,.05,.004,ro,n=40,bev=0);ell(.0,-.056,.075,.014,.005,.04,ro);ell(.02,-.053,.09,.009,.004,.022,ro);tube([(-.056,0,.09),(-.075,0,.14),(0,0,.19),(.075,0,.14),(.056,0,.09)],.0022,a)
    c=CHROME();la=LAITON()
    with at(.085,-.03):
        cyl(-.045,0,.175,.019,.11,c,rot=(0,90,0),n=32,bev=.005);cyl(.065,0,.175,.026,.016,la,rot=(0,90,0),n=32,bev=.003);cyl(.08,0,.175,.008,.01,c,rot=(0,90,0),n=16,bev=.002);cyl(-.06,0,.175,.012,.016,la,rot=(0,90,0),n=20,bev=.003)
        box(-.028,0,.03,.032,.03,.14,c,.01,rot=(0,-10,0));box(.012,0,.085,.008,.014,.075,a,.003,rot=(0,-10,0));cyl(-.04,0,.0,.009,.03,la,n=16,bev=.002)
        tour([(0,0),(.012,0),(.013,.02),(.04,.045),(.044,.11),(.04,.116),(0,.116)],.012,0,.192,MAT('#d9dadc',.35,me=1),n=40,rot=(0,-14,0))
        tube([(-.04,0,.004),(-.05,-.02,.006),(-.1,-.07,.008),(-.2,-.08,.008),(-.26,-.03,.008)],.007,MAT('#b8231c',.5))
    tore(.01,-.13,.011,.03,.011,MAT('#e8d9a0',.7))
@objet('coiffure',k=.9,rz=-20)
def _():
    n=PLAST('#17171a',.2);cu=mat('p_rosegold','#d59a80',.22,me=1)
    tour([(0,0),(.024,0),(.033,.012),(.036,.04),(.036,.1),(.03,.125),(.024,.16),(.0225,.16),(.0225,.155),(0,.155)],-.02,.03,.2,n,n=48,rot=(0,90,0));tore(.085,.03,.2,.0345,.0035,cu,rot=(0,90,0));tore(-.012,.03,.2,.034,.0035,cu,rot=(0,90,0));cyl(-.021,.03,.2,.028,.002,MAT('#3a3a40',.5,me=1,bump=.9,bs=500),rot=(0,90,0),n=32,bev=0)
    box(.02,.03,.02,.036,.032,.16,n,.013,rot=(0,8,0));box(.036,.03,.1,.008,.012,.03,cu,.003,rot=(0,8,0));tube([(.008,.03,.025),(-.01,.03,.006),(-.08,.06,.006),(-.16,.03,.006)],.004,MAT('#141416',.6))
    with at(.02,-.09,rot=8):
        cyl(-.17,0,.022,.009,.12,n,rot=(0,90,0),n=20,bev=.004);cyl(-.05,0,.022,.013,.12,cu,rot=(0,90,0),n=24,bev=.003)
        for i in range(12):
            for j in range(10):
                t=j/10*2*PI+i*.3;x=-.04+i*.009;cyl(x,.013*math.cos(t),.022+.013*math.sin(t),.0009,.012,MAT('#2a2a2e',.6),rot=(math.degrees(t)-90,0,0),n=5,bev=0)
    with at(-.13,-.04):
        tour([(0,0),(.035,0),(.055,.04),(.057,.04),(.057,.044),(.05,.044),(.033,.006),(0,.006)],0,0,0,n,n=48);cyl(0,0,.03,.046,.004,MAT('#5a2a5e',.3,coat=.5),n=32,bev=0)
        with penche(rx=-58,ry=20,z=.03):box(0,0,.03,.012,.004,.12,n,.002);box(0,0,.012,.03,.005,.024,MAT('#e8e2d6',.6),.002)
# ---------- au café ----------
@objet('demi',k=.72,rz=-10)
def _():
    box(0,0,0,.1,.1,.003,PAPIER('#e8dcc0'),.0012);tore(0,0,.003,.038,.0012,MAT('#b8423a',.7))
    with at(0,0,z=.003):
        verre(.029,.039,.145,ep=.003,fond=.016);liquide(.029,.039,.145,.016,.118,mat('p_biere','#f0a416',.04,trans=.65,ior=1.34,em=.55),ep=.003);f=lambda z:.029+.01*z/.145-.0036
        tour([(0,.118),(f(.118),.118),(f(.143),.143),(.0385,.147),(.036,.156),(.022,.162),(0,.163)],0,0,0,mat('p_mousse','#fbf6e8',.75,bump=.5,bs=260,sss=.3),n=48);ell(.036,-.012,.125,.006,.004,.022,MAT('#fbf6e8',.75))
@objet('cola',k=.78,rz=-10)
def _():
    verre(.031,.037,.165,fond=.014);liquide(.031,.037,.165,.014,.14,mat('p_cola','#3a1608',0,trans=1,ior=1.34));g=mat('p_glacon','#eaf4f8',.05,trans=1,ior=1.31);R=H(3)
    for x,y,z in((-.01,.006,.128),(.012,-.008,.136),(.002,.012,.146)):box(x,y,z,.024,.024,.024,g,.004,rot=(R.uniform(0,40),R.uniform(0,40),R.uniform(0,90)))
    tube([(-.014,.004,.02),(.03,-.01,.2),(.04,-.014,.235)],.0035,PLAST('#d8281e'))
    with at(-.034,-.012,rot=20,z=.165):
        with penche(rx=0,ry=0):creuse(cyl(0,.002,0,.027,.005,mat('p_citron','#e8c61c',.4,coat=.25,bump=.22,bs=45),rot=(90,0,0),n=40,bev=.001),box(0,0,-.03,.004,.02,.03,NOIR(),0));cyl(0,-.0032,0,.023,.0006,MAT('#f3e58a',.3,coat=.5),rot=(90,0,0),n=32,bev=0)
LARG,PROF,HAUT_=.50,.46,.46
def pose_objet(nom):
    f,k,rz,incl=OBJ[nom];avant=set(bpy.data.objects);PILE[:]=[Matrix()];f();neufs=[o for o in bpy.data.objects if o not in avant]
    Rm=Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(incl),4,'X')
    for o in neufs:o.matrix_world=Rm@o.matrix_world
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();lo=Vector((1e9,)*3);hi=Vector((-1e9,)*3)
    for o in neufs:
        if o.hide_render:continue                                  # un couteau de découpe ne compte pas dans la taille
        e=o.evaluated_get(dg)
        if e.type in('CURVE','FONT'):m=e.to_mesh();P=[e.matrix_world@v.co for v in m.vertices];e.to_mesh_clear()   # la boîte d'une courbe n'est pas fiable
        else:P=[e.matrix_world@Vector(c) for c in e.bound_box]
        for p in P:
            for i in range(3):lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i])
    d=hi-lo;s=k/max(d.x/LARG,d.y/PROF,d.z/HAUT_);T=Matrix.Translation((0,B.YP,B.ZP+.001))@Matrix.Scale(s,4)@Matrix.Translation((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z))
    for o in neufs:o.matrix_world=T@o.matrix_world
    return neufs
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if not x.endswith('.py')];SORTIE=os.path.abspath(a[0]);noms=a[1:] or list(OBJ);SPP=int(os.environ.get('SPP',128));ECH=float(os.environ.get('ECH',1.5));os.makedirs(SORTIE,exist_ok=True)
    NOMINAL={'amb':.6,'spot':1,'lune':.6,'ens':0}
    S,VL,PRES=B.construit();B.reglages_rendu(S,SPP);S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.render.use_persistent_data=True
    for o in list(bpy.data.objects):
        if o.type=='LIGHT':o.data.energy*=NOMINAL.get(o.lightgroup,1)
        elif o.type in('MESH','CURVE','FONT'):o.visible_camera=False
    for o in PRES:o.visible_camera=True;o.is_shadow_catcher=True
    S.render.film_transparent=True;S.cycles.film_transparent_glass=True;S.render.resolution_percentage=int(100*ECH)
    C=[B.projette(S,(x,y,z)) for x in(-.37,.37) for y in(B.YP-.3,B.YP+.3) for z in(B.ZP-.09,B.ZP+.52)];x0=min(c[0] for c in C);x1=max(c[0] for c in C);y0=min(c[1] for c in C);y1=max(c[1] for c in C)
    S.render.use_border=True;S.render.use_crop_to_border=True;S.render.border_min_x=x0;S.render.border_max_x=x1;S.render.border_min_y=1-y1;S.render.border_max_y=1-y0
    S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.image_settings.color_depth='16'
    json.dump({'rect':[round(v,5) for v in(x0,y0,x1,y1)]},open(SORTIE+'/objets.json','w'))
    for nom in noms:
        neufs=pose_objet(nom);S.render.filepath=f'{SORTIE}/{nom}.exr';bpy.ops.render.render(write_still=True)
        for o in neufs:bpy.data.objects.remove(o,do_unlink=True)
        print('OBJET',nom,flush=True)
