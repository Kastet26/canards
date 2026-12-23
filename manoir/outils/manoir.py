import sys;sys.path.insert(0,'.')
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
CX=[-5.55,0,5.55];CY=[4.1,0,-4.1];W0,D0=5.35,3.9;HM=1.55;EP=.2
def piece(c,l):return at(CX[c],CY[l])
def mur(x1,y1,x2,y2,h=HM,ext=False,trous=()):
    """mur avec portes ; trous = [(position 0..L, largeur, genre)]"""
    L=math.hypot(x2-x1,y2-y1);a=math.degrees(math.atan2(y2-y1,x2-x1))
    with at(x1,y1,a):
        s=0;e=.3 if ext else EP
        for p,l,g in sorted(trous)+[(L+9,0,'')]:
            q=min(p-l/2,L)
            if q>s:
                box((s+q)/2,0,0,q-s,e,h,MUR,.005);box((s+q)/2,0,h,q-s+.02,e+.05,.06,CHAPE,.015)
                for c in(-1,1):
                    if not ext or c>0 or True:box((s+q)/2,c*(e/2+.02),0,q-s,.04,.62,LAMB if not(ext and c==EXT.get((x1,y1,x2,y2),0)) else PIERRE,.01);box((s+q)/2,c*(e/2+.03),.62,q-s,.06,.05,LAMB,.012);box((s+q)/2,c*(e/2+.03),0,q-s,.07,.14,LAMB,.012)
            if l and p<L+5:
                if g=='f': # fenêtre : appui, vitre, montants
                    box(p,0,0,l,e,.5,MUR,.005);box(p,0,.5,l,e+.14,.06,PIERRE);box(p,0,.56,l,.02,h-.56,VERRE,0);
                    for k in(-.5,-.17,.17,.5):box(p+k*l,0,.56,.045,.07,h-.56,NAPPE,.01)
                    box(p,0,h,l+.02,e+.05,.06,CHAPE,.015);box(p,0,1.05,l,.05,.04,NAPPE,.01)
                else:
                    box(p,0,0,l,e+.06,.03,NOYER,.01)
                    for k in(-1,1):box(p+k*(l/2+.03),0,0,.1,e+.12,h+.08,NOYER,.02)
                    b=1 if g!='g' else -1
                    with at(p-l/2+.06,b*(e/2),b*72):box((l-.12)/2,0,.03,l-.12,.055,h-.02,NOYER,.012);box((l-.12)/2,0,.25,(l-.12)*.6,.075,.45,NOYERy,.02);box((l-.12)/2,0,.85,(l-.12)*.6,.075,.45,NOYERy,.02);boule(l-.24,.07,.8,.04,LAITON);boule(l-.24,-.07,.8,.04,LAITON)
            s=p+l/2
EXT={}
X0,X1,Y0,Y1=-8.35,8.35,-6.2,6.2;xa,xb=-2.775,2.775;ya,yb=2.05,-2.05
for q in[(X0,Y1,X1,Y1),(X0,Y0,X0,Y1)]:EXT[q]=1
for q in[(X0,Y0,X1,Y0),(X1,Y0,X1,Y1)]:EXT[q]=-1
mur(X0,Y1,X1,Y1,ext=1,trous=[(1.6,1.3,'f'),(4,1.3,'f'),(7.1,1.2,'f'),(9.6,1.2,'f'),(12.4,1.7,'f'),(14.9,1.7,'f')])
mur(X0,Y0,X1,Y0,ext=1,trous=[(1.7,1.3,'f'),(3.9,1.3,'f'),(6.9,1.3,'f'),(9.8,1.3,'f'),(12.9,1.3,'f'),(15.1,1.3,'f')])
mur(X0,Y0,X0,Y1,ext=1,trous=[(2.1,1.2,'f'),(6.2,1.6,'f'),(10.3,1.2,'f')]);mur(X1,Y0,X1,Y1,ext=1,trous=[(2.1,1.2,'f'),(6.2,1.6,'f'),(9.3,1.6,'f'),(11.2,1.3,'f')])
mur(xa,Y0,xa,Y1,trous=[(2.9,1,'p'),(6.2,1.3,'p'),(9.4,1,'g')]);mur(xb,Y0,xb,Y1,trous=[(2.9,1,'g'),(6.2,1.3,'g'),(9.4,1,'p')])
mur(X0,ya,X1,ya,trous=[(4.4,1,'p'),(8.35,1.4,'g'),(12.4,1,'p')]);mur(X0,yb,X1,yb,trous=[(4.4,1,'g'),(8.35,1.4,'p'),(12.4,1,'g')])
# ---------- meubles ----------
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
    m=image(f,f'//../..{0}' if 0 else f'/home/user/manoir3d/t_{f}.png',.95,.4,.35)
    if not rond:box(x,y,.004,w,d,.012,mat('chant','#2a1218',.95),.004,(0,0,rot));plan(x,y,.018,w,d,m,rot)
    else:
        n=72;V=[(w/2*math.cos(i/n*2*PI),d/2*math.sin(i/n*2*PI),0) for i in range(n)];o=objet('rond',V,[tuple(range(n))]);u=o.data.uv_layers.new()
        for i in range(n):u.data[i].uv=(.5+.46*math.cos(i/n*2*PI),.5+.46*math.sin(i/n*2*PI))
        o.matrix_basis=Matrix.Translation((x,y,.018));pose(o,m,0,False)
