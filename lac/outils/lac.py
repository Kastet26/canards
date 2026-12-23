"""Le lac de Brumeval vu du dessus. lac.py nuit|vide <largeur> <échantillons>
   nuit : la nuit du 15 août 1996 (lampions, lune). vide : le lac vidé en 2026, de jour, le bidon au fond."""
import sys,math,random,time
import os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','manoir','outils'))  # kit.py : les aides Blender du manoir
BASE=os.environ.get('LAC3D',os.path.expanduser('~/lac3d'))+'/'  # dossier de travail : rendus dans out/, textures dans tex/
import numpy as np
from kit import *
import bpy,bmesh
from mathutils import Matrix,Vector,Euler
MODE=sys.argv[1] if len(sys.argv)>1 else 'nuit';LARG=int(sys.argv[2]) if len(sys.argv)>2 else 960;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 24
NUIT=MODE=='nuit';t0=time.time();vide();Rd=random.Random(11)

# ---------- relief ----------
CX,CY,RX,RY=0.,-1.,7.7,3.8
PH=[(.9,.35,1.3,.5),(-.6,.8,.4,.4),(1.7,-1.1,2.2,.25),(-2.3,.9,5.1,.2),(3.1,2.2,.9,.12),(4.4,-3.7,3.3,.1),(7.3,5.2,1.9,.06)]
def fbm(x,y):
    s=0
    for kx,ky,p,a in PH:s=s+a*np.sin(kx*x*.55+ky*y*.55+p)
    return s
def lacf(x,y):
    """négatif dans le lac"""
    qx=(x-CX)/RX;qy=(y-CY)/RY;r=np.sqrt(qx*qx+qy*qy);th=np.arctan2(qy,qx)
    R=1+.07*np.sin(3*th+.7)+.05*np.sin(5*th+2.1)+.03*np.sin(9*th+.3)+.02*np.sin(14*th)
    L=r/R-1
    bx=(x-7.7)/1.7;by=(y+1.)/1.25;L2=np.sqrt(bx*bx+by*by)-1          # le bras du barrage
    return np.minimum(L,L2*.6)
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
PLATS=[(-5.3,-5.3,2.6,1.7),(1.2,-5.7,2.4,1.1),(6.6,-6.9,2.2,1.1),(1.2,4.5,4.4,1.5),(-9.5,-.6,1.7,2.6),(9.4,.9,.9,.7)]   # zones aplanies (x,y,rx,ry)
def haut(x,y):
    L=lacf(x,y)
    hin=-1.75*ss(0,-.6,L)-.05
    hout=.06+.22*ss(0,.12,L)+(.5+.9*ss(.25,1.6,L))*(.55+.5*fbm(x,y))*ss(.05,.9,L)
    h=np.where(L<0,hin,hout)
    d=np.sqrt((x-2.4)**2+((y+.3)*1.15)**2);h=h+3.1*np.exp(-(d/1.0)**2)*(1+.12*np.sin(5*np.arctan2(y+.3,x-2.4)))   # l'île
    for px,py,rx,ry in PLATS:
        m=ss(1.25,.75,np.sqrt(((x-px)/rx)**2+((y-py)/ry)**2));h=np.where(L>0,h*(1-m)+.3*m,h)
    g=ss(8.72,8.9,x)*ss(1.35,.9,np.abs(y+1.))                           # la gorge derrière le barrage
    h=h*(1-g)+(-2.6)*g
    return h
def h1(x,y):return float(haut(np.array([x]),np.array([y]))[0])

