import sys,os;ICI_BASE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ICI_BASE);sys.path.insert(1,os.path.join(ICI_BASE,'..','..','manoir','outils'))
from kit import *
import bmesh
from mathutils import Matrix
vide();R.seed(12)
def essence(nom,c1,c2,c3,ru=.32,coat=.5,s=(1.2,16)):
    def f(N,L,b,co):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(s[0],s[1],1);L.new(co.outputs['UV'],mp.inputs['Vector'])
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.5;n.inputs['Detail'].default_value=8;n.inputs['Distortion'].default_value=.8;L.new(mp.outputs[0],n.inputs['Vector'])
        g=N.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=.12;L.new(co.outputs['UV'],g.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].color=lin(c1);e[1].color=lin(c3);e[0].position=.3;e[1].position=.72;m=e.new(.5);m.color=lin(c2)
        a=N.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=.5;L.new(n.outputs[0],a.inputs[0]);k=N.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=.5;L.new(g.outputs[0],k.inputs[0]);L.new(k.outputs[0],a.inputs[2])
        L.new(a.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.1;u.inputs['Distance'].default_value=.01;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    return mat(nom,c1,ru,coat=coat,tex=f)
def marbre(nom,c1,c2,ru=.12,s=1.6):
    def f(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=s;n.inputs['Detail'].default_value=10;n.inputs['Distortion'].default_value=2.2;L.new(co.outputs['UV'],n.inputs['Vector'])
        r=N.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].color=lin(c1);e[1].color=lin(c1);e[0].position=.44;e[1].position=.56;m=e.new(.5);m.color=lin(c2);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
    return mat(nom,c1,ru,coat=.3,tex=f)
def pavage(cx,cy,w,d,mats,genre='droit',l=1.1,e=.13,z=0,j=.006):
    """un seul maillage : lames ou dalles découpées au bord de la pièce, chacune avec son bout de matière"""
    bm=bmesh.new();uv=bm.loops.layers.uv.new();Q=[]
    if genre=='chevron':
        n=int(max(w,d)/e)+30;k=int(l/e+.5);l=k*e;c=math.cos(PI/4)
        for i in range(-n,n):
            for q in range(-n//k-2,n//k+2):
                for o in(0,1):
                    x0=i*e+(q*2*l if 0 else 0);
                    a,b=(i*e+q*2*l,i*e) if o==0 else(i*e+q*2*l+l,i*e+e-l+0) # motif bâton rompu
                    r=(a,b,a+l,b+e) if o==0 else(a,b,a+e,b+l)
                    p=[(r[0]+j,r[1]+j),(r[2]-j,r[1]+j),(r[2]-j,r[3]-j),(r[0]+j,r[3]-j)];Q.append(([(c*(x-y),c*(x+y)) for x,y in p],o,0))
    elif genre=='droit':
        y=-d/2
        while y<d/2:
            x=-w/2-R.random()*l
            while x<w/2:q=l*R.uniform(.7,1.3);Q.append(([(x+j,y+j),(x+q-j,y+j),(x+q-j,y+e-j),(x+j,y+e-j)],0,0));x+=q
            y+=e
    else:
        nx=math.ceil(w/l/2)+1;ny=math.ceil(d/l/2)+1
        for a in range(-nx,nx):
            for b_ in range(-ny,ny):
                p=[(a*l+j,b_*l+j),(a*l+l-j,b_*l+j),(a*l+l-j,b_*l+l-j),(a*l+j,b_*l+l-j)]
                if genre=='losange':c=math.cos(PI/4);p=[(c*(x-y),c*(x+y)) for x,y in p]
                Q.append((p,0,(a+b_)%2 if len(mats)>1 else 0))
    if genre=='losange':
        for a in range(-nx*2,nx*2):
            for b_ in range(-ny*2,ny*2):
                if -nx<=a<nx and -ny<=b_<ny:continue
                c=math.cos(PI/4);p=[(a*l+j,b_*l+j),(a*l+l-j,b_*l+j),(a*l+l-j,b_*l+l-j),(a*l+j,b_*l+l-j)];Q.append(([(c*(x-y),c*(x+y)) for x,y in p],0,(a+b_)%2 if len(mats)>1 else 0))
    def coupe(p):
        for ax,s,L_ in((0,1,w/2),(0,-1,w/2),(1,1,d/2),(1,-1,d/2)):
            o=[]
            for i in range(len(p)):
                a,b=p[i-1],p[i];A,B=s*a[ax]<=L_,s*b[ax]<=L_
                if A!=B:t=(s*L_-a[ax])/(b[ax]-a[ax]);o.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
                if B:o.append(b)
            p=o
            if len(p)<3:return None
        return p
    for p0,o,mi in Q:
        p=coupe(p0)
        if not p:continue
        ox,oy=R.uniform(0,90),R.uniform(0,90);x0,y0=p0[0];ux,uy=p0[1][0]-x0,p0[1][1]-y0;n=math.hypot(ux,uy);ux/=n;uy/=n
        if o:ux,uy=-uy,ux
        h=R.uniform(0,.0015)
        f=bm.faces.new([bm.verts.new((x,y,h)) for x,y in p]);f.material_index=mi
        for lo,(x,y) in zip(f.loops,p):a,b=x-x0,y-y0;lo[uv].uv=(a*ux+b*uy+ox,-a*uy+b*ux+oy)
    me=bpy.data.meshes.new('sol');bm.normal_update();bm.to_mesh(me);bm.free();ob=bpy.data.objects.new('sol',me);bpy.context.scene.collection.objects.link(ob);ob.matrix_world=PILE[-1]@Matrix.Translation((cx,cy,z))
    for m in mats:me.materials.append(m)
    plan(cx,cy,z-.004,w,d,JOINT)
# ---------- matières ----------
JOINT=mat('joint','#120b07',.9)
NOYER=bois('noyer','#2a150b','#5a3018');NOYERy=bois('noyery','#2a150b','#5a3018',axe=1);ACAJ=bois('acajou','#3a100a','#7a2a16',.22,.8);CHENE=bois('chene','#6a4424','#a87440',.45,.2)
LAITON=mat('laiton','#d9a441',.22,1);FONTE=mat('fonte','#1a1a1d',.45,.8);ACIER=mat('acier','#b8bec6',.22,1);CUIVRE=mat('cuivre','#c4683a',.25,1)
CUIR=mat('cuir','#5a1a14',.35,coat=.25,bump=.25,bs=60);CUIRV=mat('cuirv','#1f3a2a',.35,coat=.25,bump=.25,bs=60);VELR=mat('velr','#8a1626',.85,sheen=.8,bump=.1,bs=90);VELB=mat('velb','#1f3f6a',.85,sheen=.8,bump=.1,bs=90);VELV=mat('velv','#2d5a48',.85,sheen=.8);VELP=mat('velp','#8a5068',.85,sheen=.8)
DRAP=mat('drap','#efe6d6',.9,bump=.35,bs=9);NAPPE=mat('nappe','#f4efe4',.85,bump=.1,bs=20);PORC=mat('porc','#f6f2ea',.15,coat=.6);NOIRL=mat('noirl','#08080a',.08,coat=1);IVOIRE=mat('ivoire','#f2e8d0',.3)
FEUTRE=mat('feutre','#1c7a4a',.95,sheen=.5);VERRE=mat('verre','#eaf6f4',.03,trans=1);EAU=mat('eau','#6fb0a8',.04,trans=.6,coat=1);VIN=mat('vin','#5a0a18',.05,coat=1)
VERT=[mat('v%d'%i,c,.5,coat=.15,bump=.2,bs=14,var=.35) for i,c in enumerate(['#2f6a2c','#3f7f34','#23542e','#5a8a3a'])];TERRE=mat('terre','#3a2616',.95,bump=.8,bs=20);TERC=mat('terc','#b05a34',.75,bump=.15,bs=30,var=.2)
MUR=mat('mur','#d8c7a4',.8,bump=.08,bs=30);CHAPE=bois('chape','#2c1a10','#4a2d1a',.35,.5,.5);LAMB=bois('lambris','#3a2012','#6a3d20',.4,.3);PIERRE=mat('pierre','#a59b8a',.85,bump=.6,bs=6,var=.18)
ABAT=mat('abat','#ffd49a',.7,em=2.6);FEU=mat('feu','#ff8a2a',.5,em=14);FLAMME=mat('flamme','#ffc060',.5,em=30);BRAISE=mat('braise','#ff4a10',.8,em=5,var=.6,bs=9)
MARB=marbre('marbre','#ece6da','#a89e90');MARN=marbre('marbren','#141416','#5a5650');DALL=mat('dalle','#c9bda4',.45,bump=.1,bs=12,var=.12);CARB=mat('carb','#e8e2d2',.25,coat=.3,var=.05);CARN=mat('carn','#31506a',.25,coat=.3,var=.15)
P1=essence('p1','#5a3218','#7c4a24','#9a6232');P2=essence('p2','#3a1e10','#54301a','#6e4426');P3=essence('p3','#7a4e28','#9a6838','#b8854c')
TON=[mat('l%d'%i,c,.55,bump=.1) for i,c in enumerate(['#7a1f1c','#1f3a5a','#2f5a3a','#8a6a2a','#4a2a4a','#c8b48a','#2a2220','#8a4a22','#5a6a70'])]
# ---------- plan ----------
def livres(x,y,z,l,h=.24,p=.16):
    s=-l/2
    while s<l/2-.03:
        e=R.uniform(.022,.055)
        if R.random()<.06:s+=.06;continue
        q=h*R.uniform(.72,1);box(x+s+e/2,y,z,e*.94,p*R.uniform(.8,1),q,R.choice(TON),.004);s+=e
def biblio(x,y,rot,l,h=1.42,p=.34):
    with at(x,y,rot):
        box(0,p/2-.02,0,l,.03,h,NOYER)
        for k in(-1,1):box(k*l/2,0,0,.05,p,h,NOYER)
        for i in range(5):box(0,0,i*(h-.04)/4,l,p,.035,NOYER)
        for i in range(4):livres(0,-.03,i*(h-.04)/4+.035,l-.08,.29,.24)
        livres(-l*.2,0,h,l*.35,.2);box(l*.3,0,h,.3,.22,.05,TON[0],.01);box(l*.3,0,h+.05,.26,.2,.045,TON[1],.01,(0,0,14));
def fauteuil(x,y,rot,m,larg=.86):
    with at(x,y,rot):
        coussin(0,0,.1,larg,.8,.26,m);coussin(0,-.04,.32,larg-.3,.62,.16,m);coussin(0,.34,.2,larg,.2,.78,m)
        for k in(-1,1):coussin(k*(larg/2-.08),-.02,.2,.19,.76,.42,m);cyl(k*(larg/2-.1),-.32,0,.03,.12,NOYER);cyl(k*(larg/2-.1),.32,0,.03,.12,NOYER)
def canape(x,y,rot,m,l=2):
    with at(x,y,rot):
        coussin(0,0,.1,l,.86,.26,m,e=.2);coussin(0,.36,.2,l,.22,.72,m,e=.25);n=3 if l>1.7 else 2
        for i in range(n):coussin((i-(n-1)/2)*(l-.4)/n,-.05,.32,(l-.4)/n-.02,.64,.17,m)
        for k in(-1,1):coussin(k*(l/2-.09),-.02,.2,.2,.84,.42,m)
def chaise(x,y,rot,m,b=None):
    b=b or NOYER
    with at(x,y,rot):
        box(0,0,.4,.46,.44,.05,b,.02);coussin(0,-.01,.44,.4,.38,.07,m)
        for a in(-1,1):
            for c in(-1,1):cyl(a*.19,c*.18,0,.022,.42,b,n=12)
            box(a*.19,.2,.42,.04,.04,.55,b)
        coussin(0,.2,.6,.36,.05,.32,m,e=.3);box(0,.2,.95,.46,.05,.07,b,.02)
def table(x,y,w,d,h,m,rot=0,pied=.07):
    with at(x,y,rot):
        box(0,0,h-.06,w,d,.06,m,.02);box(0,0,h-.15,w-.14,d-.14,.1,m)
        for a in(-1,1):
            for c in(-1,1):tour([(pied*.7,0),(pied*.5,.1),(pied,.25),(pied*.6,.4),(pied,h-.08)],a*(w/2-.12),c*(d/2-.12),0,m,16)
def lampadaire(x,y,h=1.35,r=.24):
    cyl(x,y,0,.17,.04,LAITON);cyl(x,y,.03,.018,h,LAITON,n=12);tour([(r,0),(r*.62,.3)],x,y,h-.12,ABAT);LUM.append((PILE[-1],x,y,h+.05))
def lampetable(x,y,z,s=1):
    tour([(0,0),(.09,0),(.09,.02),(.03,.05),(.07,.14),(.03,.26),(0,.26)],x,y,z,LAITON,24,ech=(s,)*3);tour([(.17,0),(.1,.2)],x,y,z+.24*s,ABAT,ech=(s,)*3)
def bougeoir(x,y,z):
    cyl(x,y,z,.08,.02,LAITON);cyl(x,y,z,.03,.08,LAITON,.02);cyl(x,y,z+.07,.02,.16,IVOIRE);tour([(0,0),(.014,.02),(.01,.045),(0,.08)],x,y,z+.235,FLAMME,12)
def cheminee(x,y,rot):
    with at(x,y,rot):
        box(-.72,0,0,.32,.42,1.2,MARB);box(.72,0,0,.32,.42,1.2,MARB);box(0,0,.95,1.76,.42,.25,MARB);box(0,-.02,1.2,2,.56,.08,MARB,.03);box(0,.15,0,1.1,.1,.95,FONTE);box(0,-.32,0,1.7,.5,.05,MARN)
        for i in range(3):cyl(-.28+i*.05,-.08+i*.07,.1+i*.05,.055,.6,NOYER,rot=(0,90,0),n=14)
        box(0,-.02,.05,.8,.24,.05,BRAISE,.02)
        for i in range(9):tour([(0,0),(.06,.05),(.045,.18),(0,.42*R.uniform(.6,1.1))],-.32+i*.08,R.uniform(-.1,.08),.1,FEU,10)
        box(-.6,-.02,1.28,.12,.12,.2,LAITON);bougeoir(.6,0,1.28);tour([(0,0),(.1,0),(.13,.1),(.06,.24),(.09,.3),(.08,.3),(0,.2)],.1,.02,1.28,VELB,24)
        lampe(0,-.35,.35,26,'#ff7a2a',.18)
LUM=[]
def feuille(x,y,z,l,lg,az,inc,m):
    n=9;V=[];F=[]
    for i in range(n+1):
        t=i/n;w=lg*math.sin(PI*min(1,t*.96+.03)**.8);zz=l*(math.sin(math.radians(inc))*t-.55*t*t);xx=l*t*math.cos(math.radians(inc*.6));V+= [(xx,-w,zz+w*.35),(xx,0,zz),(xx,w,zz+w*.35)]
        if i:k=i*3;F+=[(k-3,k,k+1,k-2),(k-2,k+1,k+2,k-1)]
    o=objet('f',V,F);o.matrix_basis=Matrix.Translation((x,y,z))@Matrix.Rotation(az,4,'Z');pose(o,m)
def plante(x,y,s=1,g=0,pot=True,z=0):
    if pot:tour([(0,0),(.15,0),(.21,.3),(.24,.3),(.24,.36),(.2,.36),(.19,.31),(0,.31)],x,y,z,R.choice([TERC,PORC,LAITON]) if g!=3 else TERC,ech=(s,s,s));z+=.31*s
    n=[16,26,11,30][g]
    for i in range(n):
        a=i*2.4+R.random()*.4;inc=[R.uniform(45,85),R.uniform(20,80),R.uniform(55,85),R.uniform(10,80)][g];feuille(x+math.cos(a)*.04*s,y+math.sin(a)*.04*s,z+R.uniform(0,.12)*s,s*[.8,.5,1.0,.62][g]*R.uniform(.7,1.1),s*[.07,.1,.19,.03][g],a,inc,R.choice(VERT))
def tableau(x,y,z,w,h,rot,m):
    with at(x,y,rot):box(0,0,z,w,.05,h,LAITON,.02);box(0,-.03,z+.06,w-.12,.02,h-.12,m,0)
def tapisr(f,x,y,w,d,rot=0,rond=False):
    m=image(f,ICI_BASE+'/t_'+f+'.png',.95,.4,.35)
    if not rond:box(x,y,.004,w,d,.012,mat('chant','#2a1218',.95),.004,(0,0,rot));plan(x,y,.018,w,d,m,rot)
    else:
        n=72;V=[(w/2*math.cos(i/n*2*PI),d/2*math.sin(i/n*2*PI),0) for i in range(n)];o=objet('rond',V,[tuple(range(n))]);u=o.data.uv_layers.new()
        for i in range(n):u.data[i].uv=(.5+.46*math.cos(i/n*2*PI),.5+.46*math.sin(i/n*2*PI))
        o.matrix_basis=Matrix.Translation((x,y,.018));pose(o,m,0,False)