# 1 bibliothèque
with piece(0,0):
    pavage(0,0,W0,D0,[P1],'chevron',.72,.12);tapisr('rouge',.1,-.15,3.3,2.2)
    biblio(-1.35,1.72,0,.85);biblio(.0,1.72,0,.95);biblio(1.95,1.72,0,1.2);biblio(-2.46,.75,90,1.3);biblio(-2.46,-1.2,90,1.25)
    fauteuil(-.75,.15,60,CUIR);fauteuil(1.15,.15,-60,CUIR);tour([(0,0),(.28,0),(.28,.03),(.05,.06),(.04,.5),(.36,.52),(.36,.56),(0,.56)],.2,.45,0,ACAJ);box(.12,.45,.56,.22,.16,.04,TON[1],.005,(0,0,20));lampetable(.33,.55,.56,.9)
    lampadaire(-1.75,1.05);table(.35,-1.2,1.3,.62,.74,NOYER);chaise(.35,-.72,180+0,CUIR);box(.1,-1.2,.74,.42,.3,.012,IVOIRE,.002,(0,0,8));box(.62,-1.15,.74,.2,.28,.06,TON[2],.005,(0,0,-15));box(.6,-1.15,.8,.2,.26,.05,TON[3],.005,(0,0,10))
    tour([(0,0),(.2,0),(.2,.03),(.03,.06),(.03,.45),(0,.45)],2.15,-1.15,0,NOYER);boule(2.15,-1.15,.7,.27,mat('globe','#5a7a80',.35,coat=.6,bump=.1,bs=3,var=.6));tube([(2.15+.31*math.cos(a/12*2*PI),-1.15,.7+.31*math.sin(a/12*2*PI)) for a in range(12)],.014,LAITON,True)