NXg,NYg=560,340;xs=np.linspace(-17,17,NXg);ys=np.linspace(-11,10,NYg);X,Y=np.meshgrid(xs,ys);Z=haut(X,Y)+.02*np.sin(X*7.1+Y*3.3)*np.sin(Y*6.3-X*2.2)
V=np.stack([X.ravel(),Y.ravel(),Z.ravel()],1).tolist()
F=[(j*NXg+i,j*NXg+i+1,(j+1)*NXg+i+1,(j+1)*NXg+i) for j in range(NYg-1) for i in range(NXg-1)]
sol=objet('sol',V,F)
for p in sol.data.polygons:p.use_smooth=True
def m_sol():
    m=bpy.data.materials.new('sol');m.use_nodes=True;N=m.node_tree.nodes;Lk=m.node_tree.links;b=N['Principled BSDF']
    geo=N.new('ShaderNodeNewGeometry');sep=N.new('ShaderNodeSeparateXYZ');Lk.new(geo.outputs['Position'],sep.inputs[0])
    n1=N.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=3.2;n1.inputs['Detail'].default_value=8
    n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=38;n2.inputs['Detail'].default_value=4
    herbe=N.new('ShaderNodeValToRGB');e=herbe.color_ramp.elements;e[0].position=.3;e[0].color=lin('#2a3d1c');e[1].position=.72;e[1].color=lin('#51683a' if not NUIT else '#42592f');Lk.new(n1.outputs[0],herbe.inputs[0])
    vase=N.new('ShaderNodeValToRGB');e=vase.color_ramp.elements;e[0].position=.3;e[0].color=lin('#3b3227');e[1].position=.75;e[1].color=lin('#6e604a');Lk.new(n1.outputs[0],vase.inputs[0])
    vor=N.new('ShaderNodeTexVoronoi');vor.feature='DISTANCE_TO_EDGE';vor.inputs['Scale'].default_value=9;cr=N.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=0;cr.color_ramp.elements[0].color=(.25,.25,.25,1);cr.color_ramp.elements[1].position=.06;cr.color_ramp.elements[1].color=(1,1,1,1);Lk.new(vor.outputs[0],cr.inputs[0])
    mv=N.new('ShaderNodeMixRGB');mv.blend_type='MULTIPLY';mv.inputs[0].default_value=.85;Lk.new(vase.outputs[0],mv.inputs[1]);Lk.new(cr.outputs[0],mv.inputs[2])
    sable=N.new('ShaderNodeRGB');sable.outputs[0].default_value=lin('#a8956c')
    # hauteur + un peu de bruit -> vase / sable / herbe
    add=N.new('ShaderNodeMath');add.operation='MULTIPLY_ADD';add.inputs[1].default_value=.06;add.inputs[2].default_value=-.03;Lk.new(n2.outputs[0],add.inputs[0])
    zz=N.new('ShaderNodeMath');zz.operation='ADD';Lk.new(sep.outputs[2],zz.inputs[0]);Lk.new(add.outputs[0],zz.inputs[1])
    r1=N.new('ShaderNodeMapRange');r1.inputs[1].default_value=-.07;r1.inputs[2].default_value=-.01;Lk.new(zz.outputs[0],r1.inputs[0])
    r2=N.new('ShaderNodeMapRange');r2.inputs[1].default_value=.07;r2.inputs[2].default_value=.16;Lk.new(zz.outputs[0],r2.inputs[0])
    a=N.new('ShaderNodeMixRGB');Lk.new(r1.outputs[0],a.inputs[0]);Lk.new(mv.outputs[0],a.inputs[1]);Lk.new(sable.outputs[0],a.inputs[2])
    c=N.new('ShaderNodeMixRGB');Lk.new(r2.outputs[0],c.inputs[0]);Lk.new(a.outputs[0],c.inputs[1]);Lk.new(herbe.outputs[0],c.inputs[2])
    Lk.new(c.outputs[0],b.inputs['Base Color'])
    ru=N.new('ShaderNodeMapRange');ru.inputs[1].default_value=-.3;ru.inputs[2].default_value=.0;ru.inputs[3].default_value=.35 if not NUIT else .8;ru.inputs[4].default_value=.92;Lk.new(sep.outputs[2],ru.inputs[0]);Lk.new(ru.outputs[0],b.inputs['Roughness'])
    bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.5;bu.inputs['Distance'].default_value=.03;Lk.new(n2.outputs[0],bu.inputs['Height']);Lk.new(bu.outputs[0],b.inputs['Normal'])
    return m
sol.data.materials.append(m_sol())

# ---------- eau ----------
def eau(z,x1=8.66,nom='eau'):
    nx,ny=300,190;xs=np.linspace(-17,x1,nx);ys=np.linspace(-11,10,ny);Xw,Yw=np.meshgrid(xs,ys);Hw=haut(Xw,Yw)
    Vw=np.stack([Xw.ravel(),Yw.ravel(),np.full(Xw.size,z)],1).tolist();Fw=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    o=objet(nom,Vw,Fw);ca=o.data.color_attributes.new('prof','FLOAT_COLOR','POINT');p=np.clip((z-Hw.ravel())/1.5,0,1);ca.data.foreach_set('color',np.stack([p,p,p,np.ones_like(p)],1).ravel())
    m=bpy.data.materials.new(nom);m.use_nodes=True;N=m.node_tree.nodes;Lk=m.node_tree.links;b=N['Principled BSDF']
    at_=N.new('ShaderNodeAttribute');at_.attribute_name='prof';rp=N.new('ShaderNodeValToRGB');e=rp.color_ramp.elements;e[0].position=0;e[0].color=lin('#3f6a5c' if NUIT else '#6b6a50');e[1].position=.55;e[1].color=lin('#0a1e30' if NUIT else '#2c3a3a')
    e2=rp.color_ramp.elements.new(.16);e2.color=lin('#12303a' if NUIT else '#4a5648');Lk.new(at_.outputs['Color'],rp.inputs[0]);Lk.new(rp.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.1;b.inputs['IOR'].default_value=1.33
    co=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=26;n.inputs['Detail'].default_value=5;n.inputs['Roughness'].default_value=.6;mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,2.2,1);mp.inputs['Rotation'].default_value=(0,0,.5)
    Lk.new(co.outputs['Object'],mp.inputs[0]);Lk.new(mp.outputs[0],n.inputs['Vector']);bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.22;bu.inputs['Distance'].default_value=.05;Lk.new(n.outputs[0],bu.inputs['Height']);Lk.new(bu.outputs[0],b.inputs['Normal'])
    o.data.materials.append(m)
    for q in o.data.polygons:q.use_smooth=True
    return o
if NUIT:eau(0)
else:eau(-1.32,nom='flaques')

# ---------- arbres ----------
def maille_sapin():
    V=[];Fa=[];n=9
    for k,(r,z0,z1) in enumerate([(.17,.05,.3),(.13,.2,.45),(.085,.36,.62)]):
        b=len(V)
        for i in range(n):a=i/n*2*PI;V.append((r*math.cos(a),r*math.sin(a),z0))
        V.append((0,0,z1))
        for i in range(n):Fa.append((b+i,b+(i+1)%n,b+n))
    me=bpy.data.meshes.new('sapin');me.from_pydata(V,[],Fa);me.update();return me
def maille_feuillu(seed):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.2);rr=random.Random(seed)
    for v in bm.verts:
        k=1+.28*math.sin(v.co.x*17+seed)*math.cos(v.co.y*13+seed*2)+rr.uniform(-.1,.1);v.co=Vector((v.co.x*k,v.co.y*k,v.co.z*k*.8+.24))
    me=bpy.data.meshes.new('feuillu');bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    return me
MA=[maille_sapin(),maille_feuillu(1),maille_feuillu(5)]
mats_a=[mat('sap1','#1b3323',ru=.9,bump=.3,bs=60),mat('sap2','#23402a',ru=.9,bump=.3,bs=60),mat('feu1','#2f4a22',ru=.9,bump=.4,bs=50,var=.25),mat('feu2','#3b5626',ru=.9,bump=.4,bs=50,var=.25),mat('feu3','#465a24',ru=.9,bump=.4,bs=50,var=.3)]
MAv=[]
for me,ms in[(MA[0],mats_a[:2]),(MA[1],mats_a[2:]),(MA[2],mats_a[2:])]:
    for m in ms:
        c=me.copy();c.materials.append(m);MAv.append(c)
ROUTE=[(-13.5,-9.5),(-11.5,-6.6),(-8.2,-6.0),(-6.6,-6.9),(-4.2,-7.0),(-1.5,-6.6),(1.0,-6.75),(3.6,-6.4),(5.6,-6.0),(7.4,-5.2),(9.3,-3.4),(9.75,-1.0),(9.5,1.6),(8.2,3.3),(5.6,4.0),(3.4,3.75),(1.0,3.65),(-2.2,3.8),(-5.6,3.5),(-8.6,2.6),(-10.6,.6),(-11.2,-2.4),(-11.5,-6.6)]
RAIL=[(-2,-10.4),(3,-8.6),(7,-7.55),(11,-6.6),(17,-4.6)]
def dseg(px,py,L):
    d=1e9
    for(a,b),(c,e) in zip(L,L[1:]):
        vx,vy=c-a,e-b;t=max(0,min(1,((px-a)*vx+(py-b)*vy)/(vx*vx+vy*vy)));d=min(d,math.hypot(px-a-t*vx,py-b-t*vy))
    return d
BATIS=[]   # (x,y,rayon) à garder dégagé
def libre(x,y,r=0):
    return all(math.hypot(x-a,y-b)>c+r for a,b,c in BATIS) and dseg(x,y,ROUTE)>.2+r and dseg(x,y,RAIL)>.28+r