# 2 salon de musique
with piece(1,0):
    pavage(0,0,W0,D0,[P3],'chevron',.72,.12);tapisr('bleu',.35,-.35,3.2,2.1)
    with at(-1.0,.75,-90): # piano à queue
        pts=[(-.72,-.75),(.72,-.75),(.72,-.2),(.66,.25),(.3,.55),(.1,.95),(-.2,1.18),(-.55,1.15),(-.72,.9)];forme(pts,.26,NOIRL,0,0,.62,.02);q=[(a*.93,b*.95+.0) for a,b in pts];forme(q,.01,mat('table_h','#b8803a',.3,.6),0,0,.882,.002)
        for i in range(26):
            t=i/25;x=-.62+t*1.2;tube([(x,-.45,.905),(x*.7-.12,min(1.0,.95-.75*t),.905)],.0035,ACIER)
        box(0,-.86,.66,1.4,.24,.05,NOIRL);box(0,-.86,.71,1.26,.17,.02,IVOIRE,.003)
        for i in range(25):
            if i%7 not in(2,6):box(-.6+i*.05,-.83,.73,.025,.1,.018,NOIRL,.003)
        for a,b in((-.55,-.6),(.55,-.6),(-.35,.85)):tour([(.05,0),(.04,.08),(.07,.5),(.09,.62)],a,b,0,NOIRL,20)
        box(0,-.5,.9,.8,.03,.26,NOIRL,.01,(-20,0,0));box(-.12,-.53,.92,.22,.01,.24,IVOIRE,.002,(-20,0,0));box(.12,-.53,.92,.22,.01,.24,IVOIRE,.002,(-20,0,0))
        coussin(0,-1.32,.38,.75,.36,.12,VELR);box(0,-1.32,.32,.72,.34,.07,NOIRL)
        for a in(-1,1):
            for b in(-1,1):cyl(a*.3,-1.32+b*.12,0,.02,.33,NOIRL,n=12)
    canape(1.25,-.2,-90,VELB,1.9);tour([(0,0),(.25,0),(.04,.05),(.04,.42),(.42,.44),(.42,.48),(0,.48)],.25,-.55,0,ACAJ);cyl(.3,-.5,.48,.045,.16,VERRE,.05);cyl(.12,-.66,.48,.14,.012,LAITON)
    with at(2.1,1.25,-35): # harpe
        tube([(-.35,0,.1),(-.1,0,.9),(.35,0,1.5)],.05,LAITON);tube([(-.35,0,.1),(.4,0,.12)],.07,LAITON);tube([(.4,0,.12),(.38,0,1.5)],.04,LAITON);tube([(-.3,0,1.2),(-.05,0,1.42),(.38,0,1.52)],.045,LAITON)
        for i in range(12):tube([(-.25+i*.05,0,.3+i*.07),(-.25+i*.05,0,1.25+i*.02)],.003,ACIER)
    lampadaire(2.3,-1.55);fauteuil(-1.9,-1.2,140,VELB,.8);plante(-2.3,1.5,.9,1);box(1.0,1.7,0,1.0,.4,.78,ACAJ);tour([(0,0),(.09,0),(.03,.06),(.03,.12),(.28,.42),(.3,.42),(.02,.1),(0,.1)],1.15,1.68,.9,LAITON,rot=(50,0,20));box(.9,1.7,.78,.36,.34,.1,NOYER);cyl(.9,1.7,.88,.15,.01,NOIRL)
# 3 serre
with piece(2,0):
    pavage(0,0,W0,D0,[DALL],'dalles',.55,z=0)
    tour([(0,0),(.85,0),(.9,.05),(.9,.34),(.96,.36),(.96,.42),(.78,.42),(.78,.12),(0,.12)],.1,0,0,PIERRE,64);cyl(.1,0,.12,.78,.22,EAU,n=64);tour([(0,0),(.16,0),(.1,.1),(.07,.4),(.34,.52),(.36,.56),(.1,.5),(.05,.7),(.16,.78),(.04,.8),(0,.8)],.1,0,.12,PIERRE)
    for i in range(7):a=i*2.1;cyl(.1+.55*math.cos(a),.55*math.sin(a),.342,.12,.008,VERT[i%4],n=24)
    for x,y,s,g in((-2.2,1.45,1.25,2),(-1.35,1.6,1,0),(-.4,1.6,1.1,1),(.6,1.62,1,3),(1.5,1.5,1.3,2),(2.3,1.5,1.2,0),(2.3,.5,1.2,1),(2.35,-.6,1.1,2),(2.2,-1.5,1.3,0),(1.3,-1.6,1,3),(-.6,-1.62,.9,1),(-2.3,-1.5,1.15,3),(-2.35,.3,.8,0)):plante(x,y,s,g)
    with at(-1.55,-.55,0):
        tour([(0,0),(.22,0),(.04,.04),(.03,.66),(.4,.68),(.4,.71),(0,.71)],0,0,0,FONTE);
        for r in(60,240):
            with at(.62*math.cos(math.radians(r)),.62*math.sin(math.radians(r)),r-90):cyl(0,0,.42,.21,.03,FONTE);coussin(0,0,.44,.36,.36,.06,VELV);tube([(-.2,.18,.42),(-.18,.24,.95),(0,.26,1.02),(.18,.24,.95),(.2,.18,.42)],.014,FONTE);[cyl(a*.14,b*.14,0,.014,.43,FONTE,n=10) for a in(-1,1) for b in(-1,1)]
        cyl(0,.05,.71,.05,.09,PORC,.06);cyl(.14,-.1,.71,.1,.01,PORC);tour([(0,0),(.09,0),(.12,.08),(.06,.15),(0,.16)],-.13,-.08,.71,PORC)
    lampadaire(1.35,.95,1.3,.2)