def planter():
    n=0;col=bpy.data.collections.new('arbres');bpy.context.scene.collection.children.link(col)
    for _ in range(64000):
        x=Rd.uniform(-17,17);y=Rd.uniform(-11,10);h=h1(x,y)
        if h<.13 or not libre(x,y,.04):continue
        dens=.55+.5*float(fbm(np.array([x*1.7+3]),np.array([y*1.7-1]))[0])
        L=float(lacf(np.array([x]),np.array([y]))[0])
        if L>0 and L<.05:continue
        if math.hypot(x-2.4,y+.3)<1.3:dens=1
        elif abs(x+9.5)<1.7 and abs(y+.6)<2.6:dens*=.22
        if Rd.random()>dens:continue
        me=Rd.choice(MAv if h<.9 else MAv[:2]*3+MAv[2:]);o=bpy.data.objects.new('a',me);col.objects.link(o);s=Rd.uniform(.5,1.05)
        o.matrix_world=Matrix.Translation((x,y,h-.02))@Matrix.Rotation(Rd.uniform(0,6.28),4,'Z')@Matrix.Diagonal((s,s,s*Rd.uniform(.9,1.4),1));n+=1
    return n

# ---------- constructions ----------
def toit(x,y,z,w,d,hm,ht,rot,mm,mt,deb=.08):
    """maison : murs w×d×hm, toit à deux pentes, faîtage le long de x"""
    with at(x,y,rot,z):
        box(0,0,0,w,d,hm,mm,bev=.01)
        a,b=w/2+deb,d/2+deb;V=[(-a,-b,hm),(a,-b,hm),(a,b,hm),(-a,b,hm),(-a,0,hm+ht),(a,0,hm+ht)]
        o=objet('toit',V,[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)]);pose(o,mt,0,False)
def reverbere(x,y,w=14,col='#ffab52',hh=.42,z=None):
    z=h1(x,y) if z is None else z;cyl(x,y,z,.012,hh,mat('fonte','#1d1f22',ru=.5,me=.8),n=8,bev=0)
    if NUIT:
        boule(x,y,z+hh,.028,mat('amp'+col,col,em=30),n=10);lampe(x,y,z+hh-.06,w,col,r=.04)
def ruban(pts,larg,m,dz=.012,n=10):
    """route : bande posée sur le relief"""
    P=[]
    for(a,b),(c,e) in zip(pts,pts[1:]):
        for i in range(n):t=i/n;P.append((a+(c-a)*t,b+(e-b)*t))
    P.append(pts[-1])
    # lissage
    for _ in range(6):P=[P[0]]+[((P[i-1][0]+2*P[i][0]+P[i+1][0])/4,(P[i-1][1]+2*P[i][1]+P[i+1][1])/4) for i in range(1,len(P)-1)]+[P[-1]]
    V=[];Fa=[]
    for i,(x,y) in enumerate(P):
        j=min(i+1,len(P)-1);k=max(i-1,0);tx,ty=P[j][0]-P[k][0],P[j][1]-P[k][1];l=math.hypot(tx,ty) or 1;nx,ny=-ty/l*larg/2,tx/l*larg/2
        for s in(-1,0,1):
            px,py=x+nx*s,y+ny*s;V.append((px,py,max(h1(px,py),h1(x,y))+dz))
    for i in range(len(P)-1):
        for s in(0,1):Fa.append((i*3+s,i*3+s+1,i*3+3+s+1,i*3+3+s))
    o=objet('route',V,Fa);pose(o,m,0,True);return o

bitume=mat('bitume','#3b3c40',ru=.85,bump=.2,bs=90);gravier=mat('gravier','#8f8672',ru=.95,bump=.4,bs=120)
tuile=mat('tuile','#9a4a30',ru=.8,bump=.5,bs=70,var=.2);tuile2=mat('tuile2','#7d3d2a',ru=.8,bump=.5,bs=70,var=.2);ardoise=mat('ardoise','#3d4450',ru=.55,bump=.3,bs=80,var=.15)
crepi=mat('crepi','#d8cdb4',ru=.9);crepi2=mat('crepi2','#c9b594',ru=.9);planche=bois('planche','#8a6a44','#5c4226',ru=.7,coat=0,ech=3);planche_g=bois('planche_g','#77705f','#4d483c',ru=.8,coat=0,ech=3)
beton=mat('beton','#9a9a94',ru=.85,bump=.25,bs=30,var=.12);tole=mat('tole','#5d6f78',ru=.45,me=.6,bump=.15,bs=4)
blanc=mat('blanc','#e9e6dc',ru=.5);

ruban(ROUTE,.2,bitume)
ruban([(1.0,3.65),(.8,4.4),(1.2,5.6),(1.0,7.5),(0,10.5)],.18,bitume);ruban([(5.6,-6.0),(6.3,-6.6)],.16,bitume);ruban([(-4.2,-7.0),(-4.9,-6.1)],.14,gravier);ruban([(1.0,-6.75),(1.2,-6.2)],.14,gravier);ruban([(-10.6,.6),(-9.9,-.2),(-9.6,-1.6)],.12,gravier)
ballast=ruban(RAIL,.3,mat('ballast','#6b6660',ru=.95,bump=.5,bs=150),dz=.03)
acier=mat('acier','#b9bcc0',ru=.3,me=1)
for s in(-.07,.07):
    P=[]
    for(a,b),(c,e) in zip(RAIL,RAIL[1:]):
        for i in range(12):t=i/12;x=a+(c-a)*t;y=b+(e-b)*t;l=math.hypot(c-a,e-b);P.append((x-(e-b)/l*s,y+(c-a)/l*s,h1(x,y)+.055))
    tube(P,.012,acier)

# la guinguette « Chez Mado » : terrasse sur l'eau, lampions
BATIS+= [(-5.3,-5.6,1.7),(-5.2,-4.5,1.6)]
toit(-5.7,-5.75,.3,2.0,1.0,.42,.3,4,crepi,tuile)
toit(-4.15,-5.9,.3,.9,.7,.34,.2,4,crepi2,tuile2)
for i in range(13):box(-5.2,-5.13+i*.115,.2+.11,2.7,.105,.03,planche,bev=.004)
for px in(-6.45,-5.2,-3.95):
    for py in(-5.1,-4.45,-3.8):cyl(px,py,-.9,.035,1.22,planche_g,n=8,bev=0)
nappe=[mat('nappe_r','#b23a32',ru=.8),mat('nappe_b','#e8e2d0',ru=.8),mat('nappe_j','#d9a83a',ru=.8)]
for i,(tx,ty) in enumerate([(-6.2,-4.9),(-5.55,-4.95),(-6.15,-4.25),(-4.25,-4.9),(-4.2,-4.2),(-5.5,-3.9),(-4.85,-3.85),(-6.2,-3.75)]):
    cyl(tx,ty,.345,.11,.1,nappe[i%3],n=14,bev=.004)
    for a in range(4):box(tx+.17*math.cos(a*1.57+.4),ty+.17*math.sin(a*1.57+.4),.345,.07,.07,.07,planche_g,bev=.003)
box(-5.0,-4.55,.34,.95,.8,.012,mat('piste','#c9a66a',ru=.35,coat=.4),bev=.002)
if NUIT:
    amp=[mat('la_j','#ffd070',em=28),mat('la_r','#ff6a50',em=28),mat('la_b','#7fd0ff',em=28),mat('la_v','#8dff9a',em=28)]
    fil=mat('fil','#111111',ru=.6)
    for k,(a,b) in enumerate([((-6.5,-5.15),(-3.9,-3.75)),((-6.5,-3.75),(-3.9,-5.15)),((-6.5,-4.45),(-3.9,-4.45)),((-5.2,-5.15),(-5.2,-3.7)),((-6.5,-5.15),(-6.5,-3.75)),((-3.9,-5.15),(-3.9,-3.75)),((-6.5,-3.75),(-3.9,-3.75))]):
        n=12;P=[]
        for i in range(n+1):
            t=i/n;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t;z=.95-.22*math.sin(t*PI);P.append((x,y,z))
            if 0<i<n:boule(x,y,z-.03,.03,amp[(i+k)%4],n=8)
        tube(P,.004,fil)
    for px,py in[(-5.85,-4.75),(-4.55,-4.75),(-5.85,-4.1),(-4.55,-4.1)]:lampe(px,py,.8,8,'#ffb060',r=.1)
    lampe(-5.2,-4.45,.95,12,'#ffc888',r=.2)