# 4 bureau
with piece(0,1):
    pavage(0,0,W0,D0,[P2],'droit',1.2,.15);tapisr('vert',.2,0,3.4,2.3)
    with at(-.1,.1,90):
        box(0,0,.7,1.7,.86,.06,ACAJ,.02);box(0,0,.762,1.35,.55,.006,CUIRV,.002)
        for k in(-1,1):
            box(k*.58,0,0,.46,.78,.7,ACAJ)
            for i in range(3):box(k*.58,-.4,.06+i*.21,.4,.02,.18,ACAJ,.01);boule(k*.58,-.42,.15+i*.21,.018,LAITON)
        box(-.05,-.05,.77,.34,.25,.01,IVOIRE,.002,(0,0,8));box(.0,.0,.778,.3,.22,.006,IVOIRE,.002,(0,0,-12));cyl(.45,.2,.77,.05,.05,VERRE);tube([(.45,.2,.8),(.5,.24,.95),(.56,.28,1.08)],.006,IVOIRE);box(-.55,.2,.77,.22,.3,.07,TON[1],.005,(0,0,12));box(-.55,.2,.84,.2,.27,.05,TON[0],.005,(0,0,-5))
        cyl(.55,-.22,.77,.09,.02,LAITON);cyl(.55,-.22,.78,.015,.3,LAITON,n=12);coussin(.55,-.22,1.05,.34,.15,.09,mat('banq','#1f8a5a',.2,coat=1,em=.9));boule(-.3,.28,.86,.05,LAITON)
    fauteuil(-1.25,.1,90,CUIRV,.8);chaise(1.05,.55,-70,CUIR);chaise(1.05,-.45,-110,CUIR);cheminee(-.4,1.68,0);biblio(1.55,1.72,0,1.0);biblio(-1.6,-1.72,180,1.3);box(-2.4,1.45,0,.55,.6,.95,FONTE,.03);cyl(-2.1,1.45,.55,.1,.05,LAITON,rot=(0,90,0));lampadaire(2.3,-1.6)
    box(1.2,-1.72,0,1.1,.36,.8,NOYER);tour([(0,0),(.12,0),(.14,.14),(.05,.26),(.06,.32),(0,.32)],1.0,-1.7,.8,VERRE);cyl(1.3,-1.7,.8,.04,.1,VERRE);cyl(1.42,-1.72,.8,.04,.1,VERRE);plante(-2.3,-.9,.75,1)
# 5 grand hall
with piece(1,1):
    pavage(0,0,W0,D0,[MARB,MARN],'losange',.62);tapisr('rond',0,0,2.7,2.7,0,True)
    tour([(0,0),(.36,0),(.36,.04),(.1,.08),(.07,.6),(.62,.68),(.62,.74),(0,.74)],0,0,0,ACAJ,64);tour([(0,0),(.1,0),(.15,.14),(.07,.3),(.1,.34),(.08,.34),(0,.25)],0,0,.74,PORC)
    for i in range(34):a=i*2.4;r=.02+.17*math.sqrt(i/34);boule(r*1.5*math.cos(a),r*1.5*math.sin(a),1.2+.16*(1-i/34)+R.uniform(-.02,.02),R.uniform(.05,.075),R.choice([VELR,DRAP,VELP,VELR]),n=12)
    for i in range(12):feuille(0,0,1.08,.42,.06,i*.52,40,VERT[i%4])
    for x,y in((-2.3,1.55),(2.3,1.55),(-2.3,-1.55),(2.3,-1.55)):plante(x,y,.95,0)
    with at(1.55,1.72):box(0,0,0,.5,.36,1.5,NOYER,.03);box(0,-.02,1.5,.6,.44,.1,NOYER,.03)
    with at(-1.55,1.72):table(0,0,.95,.36,.78,ACAJ);cyl(-.1,0,.78,.13,.05,FONTE);tube([(-.24,0,.92),(-.1,0,.98),(.04,0,.92)],.03,FONTE);bougeoir(.32,0,.78)
    for x in(-1.55,1.55): # armures et bancs
        coussin(x,-1.62,.36,1.0,.42,.12,VELR);box(x,-1.62,.28,1.02,.44,.09,NOYER);[cyl(x+a*.44,-1.62+b*.14,0,.03,.3,NOYER,n=12) for a in(-1,1) for b in(-1,1)]
    for x in(-2.35,2.35):
        for y in(-.95,.95):cyl(x,y,0,.12,.9,MARB,.1);cyl(x,y,.9,.15,.05,LAITON);tour([(0,0),(.07,0),(.16,.12),(.0,.12)],x,y,.95,LAITON);boule(x,y,1.12,.1,ABAT)