# le ponton et les barques
BATIS.append((-2.6,-4.9,.55))
for i in range(17):box(-2.6,-4.95+i*.1,.085,.36,.09,.025,planche_g,bev=.004)
for i in range(11):box(-3.1+i*.1,-3.22,.085,.09,.36,.025,planche_g,bev=.004)
for px,py in[(-2.76,-4.6),(-2.44,-4.6),(-2.76,-4.0),(-2.44,-4.0),(-2.76,-3.4),(-2.44,-3.4),(-3.1,-3.07),(-2.1,-3.07),(-3.1,-3.37),(-2.1,-3.37)]:cyl(px,py,-1.2,.03,1.36,planche_g,n=8,bev=0)
def barque(x,y,rot,coque,interieur=None,s=1.,z=0.,rames=True):
    with at(x,y,rot,z,s):
        Lg,la=.42,.15;V=[];n=14
        for k,(zz,e) in enumerate([(-.02,.55),(.055,1.)]):
            for i in range(n):
                t=i/(n-1);xx=-Lg/2+Lg*t;wv=la*e*math.sin(PI*min(1,t*1.25+.12)**.8)*(1 if t<.86 else (1-t)/.14*.7+.3);V.append((xx,wv/2,zz))
            for i in range(n):
                t=i/(n-1);xx=-Lg/2+Lg*t;wv=la*e*math.sin(PI*min(1,t*1.25+.12)**.8)*(1 if t<.86 else (1-t)/.14*.7+.3);V.append((xx,-wv/2,zz))
        Fa=[]
        for i in range(n-1):
            Fa+=[(i,i+1,2*n+i+1,2*n+i),(n+i+1,n+i,3*n+i,3*n+i+1),(i+1,i,n+i,n+i+1)]
        Fa+=[(0,2*n,3*n,n),(n-1,2*n-1,4*n-1,3*n-1)]
        o=objet('barque',V,Fa);pose(o,coque,0,True);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.012
        for t in(-.08,.06):box(t,0,.03,.035,.12,.008,interieur or planche,bev=.002)
        if rames:
            for sgn in(1,-1):tube([(-.16,.05*sgn,.045),(.12,.035*sgn,.045)],.006,planche)
coq=[mat('coq1','#d9d6cc',ru=.45),mat('coq2','#2f6f8f',ru=.45),mat('coq3','#b5402f',ru=.45),mat('coq4','#3e7d4f',ru=.45),mat('coq5','#d8b33a',ru=.45)]
for i,(by,sg) in enumerate([(-4.35,-1),(-3.8,-1),(-4.35,1),(-3.8,1)]):barque(-2.6+sg*.36,by,90+Rd.uniform(-8,8),coq[i+1])
if NUIT:
    barque(3.55,-1.25,37,coq[0],rames=False);box(3.53,-1.27,.03,.05,.04,.012,mat('cire','#f2c200',ru=.4),bev=.004)   # « La Libellule », à la dérive
    for py in(-4.75,-3.3):reverbere(-2.38,py,6,'#ffd9a0',.3,z=.1)

# le hangar à bateaux et les pédalos
BATIS+=[(1.1,-5.8,1.25),(2.7,-5.0,.9)]
toit(1.0,-5.85,.3,1.7,1.05,.45,.28,-3,mat('bardage','#6f5a44',ru=.8,bump=.3,bs=20),tole)
for i in range(9):box(1.0,-5.25+i*.1,h1(1.0,-5.25+i*.1)+.01,.5,.09,.02,planche_g,bev=.003)
ped=[mat('ped_j','#e6b422',ru=.35,coat=.3),mat('ped_r','#c93a2e',ru=.35,coat=.3),mat('ped_b','#2c78b8',ru=.35,coat=.3),mat('ped_v','#3f9a58',ru=.35,coat=.3)]
for i in range(6):
    px=1.95+i*.3;py=-4.93+.05*math.sin(i*2);z=h1(px,py)+.01
    with at(px,py,90+Rd.uniform(-9,9),z):
        for sgn in(-1,1):box(0,.062*sgn,0,.3,.055,.05,ped[i%4],bev=.02)
        box(-.02,0,.035,.17,.13,.03,blanc,bev=.01)
if NUIT:reverbere(1.0,-5.2,16,'#ffe2b8',.4);reverbere(2.9,-5.25,10,'#ffe2b8',.36)

# la gare
BATIS+=[(6.6,-6.95,1.2)]
toit(6.45,-6.75,.3,1.5,.55,.4,.22,14.5,crepi2,ardoise)
with at(6.6,-7.1,14.5,.3):
    box(0,-.08,0,2.6,.26,.035,beton,bev=.004)
if NUIT:
    for dx in(-1.,0,1.):
        a=math.radians(14.5);reverbere(6.6+dx*math.cos(a)+.03,-7.02+dx*math.sin(a),5,'#dfe8ff',.4,z=.3)

# le village, la mairie, l'église
BATIS+=[(1.2,4.6,2.4)]
toit(.2,4.55,.3,1.25,.7,.5,.3,3,crepi,ardoise);box(.2,4.05,.3,.5,.3,.02,beton,bev=.003)
toit(2.75,4.9,.3,1.1,.5,.55,.38,8,mat('pierre','#b3a88f',ru=.9,bump=.3,bs=30),ardoise)
with at(2.1,4.82,8,.3):
    box(0,0,0,.34,.34,.95,MATS['pierre'],bev=.01);tour([(.26,0),(0,.5)],0,0,.95,ardoise,n=4,rot=(0,0,45))
MAI=[(-1.6,4.5,.7,.5,20),(-.9,5.3,.6,.45,-12),(1.0,5.4,.65,.5,6),(1.9,5.75,.6,.45,95),(3.6,4.2,.7,.45,-20),(3.9,5.5,.6,.5,30),(-2.4,5.2,.6,.45,70),(-.5,4.2,.5,.4,90),(4.6,4.75,.6,.45,10),(2.9,5.95,.55,.45,-8),(-3.3,4.5,.6,.45,-25),(0.1,6.1,.65,.45,14),(5.3,5.4,.6,.45,40),(-1.9,6.2,.6,.45,-5)]
for i,(x,y,w,d,r) in enumerate(MAI):
    BATIS.append((x,y,.5));toit(x,y,h1(x,y)-.05,w,d,.36,.24,r,[crepi,crepi2][i%2],[tuile,tuile2,tuile][i%3])
if NUIT:
    for x,y in[(.2,3.95),(1.3,4.1),(2.3,4.25),(-1.0,4.6),(3.2,4.7),(.9,5.0),(-2.0,5.6),(4.3,5.1),(1.5,6.1),(-2.9,4.05)]:reverbere(x,y,6,'#ff9a3c',.4)
    lampe(2.3,4.3,.5,22,'#ffd9a8',r=.1)

# le camping
BATIS+=[(-9.5,-.6,.2)]
toiles=[mat('t1','#d2552f',ru=.75),mat('t2','#2f7fbf',ru=.75),mat('t3','#e0b030',ru=.75),mat('t4','#4f9a55',ru=.75),mat('t5','#7a5aa8',ru=.75),mat('t6','#d9d4c4',ru=.75)]
TENTES=[(-9.0,1.2,20),(-9.9,1.5,-30),(-10.4,.6,70),(-9.3,.3,10),(-8.75,-.5,-50),(-10.1,-.4,40),(-9.6,-1.2,95),(-8.9,-1.9,-15),(-10.3,-1.7,25),(-9.5,-2.6,60),(-10.5,-2.9,-40),(-8.6,-2.9,5)]
for i,(x,y,r) in enumerate(TENTES):
    z=h1(x,y);BATIS.append((x,y,.3))
    if i%4==3:
        with at(x,y,r,z):box(0,0,.03,.42,.2,.17,blanc,bev=.04);box(.1,0,.2,.12,.1,.012,mat('lant','#bfd8e8',ru=.2),bev=.002)
    else:
        with at(x,y,r,z):
            a,b,hh=.17,.14,.15;o=objet('tente',[(-a,-b,0),(a,-b,0),(a,b,0),(-a,b,0),(-a,0,hh),(a,0,hh)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)]);pose(o,toiles[i%6],0,False)
if NUIT:
    for x,y,c in[(-9.5,.8,'#ffd28a'),(-9.9,-.9,'#ffb060'),(-9.0,-2.4,'#ffe6b0'),(-10.2,-2.3,'#ffc070')]:lampe(x,y,h1(x,y)+.22,4.5,c,r=.03)
    boule(-9.55,-1.75,h1(-9.55,-1.75)+.03,.04,mat('feu','#ff7a1a',em=120),n=8);lampe(-9.55,-1.75,h1(-9.55,-1.75)+.16,13,'#ff8a30',r=.05)