# 6 billard
with piece(2,1):
    pavage(0,0,W0,D0,[P2],'chevron',.72,.12);tapisr('rouge',-.1,.05,3.7,2.5)
    box(-.1,.05,.62,2.5,1.36,.16,ACAJ,.03);box(-.1,.05,.775,2.24,1.1,.02,FEUTRE,.003)
    for a in(-1,1):
        box(-.1+a*1.185,.05,.77,.13,1.36,.06,ACAJ,.02);box(-.1,.05+a*.615,.77,2.5,.13,.06,ACAJ,.02);box(-.1+a*1.1,.05,.785,.05,1.0,.035,FEUTRE,.012);box(-.1,.05+a*.53,.785,2.1,.05,.035,FEUTRE,.012)
        for b in(-1,0,1):cyl(-.1+b*1.12,.05+a*.55,.775,.07 if b else .06,.06,NOIRL)
        for b in(-1,1):tour([(.1,0),(.07,.1),(.12,.3),(.08,.5),(.13,.64)],-.1+a*1.05,.05+b*.5,0,ACAJ)
    COL=['#e8b41a','#1f4fb0','#c8202a','#5a2a80','#e0661a','#1a7a3a','#7a1a1a','#121214','#f4f0e4'];k=0
    for r in range(4):
        for i in range(r+1):boule(.35+r*.095,.05+(i-r/2)*.11,.845,.053,mat('b%d'%(k%8),COL[k%8],.08,coat=1),n=20);k+=1
    boule(-.75,.12,.845,.053,mat('bb',COL[8],.08,coat=1),n=20);tube([(-1.7,.42,.93),(-.82,.14,.86)],.014,CHENE,rs=[1.3,.7]);tube([(.2,-.2,.86),(1.3,.35,.9)],.014,CHENE)
    with at(2.38,-1.1,-90):box(0,0,.4,.9,.08,.9,NOYER);[tube([(-.35+i*.14,-.07,.1),(-.35+i*.14,-.05,1.45)],.014,CHENE) for i in range(6)]
    box(1.6,1.7,0,1.5,.42,.95,ACAJ,.03);
    for i in range(7):tour([(0,0),(.045,0),(.045,.18),(.016,.24),(.016,.3),(0,.3)],1.0+i*.17,1.72,.95,R.choice([VERT[2],VERRE,VIN,CUIVRE]),20)
    fauteuil(-1.9,1.35,30,CUIRV,.8);fauteuil(-1.95,-1.3,140,CUIRV,.8);tour([(0,0),(.2,0),(.03,.04),(.03,.48),(.25,.5),(.25,.53),(0,.53)],-1.25,-1.5,0,NOYER);cyl(-1.25,-1.5,.53,.09,.02,VERRE);lampadaire(2.3,.6);canape(.75,-1.5,180,CUIR,1.7)