# le barrage
BATIS+=[(9.4,.9,.8)]
NB=28;Vd=[];Fd=[]
for i in range(NB+1):
    t=i/NB;y=-2.75+3.5*t;x=8.72-.22*math.sin(t*PI)
    for dx,z in[(-.13,-2.0),(-.11,.3),(.13,.3),(.36,-2.7)]:Vd.append((x+dx,y,z))
for i in range(NB):
    for k in range(3):Fd.append((i*4+k,i*4+k+1,i*4+4+k+1,i*4+4+k))
o=objet('barrage',Vd,Fd);pose(o,beton,0,False)
for i in range(NB+1):
    t=i/NB;y=-2.75+3.5*t;x=8.72-.22*math.sin(t*PI)
    for dx in(-.12,.12):box(x+dx,y,.3,.02,.06,.05,beton,bev=0)
toit(9.35,.95,.3,.7,.5,.4,.14,-8,beton,tole)
with at(8.63,-1.0,0,0):box(-.24,0,-1.9,.24,.3,2.3,beton,bev=.01);box(-.24,0,.4,.3,.36,.03,tole,bev=.004)   # la tour de prise d'eau
if NUIT:
    for i in range(1,NB,5):
        t=i/NB;reverbere(8.74-.22*math.sin(t*PI),-2.75+3.5*t,2.2,'#cfe0ff',.38,z=.3)
    reverbere(9.05,.62,4,'#cfe0ff',.36)

# 2026 : le chantier, et le bidon au fond
if not NUIT:
    jaune=mat('engin','#e0a81c',ru=.5);noir=mat('pneu','#1b1b1d',ru=.8)
    with at(4.9,-2.2,-28,h1(4.9,-2.2)):
        box(0,0,.03,.34,.2,.1,jaune,bev=.01);box(-.02,0,.13,.14,.14,.1,mat('vitre','#39464f',ru=.15),bev=.01);box(.3,.03,.1,.36,.05,.05,jaune,bev=.01,rot=(0,-18,8))
        for s in(-1,1):box(0,.11*s,0,.38,.05,.06,noir,bev=.015)
    with at(5.6,-2.7,40,h1(5.6,-2.7)):
        box(0,0,.03,.4,.18,.12,mat('camion','#d8d6d0',ru=.5),bev=.01);box(.25,0,.03,.12,.17,.14,mat('cabine','#b33a2a',ru=.45),bev=.02)
    for i in range(46):   # traces de chenilles
        t=i/45;x=8.2+(4.9-8.2)*t+.25*math.sin(t*5);y=-1.3+(-2.2+1.3)*t+.2*math.sin(t*7)
        for s in(-.09,.09):box(x,y+s,h1(x,y+s)+.004,.07,.035,.004,mat('trace','#2b241c',ru=.9),bev=0,rot=(0,0,-15))
    bx,by=3.35,-1.3;bz=h1(bx,by)
    cyl(bx,by,bz-.015,.085,.16,mat('bidon','#1f6fd0',ru=.35,coat=.3),n=20,bev=.02,rot=(78,0,35));
    for i in range(34):   # souches et épaves
        x=Rd.uniform(-7,8);y=Rd.uniform(-4.4,2.4)
        if h1(x,y)<-.25 and h1(x,y)>-1.25:cyl(x,y,h1(x,y)-.02,Rd.uniform(.035,.07),Rd.uniform(.04,.1),mat('souche','#2a221a',ru=.9,bump=.5,bs=40),n=9,bev=.005)
    barque(-1.3,-.6,63,mat('epave','#3a342b',ru=.95,bump=.6,bs=30),z=h1(-1.3,-.6)+.01,rames=False,s=1.2)
    barque(5.9,-.2,-20,MATS['epave'],z=h1(5.9,-.2)+.01,rames=False)

na=planter();print('arbres',na)

# ---------- lumière et caméra ----------
if NUIT:
    lampe(-30,24,30,1.1,'#a9bfff',type='SUN',taille=2,cible=(0,0,0));ciel('#101c30',.55)
else:
    lampe(-18,-30,40,2.6,'#fff1dc',type='SUN',taille=6,cible=(0,0,0));ciel('#b9c6d6',.9)
camera((0,-.6,40),(0,-.6,0),ortho=28)
os.makedirs(BASE+'out',exist_ok=True)
rend(BASE+f'out/lac-{MODE}.png',LARG,round(LARG*2/3),SPP,expo=(1.1 if NUIT else -.2),look='AgX - Medium High Contrast' if NUIT else 'AgX - Base Contrast')
print('fini',MODE,round(time.time()-t0,1),'s')