# 7 cuisine
with piece(0,2):
    pavage(0,0,W0,D0,[CARB,CARN],'dalles',.4)
    box(-.6,-1.62,0,3.6,.62,.84,mat('bleuc','#2f5560',.5),.01);box(-.6,-1.6,.84,3.66,.68,.05,MARB);
    for i in range(6):box(-2.1+i*.6,-1.3,.1,.54,.02,.68,mat('bleuc2','#3a6672',.5),.01);boule(-1.9+i*.6,-1.27,.6,.02,LAITON)
    box(-.9,-1.6,.8,.8,.44,.1,PORC,.03);box(-.9,-1.6,.86,.68,.34,.05,mat('evier','#8a8f94',.3),.03);tube([(-.9,-1.86,.88),(-.9,-1.86,1.15),(-.9,-1.75,1.2),(-.9,-1.62,1.1)],.018,LAITON)
    with at(-2.32,.3,90): # piano de cuisson
        box(0,0,0,1.5,.66,.86,FONTE,.03);box(0,0,.86,1.54,.7,.04,FONTE,.01);[cyl(-.5+i*.34,j*.17,.9,.12,.012,ACIER) for i in range(4) for j in(-1,1)];[box(k*.38,-.34,.2,.6,.03,.5,mat('email','#7a1a20',.2,coat=.8),.02) for k in(-1,1)];tube([(-.7,-.4,.8),(.7,-.4,.8)],.015,LAITON)
        tour([(0,0),(.17,0),(.17,.2),(.18,.2),(.16,.21),(.155,.03),(0,.03)],-.5,.17,.91,CUIVRE);cyl(-.5,.17,.94,.153,.12,mat('soupe','#c86a1a',.3,coat=.5));tube([(-.33,.17,1.06),(0,.1,1.12)],.014,FONTE);tour([(0,0),(.13,0),(.13,.12),(.14,.12),(.12,.02),(0,.02)],.18,-.17,.91,CUIVRE);tube([(.3,-.17,1),(.62,-.17,1.05)],.012,FONTE)
    table(.35,.15,2.0,.95,.78,CHENE)
    for x,y,r in((-.2,.25,.17),(.9,-.02,.14)):tour([(0,0),(r*.5,0),(r,.07),(r*.98,.08),(r*.5,.02),(0,.02)],x,y,.78,PORC)
    box(.32,.05,.78,.5,.3,.03,NOYER,.01);tour([(0,0),(.05,.0),(.075,.12),(.075,.34),(.03,.42),(0,.43)],.22,.1,.86,mat('pain','#b8743a',.8,bump=.5,bs=18,var=.2),rot=(0,90,30));box(.45,.02,.81,.26,.03,.004,ACIER,0,(0,0,25))
    for i in range(6):boule(-.2+.07*math.cos(i*1.1),.25+.07*math.sin(i*1.1),.85,.05,R.choice([mat('pomme','#b01a1a',.2,coat=.6),VERT[3],mat('orange','#e0801a',.4)]),n=16)
    for i in range(3):boule(1.05+i*.09,.4,.83,.045,mat('oignon','#c89a5a',.4,var=.2),n=16)
    [cyl(x,y,.42,.16,.05,CHENE) and [cyl(x+a*.1,y+b*.1,0,.018,.43,CHENE,n=8) for a in(-1,1) for b in(-1,1)] for x,y in((-.2,-.62),(.8,-.62),(.35,.95))]
    with at(1.2,1.7):
        box(0,0,0,1.9,.4,.9,CHENE);box(0,.12,.9,1.9,.16,.5,CHENE);[cyl(-.75+i*.2,.0,.98,.085,.015,PORC,rot=(75,0,0)) for i in range(8)];[tour([(0,0),(.05,0),(.055,.12),(.03,.14),(0,.15)],-.7+i*.2,-.1,.9,R.choice([PORC,TERC,CUIVRE]),18) for i in range(8)]
    with at(-1.7,1.6):box(0,0,0,.9,.5,1.5,NOYER,.02);box(0,-.26,.1,.4,.02,1.3,NOYERy)
    for i in range(5):cyl(-1.95+i*.1,-1.7+(i%2)*.1,.89,.035,.18+.02*i,R.choice([VERRE,VERT[2],TERC]),n=16)
    [box(2.2,-1.5+i*.02,.0+i*.0,.5,.5,.32,CHENE) for i in range(1)];[boule(2.05+.14*(i%3),-1.62+.14*(i//3),.34,.075,mat('patate','#a8824a',.9,bump=.3),n=14) for i in range(9)]
    lampadaire(2.35,1.4,1.3,.2)
# 8 salle à manger
with piece(1,2):
    pavage(0,0,W0,D0,[P3],'chevron',.72,.12);tapisr('rose',0,.05,4.2,2.6)
    box(0,.05,.66,3.1,1.15,.06,ACAJ,.02);box(0,.05,.725,3.0,1.05,.012,NAPPE,.005);[tour([(.2,0),(.06,.1),(.1,.4),(.05,.66)],x,.05,0,ACAJ) for x in(-1,1)]
    def couvert(x,y,r):
        with at(x,y,r):cyl(0,0,.737,.15,.012,PORC);cyl(0,0,.748,.1,.01,PORC);tour([(.15,0),(.145,.006)],0,0,.75,LAITON);[box(a,0,.737,.02,.2,.008,ACIER,.003) for a in(-.2,.2,.235)];tour([(0,0),(.035,0),(.006,.01),(.006,.09),(.04,.12),(.035,.18),(.033,.18),(.036,.12),(0,.1)],.16,.2,.737,VERRE,20);cyl(.16,.2,.845,.032,.04,VIN,n=16)
    for i in range(4):x=-1.08+i*.72;couvert(x,-.28,0);couvert(x,.38,180);chaise(x,-.85 if i!=2 else -1.02,180+(0 if i!=2 else 28),VELR);chaise(x,.95,0,VELR)
    couvert(-1.33,.05,-90);chaise(-1.95,.05,90,VELR);chaise(1.95,.05,-90,VELR);couvert(1.33,.05,90)
    for x in(-.7,.7):
        cyl(x,.05,.737,.1,.02,LAITON);cyl(x,.05,.75,.015,.3,LAITON,n=12)
        for a in range(5):q=a*2*PI/4;e=0 if a==4 else .15;cyl(x+e*math.cos(q),.05+e*math.sin(q),1.04,.012,.14,IVOIRE,n=10);tour([(0,0),(.014,.02),(.009,.045),(0,.075)],x+e*math.cos(q),.05+e*math.sin(q),1.18,FLAMME,10);tube([(x,.05,.95),(x+e*math.cos(q)*.6,.05+e*math.sin(q)*.6,.97),(x+e*math.cos(q),.05+e*math.sin(q),1.05)],.008,LAITON)
    tour([(0,0),(.26,0),(.3,.03),(.25,.03),(0,.02)],0,.05,.737,ACIER,ech=(1.2,.8,1));tour([(0,0),(.13,.02),(.17,.1),(.12,.2),(0,.24)],0,.05,.76,mat('poulet','#a85a1f',.3,coat=.5,bump=.3,bs=12,var=.25),ech=(1.4,1,.9))
    box(-1.5,-1.72,0,1.7,.38,.88,NOYER,.02);[cyl(-2.1+i*.3,-1.72,.88,.12,.05,LAITON if i%2 else PORC,.08) for i in range(5)];box(1.6,-1.74,0,1.5,.34,.88,NOYER,.02);lampetable(2.05,-1.72,.88);lampetable(1.15,-1.72,.88);plante(-2.3,1.5,.8,1);plante(2.3,1.5,.8,1)
# 9 chambre
with piece(2,2):
    pavage(0,0,W0,D0,[P1],'droit',1.2,.15);tapisr('bleu',-.2,-.35,3.3,2.0)
    with at(.35,-.75,180): # lit à baldaquin, tête en bas de l'image
        box(0,0,.12,1.8,2.1,.24,ACAJ,.02);coussin(0,0,.3,1.72,2.02,.26,DRAP,e=.2);coussin(0,-.28,.36,1.82,1.52,.25,VELP,e=.25);coussin(0,.44,.52,1.8,.34,.1,DRAP,e=.4);box(0,1.04,0,1.86,.08,1.15,ACAJ,.03)
        for k in(-1,1):coussin(k*.42,.78,.52,.66,.4,.18,DRAP,(18,0,k*3),e=.45)
        coussin(.08,.52,.62,.44,.3,.15,VELR,(20,0,10),e=.45)
        for a in(-1,1):
            for b in(-1,1):tour([(.05,0),(.04,.2),(.055,.5),(.035,.8),(.05,1.4),(.02,1.48),(.05,1.54),(0,1.58)],a*.88,b*1.02,0,ACAJ,16)
    for x in(-.95,1.65):box(x,-1.6,0,.46,.42,.55,ACAJ,.02);
    lampetable(-.95,-1.6,.55,1);lampetable(1.65,-1.6,.55,1);box(-1.75,1.65,0,1.4,.5,1.45,NOYER,.03);box(-1.75,1.39,.1,.62,.02,1.25,NOYERy,.02)
    with at(.7,1.62):table(0,0,1.15,.44,.72,ACAJ,pied=.04);tour([(.26,0),(.3,.02),(.26,.04)],0,.1,1.05,LAITON,rot=(80,0,0));cyl(0,.1,1.05,.27,.01,ACIER,rot=(80,0,0));[tour([(0,0),(.035,0),(.045,.05),(.015,.08),(.02,.12),(0,.12)],-.4+i*.12,-.05,.72,R.choice([VERRE,VELP,LAITON,VELB]),16) for i in range(4)];coussin(0,-.55,.34,.42,.42,.12,VELP);cyl(0,-.55,0,.16,.34,ACAJ,.19)
    canape(-1.95,-.3,90,VELP,1.4);plante(2.3,1.4,.9,0);coussin(2.2,.2,0,.5,.7,.36,CUIR,e=.15);box(2.2,.2,.14,.52,.05,.24,LAITON,.005)
# ---------- jardin ----------
HERBE=mat('herbe','#3d6a30',.95,bump=1.2,bs=5,var=.45);GRAV=mat('grav','#b8a88c',.8,bump=1.3,bs=55,var=.45);HAIE=mat('haie','#2a5230',.9,bump=1.4,bs=9,var=.6)
plan(0,0,-.16,60,40,HERBE)
box(0,0,-.14,17.6,13.3,.12,PIERRE,.04);box(0,-7.6,-.15,3.0,3.2,.03,GRAV,.01);box(0,0,-.155,20.2,15.8,.012,GRAV,.002);[box(0,-6.9-i*.32,-.14,2.6+i*.3,.36,.12-i*.035,PIERRE,.03) for i in range(3)]
def haie(x,y,w,d,h=.7):
    o=box(x,y,-.15,w,d,h,HAIE,.12);
    import bmesh
    for i in range(int((w+d)*7)):
        boule(x+R.uniform(-w/2,w/2),y+R.uniform(-d/2,d/2),h-.2+R.uniform(-.05,.05),R.uniform(.1,.2),R.choice([HAIE,VERT[2]]),(1,1,.5),n=8)
for s in(-1,1):
    haie(s*10.7,0,.5,13);haie(s*13.2,6.1,4.2,.5);haie(s*13.2,-6.1,4.2,.5);haie(s*6.4,-8.45,8.2,.5);haie(s*6.4,8.45,8.2,.5);
    for y in(-3.4,0,3.4):cyl(s*13,y,-.15,.5,.3,PIERRE);boule(s*13,y,.75,.75,HAIE);[boule(s*13+.62*math.cos(i*2.4)*math.sin(math.acos(1-i/45)),y+.62*math.sin(i*2.4)*math.sin(math.acos(1-i/45)),.78+.62*(1-i/45),.2,R.choice([HAIE,VERT[2],VERT[0]]),n=8) for i in range(45)]
    cyl(s*2.1,-7.9,-.15,.12,1.1,FONTE,.07);boule(s*2.1,-7.9,1.1,.17,ABAT);lampe(s*2.1,-7.9,1.35,40,r=.2)
# ---------- lumières ----------
mode=sys.argv[1] if len(sys.argv)>1 else 'a';w=int(sys.argv[2]) if len(sys.argv)>2 else 1280;spp=int(sys.argv[3]) if len(sys.argv)>3 else 48
lampe(-30,24,40,.85 if mode=='a' else 1.7,'#8fb0ff',type='SUN',taille=5,cible=(0,0,0));ciel('#2a3c66',.5 if mode=='a' else .6)
if mode=='a':
    P=[150,140,130,115,150,125,170,120,140]
    for l in range(3):
        for c in range(3):
            with piece(c,l):
                i=l*3+c;lampe(0,0,2.15,P[i]*1.15,['#ffc890','#ffcc98','#ffe0b0','#ffbe80','#ffc688','#ffc488','#ffe0b8','#ffc088','#ffc4a0'][i],type='AREA',taille=3.0,cible=(CX[c],CY[l],0))
    for M_,x,y,z in LUM:
        with at():
            PILE[-1]=M_;lampe(x,y,z,22,r=.12);PILE[-1]=Matrix()
else:
    for n in('abat','banq'):MATS[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    for o in bpy.context.scene.objects:
        if o.type=='LIGHT' and o.data.type=='POINT' and o.matrix_world.translation.y>-7:o.data.energy=7
CAM=camera((0,0,38),(0,0,0),lens=36*38/32);CAM.data.shift_y=.045
if __name__=='__main__':rend(f'/home/user/manoir3d/manoir_{mode}.png',w,round(w*9/16),spp,expo=.1)
