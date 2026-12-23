"""Les trois paysages de « La bataille de châteaux », calculés avec Blender (pip install bpy).
   python3 paysage.py midi|vent|neige <largeur> <échantillons> [dossier]
   Même relief, même cadrage que la scène du jeu (commun.js : relief ; scene.js : cadre) : l'écran pose les châteaux par-dessus.
   Sortie : <dossier>/<nom>.png avec le ciel transparent (le ciel est fait à part par ciel.py). Repère Blender : x, -z, y du jeu."""
import sys,math,random,time
import numpy as np
import bpy,bmesh
from mathutils import Matrix,Vector
NOM=sys.argv[1] if len(sys.argv)>1 else 'midi';LARG=int(sys.argv[2]) if len(sys.argv)>2 else 960;SPP=int(sys.argv[3]) if len(sys.argv)>3 else 24;OUT=sys.argv[4] if len(sys.argv)>4 else '/home/user/ch3d/out'
NEIGE=NOM=='neige';VENT=NOM=='vent';t0=time.time();rg=np.random.default_rng(7);Rd=random.Random(5)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;COL=S.collection
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)

# ---------- relief : la même formule que commun.js ----------
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
BASE,TERR,RIV=0,-3.6,-7.7
def ondes(x,z):return .5*np.sin(x*.21+1.3)*np.cos(z*.17-.4)+.28*np.sin(x*.47-z*.31+2)+.16*np.sin(x*.9+z*.77)
def rivx(z):return np.where(z<-12,-7*np.sin((z+12)*.035)*ss(-12,-50,z),0)
def relief(x,z):
    dx=np.abs(x-rivx(z));n=ondes(x,z);y=BASE+(TERR-BASE)*ss(6.6,9.1,z)-8.5*ss(14.2,34,z)-5.5*ss(-9.5,-42,z)
    rive=ss(3.2,np.where(z>8,6.4,13.5),dx);y=RIV-1.6+(np.maximum(y,RIV+.8)-RIV+1.6)*rive
    plat=np.maximum(ss(12,14.5,dx)*(1-ss(38,44,dx))*ss(-11,-8.5,z)*(1-ss(5.4,6.8,z)),ss(5.4,6.8,dx)*(1-ss(34,40,dx))*ss(8.3,9.2,z)*(1-ss(13.4,15.4,z)))
    return y+n*(1-plat)*ss(1.5,9,dx)
# au loin (hors du jeu), des collines s'ajoutent
def loin(x,z):
    f=ss(-34,-120,z);b=np.sin(x*.031+1.1)*np.cos(z*.022)+.6*np.sin(x*.013-z*.017+2.2)+.35*np.sin(x*.061+z*.043)
    creux=ss(4,46,np.abs(x-rivx(z)));return f*(9*(b*.5+.55)*creux)
H=lambda x,z:relief(x,z)+loin(x,z)

def objet(nom,V,F,mat=None,lisse=True):
    me=bpy.data.meshes.new(nom);me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new(nom,me);COL.objects.link(o)
    if lisse:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if mat:me.materials.append(mat)
    return o
def grille(nom,xs,zs,f,mat):
    X,Z=np.meshgrid(xs,zs);Y=f(X,Z);n,m=len(zs),len(xs);V=np.stack([X.ravel(),-Z.ravel(),Y.ravel()],1)
    i=np.arange(n*m).reshape(n,m);F=np.stack([i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()],1)
    me=bpy.data.meshes.new(nom);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*4)
    me.update(calc_edges=True);me.validate();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(nom,me);COL.objects.link(o);me.materials.append(mat)
    # le maillage doit regarder vers le ciel
    if me.polygons[len(me.polygons)//2].normal.z<0:me.flip_normals()
    return o

# ---------- matières ----------
class M:
    """petit atelier de nœuds"""
    def __init__(s,nom,rough=.9,spec=.3):
        s.m=bpy.data.materials.new(nom);s.m.use_nodes=True;s.N=s.m.node_tree.nodes;s.L=s.m.node_tree.links;s.b=s.N['Principled BSDF'];s.b.inputs['Roughness'].default_value=rough;s.b.inputs['Specular IOR Level'].default_value=spec
        g=s.N.new('ShaderNodeNewGeometry');s.pos=g.outputs['Position'];s.nor=g.outputs['Normal'];x=s.N.new('ShaderNodeSeparateXYZ');s.L.new(s.pos,x.inputs[0]);s.x,s.y,s.z=x.outputs;n=s.N.new('ShaderNodeSeparateXYZ');s.L.new(s.nor,n.inputs[0]);s.nz=n.outputs[2]
    def bruit(s,sc,det=6,vec=None,rug=.55):
        n=s.N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rug;s.L.new(vec or s.pos,n.inputs['Vector']);return n.outputs[0]
    def rampe(s,v,*st):
        r=s.N.new('ShaderNodeValToRGB');e=r.color_ramp.elements
        while len(e)<len(st):e.new(.5)
        for q,(p,c) in zip(e,st):q.position=p;q.color=lin(c) if isinstance(c,str) else (c,c,c,1)
        s.L.new(v,r.inputs[0]);return r.outputs[0]
    def math(s,op,a,b=None,c=None,clamp=False):
        n=s.N.new('ShaderNodeMath');n.operation=op;n.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:s.L.new(v,n.inputs[i])
        return n.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s.N.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=mode
        for i,v in ((0,f),(6,a),(7,b)):
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            elif isinstance(v,str):n.inputs[i].default_value=lin(v)
            else:s.L.new(v,n.inputs[i])
        return n.outputs[2]
    def bande(s,v,a,b):return s.math('MULTIPLY_ADD',v,1/(b-a),-a/(b-a),True)
    def fini(s,col,bump=None,force=.3,dist=.1,rough=None):
        s.L.new(col,s.b.inputs['Base Color'])
        if rough is not None:s.L.new(rough,s.b.inputs['Roughness'])
        if bump is not None:
            b=s.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=force;b.inputs['Distance'].default_value=dist;s.L.new(bump,b.inputs['Height']);s.L.new(b.outputs[0],s.b.inputs['Normal'])
        return s.m
HERBE={'midi':('#4a6a22','#6f8f34','#a3ad52'),'vent':('#5f6330','#8c8446','#b5a262'),'neige':('#33491a','#4d6a24','#76863a')}[NOM]
def mat_sol():
    m=M('sol',.95,.2);n1=m.bruit(.18,8);n2=m.bruit(1.7,8);n3=m.bruit(9,6)
    herbe=m.mix(m.rampe(n2,(.38,0),(.66,1)),m.rampe(n1,(.35,HERBE[0]),(.62,HERBE[1])),HERBE[2]);herbe=m.mix(.5,herbe,m.rampe(n3,(.25,.35),(.75,1.25)),'MULTIPLY')
    terre=m.mix(m.rampe(n2,(.35,0),(.7,1)),'#5b4630','#8a7050');terre=m.mix(.6,terre,m.rampe(n3,(.3,.45),(.7,1.2)),'MULTIPLY')
    roche=m.mix(m.rampe(m.bruit(3,8),(.4,0),(.65,1)),'#57534c','#8d877b')
    # terre battue : autour des châteaux et sous les catapultes ; talus en terre ; berges de galets
    z3=m.math('MULTIPLY',m.y,-1.0);ax=m.math('ABSOLUTE',m.x)
    b1=m.math('MULTIPLY',m.math('MULTIPLY',m.bande(ax,12.5,16),m.bande(ax,40,35.5)),m.math('MULTIPLY',m.bande(z3,-9,-5),m.bande(z3,7.4,4.6)))
    b2=m.math('MULTIPLY',m.math('MULTIPLY',m.bande(ax,5.6,7.6),m.bande(ax,37,33)),m.math('MULTIPLY',m.bande(z3,8.2,9.6),m.bande(z3,14.6,12.4)))
    bat=m.math('MAXIMUM',b1,b2);bat=m.math('MULTIPLY',bat,m.rampe(m.bruit(.55,8),(.36,.35),(.55,1)),None,True)
    pente=m.bande(m.nz,.93,.78);pente=m.math('MULTIPLY',pente,m.rampe(n2,(.3,.4),(.55,1)),None,True)
    c=m.mix(m.math('MAXIMUM',bat,m.math('MULTIPLY',pente,.8)),herbe,terre);c=m.mix(m.math('MULTIPLY',m.bande(m.nz,.78,.6),.9),c,roche)
    berge=m.bande(m.z,-6.6,-7.4);galet=m.N.new('ShaderNodeTexVoronoi');galet.inputs['Scale'].default_value=3.2;m.L.new(m.pos,galet.inputs['Vector']);gc=m.mix(galet.outputs['Color'],'#6e665a','#a39a8a');c=m.mix(berge,c,gc)
    if NEIGE:
        ne=m.math('MULTIPLY',m.bande(m.nz,.62,.86),m.math('SUBTRACT',1,m.math('MULTIPLY',bat,.55)),None,True);ne=m.math('MULTIPLY',ne,m.bande(m.z,-7.5,-7.1),None,True);c=m.mix(ne,c,m.rampe(n1,(.3,'#dfe8f4'),(.7,'#f6f9ff')))
    h=m.math('ADD',m.math('MULTIPLY',n3,.35),m.math('MULTIPLY',n2,1.0));return m.fini(c,h,.55,.35)
def mat_eau():
    m=M('eau',.04,.5);m.b.inputs['Base Color'].default_value=lin('#16302c' if not NEIGE else '#0b1822');m.b.inputs['IOR'].default_value=1.33
    s=m.N.new('ShaderNodeMapping');s.inputs['Scale'].default_value=(1,.45,1);m.L.new(m.pos,s.inputs[0]);n=m.bruit(1.5,5,s.outputs[0]);n2=m.bruit(5.5,3,s.outputs[0]);b=m.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.5;b.inputs['Distance'].default_value=.12;m.L.new(m.math('ADD',n,m.math('MULTIPLY',n2,.3)),b.inputs['Height']);m.L.new(b.outputs[0],m.b.inputs['Normal']);return m.m
def mat_roc(neige=.75):
    m=M('roc',.9,.3);n=m.bruit(.9,10);n2=m.bruit(6,8);c=m.mix(m.rampe(n,(.35,0),(.65,1)),'#5d5850','#9b9486');c=m.mix(.5,c,m.rampe(n2,(.3,.4),(.7,1.2)),'MULTIPLY');mou=m.math('MULTIPLY',m.bande(m.nz,.55,.9),m.rampe(n,(.45,0),(.6,1)),None,True);c=m.mix(m.math('MULTIPLY',mou,.6),c,'#5a6a2c')
    if NEIGE:c=m.mix(m.bande(m.nz,.35,.7),c,'#eaf1fb')
    return m.fini(c,n2,.6,.15)
def mat_feuille(cols,neige=0.0,rough=.6):
    m=M('feuille',rough,.25);oi=m.N.new('ShaderNodeObjectInfo');c=m.rampe(oi.outputs['Random'],*[(i/max(1,len(cols)-1),h) for i,h in enumerate(cols)]);n=m.bruit(1.3,3);c=m.mix(.55,c,m.rampe(n,(.3,.45),(.7,1.35)),'MULTIPLY')
    if NEIGE and neige:c=m.mix(m.math('MULTIPLY',m.bande(m.nz,.1,.6),neige),c,'#eef4ff')
    t=m.b.inputs.get('Transmission Weight');m.b.inputs['Subsurface Weight'].default_value=0
    # un peu de lumière au travers des feuilles
    tr=m.N.new('ShaderNodeBsdfTranslucent');m.L.new(c,tr.inputs[0]);mx=m.N.new('ShaderNodeMixShader');mx.inputs[0].default_value=.0 if NEIGE else .32;m.L.new(c,m.b.inputs['Base Color']);m.L.new(m.b.outputs[0],mx.inputs[1]);m.L.new(tr.outputs[0],mx.inputs[2]);m.L.new(mx.outputs[0],m.N['Material Output'].inputs[0]);return m.m
def mat_simple(h,r=.9):
    m=M('s',r,.2);n=m.bruit(4,6);return m.fini(m.mix(.6,h,m.rampe(n,(.3,.5),(.7,1.25)),'MULTIPLY'),n,.4,.05)

# ---------- modèles à répandre ----------
def cache(o):o.hide_render=True;o.hide_viewport=True;return o
def modele(nom,V,F,mats,idx=None):
    me=bpy.data.meshes.new(nom);me.from_pydata([tuple(v) for v in V],[],F);me.update()
    for m in mats:me.materials.append(m)
    if idx is not None:me.polygons.foreach_set('material_index',idx)
    o=bpy.data.objects.new(nom,me);return o
def touffe(nb,h,larg,mat):
    V=[];F=[]
    for i in range(nb):
        a=Rd.random()*6.283;r=Rd.random()**.5*larg;x,y=math.cos(a)*r,math.sin(a)*r;b=Rd.random()*6.283;hh=h*(.5+Rd.random()*.7);w=.018+.012*Rd.random();dx,dy=math.cos(b)*w,math.sin(b)*w;p=hh*(.2+.5*Rd.random());c=Rd.random()*6.283;px,py=math.cos(c)*p,math.sin(c)*p;k=len(V)
        V+=[(x-dx,y-dy,-.04),(x+dx,y+dy,-.04),(x+px*.35+dx*.7,y+py*.35+dy*.7,hh*.6),(x+px*.35-dx*.7,y+py*.35-dy*.7,hh*.6),(x+px,y+py,hh)];F+=[(k,k+1,k+2,k+3),(k+3,k+2,k+4)]
    return modele('touffe',V,F,[mat])
def tronc(V,F,I,p0,p1,r0,r1,n=7):
    p0,p1=Vector(p0),Vector(p1);d=(p1-p0).normalized();u=d.orthogonal().normalized();v=d.cross(u);k=len(V)
    for p,r in ((p0,r0),(p1,r1)):
        for i in range(n):a=i*6.283/n;V.append(p+u*math.cos(a)*r+v*math.sin(a)*r)
    for i in range(n):F.append((k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i));I.append(0)
def feuillu(h,mt,mf,nf=5200,larg=.42,seed=1):
    R=random.Random(seed);V=[];F=[];I=[];tronc(V,F,I,(0,0,-.3),(0,0,h*.45),h*.035,h*.022);B=[]
    for i in range(9):
        a=i*2.4+R.random();z=h*(.3+.045*i);q=(math.cos(a)*h*larg*R.uniform(.45,.75),math.sin(a)*h*larg*R.uniform(.45,.75),z+h*R.uniform(.12,.3));tronc(V,F,I,(0,0,z),q,h*.014,h*.005,5);B.append((q,h*R.uniform(.13,.2)))
    B.append(((0,0,h*.82),h*.2));B.append(((0,0,h*.62),h*.24))
    for i in range(nf):
        c,r=B[R.randrange(len(B))];d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,.8))).normalized();p=Vector(c)+d*r*(R.random()**.35)*(1+.25*math.sin(d.x*5+c[0]*9)*math.cos(d.y*6));s=h*R.uniform(.011,.02);n=(d+Vector((R.gauss(0,.6),R.gauss(0,.6),R.gauss(.4,.6)))).normalized();u=n.orthogonal().normalized();w=n.cross(u);a=R.random()*6.28;u2=u*math.cos(a)+w*math.sin(a);w2=n.cross(u2);k=len(V);V+=[p-u2*s,p+w2*s*.6,p+u2*s,p-w2*s*.6];F.append((k,k+1,k+2,k+3));I.append(1)
    return modele('feuillu',V,F,[mt,mf],I)
def sapin(h,mt,mf,seed=1,et=17):
    R=random.Random(seed);V=[];F=[];I=[];tronc(V,F,I,(0,0,-.3),(0,0,h*.97),h*.026,h*.004)
    for j in range(et):
        t=j/(et-1);z=h*(.1+.86*t);L=h*.25*(1-t)**.85+h*.02;nb=int(13-5*t)
        for i in range(nb):
            a=i*6.283/nb+j*1.7+R.random()*.35;l=L*R.uniform(.8,1.12);dx,dy=math.cos(a),math.sin(a);tomb=.32*l
            for s in range(11):
                u=(s+.6)/11;p=Vector((dx*l*u,dy*l*u,z-tomb*u*u));lg=h*.03*(1.25-u*.7);
                for sg in (-1,1):
                    q=Vector((-dy*sg*lg+dx*lg*.7,dx*sg*lg+dy*lg*.7,-lg*.35));w=Vector((dx,dy,0))*h*.0085;k=len(V);V+=[p-w,p+w,p+q+w*.4+Vector((0,0,R.uniform(-.02,.02)*h*.3)),p+q-w*.4];F.append((k,k+1,k+2,k+3));I.append(1)
    return modele('sapin',V,F,[mt,mf],I)
def rocher(seed,mat):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1);r=np.random.default_rng(seed);K=r.normal(size=(7,3))*1.6;ph=r.random(7)*6.28
    for v in bm.verts:
        d=sum(math.sin(v.co.dot(Vector(k))+p) for k,p in zip(K,ph))*.07;v.co*=1+d;v.co.z*=.68
        for ax in ((1,.3,.2),(-.4,1,.1),(.2,-.6,.9)):
            a=Vector(ax).normalized();e=v.co.dot(a)-.72
            if e>0:v.co-=a*e*.8
    me=bpy.data.meshes.new('roc');bm.to_mesh(me);bm.free();me.materials.append(mat);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return bpy.data.objects.new('roc',me)

def seme(nom,mods,P,ech,rz=None,incl=0.0):
    """pose des copies légères de modèles aux points P (repère du jeu)"""
    ng=len(mods);P=np.asarray(P);n=len(P)
    if not n:return
    rz=rg.random(n)*6.283 if rz is None else rz;ch=rg.integers(0,ng,n)
    for g,mod in enumerate(mods):
        k=ch==g;pts=P[k]
        if not len(pts):continue
        me=bpy.data.meshes.new(nom+str(g));me.from_pydata([(p[0],-p[2],p[1]) for p in pts],[],[]);o=bpy.data.objects.new(nom+str(g),me);COL.objects.link(o)
        a=me.attributes.new('rot','FLOAT_VECTOR','POINT');rot=np.zeros((len(pts),3));rot[:,2]=rz[k];rot[:,0]=(rg.random(len(pts))-.5)*incl;rot[:,1]=(rg.random(len(pts))-.5)*incl;a.data.foreach_set('vector',rot.ravel());b=me.attributes.new('ech','FLOAT','POINT');b.data.foreach_set('value',np.asarray(ech)[k])
        G=bpy.data.node_groups.new('g','GeometryNodeTree');G.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry');G.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry');N=G.nodes;L=G.links
        gi=N.new('NodeGroupInput');go=N.new('NodeGroupOutput');iop=N.new('GeometryNodeInstanceOnPoints');oi=N.new('GeometryNodeObjectInfo');oi.inputs['Object'].default_value=mod;oi.inputs['As Instance'].default_value=True
        ar=N.new('GeometryNodeInputNamedAttribute');ar.data_type='FLOAT_VECTOR';ar.inputs[0].default_value='rot';ae=N.new('GeometryNodeInputNamedAttribute');ae.data_type='FLOAT';ae.inputs[0].default_value='ech'
        L.new(gi.outputs[0],iop.inputs['Points']);L.new(oi.outputs['Geometry'],iop.inputs['Instance']);L.new([q for q in ar.outputs if q.enabled][0],iop.inputs['Rotation']);L.new([q for q in ae.outputs if q.enabled][0],iop.inputs['Scale']);L.new(iop.outputs[0],go.inputs[0]);md=o.modifiers.new('g','NODES');md.node_group=G

# ---------- le terrain ----------
sol=mat_sol()
grille('pres',np.linspace(-78,78,520),np.linspace(-46,46,310),H,sol)
grille('loin',np.linspace(-230,230,460),np.linspace(-300,-45.6,300),lambda x,z:H(x,z)-.02,sol)
o=objet('eau',[(-70,-60,RIV),(70,-60,RIV),(70,300,RIV),(-70,300,RIV)],[(0,1,2,3)],mat_eau())
# montagnes au fond
def crete(x,z,seed,amp,f):
    r=np.random.default_rng(seed);h=0;a=1;k=f
    for i in range(8):
        p=r.random(2)*100;th=r.random()*3.14;c,s=math.cos(th),math.sin(th);u=(x*c-z*s)*k+p[0];v=(x*s+z*c)*k+p[1];n=np.sin(u+1.3*np.sin(v*.7+p[1]))*np.cos(v+1.1*np.sin(u*.6));h=h+a*(1-np.abs(n))**(1.6 if i<3 else 1.2);a*=.52;k*=2.03
    return amp*h
def mont(nom,z0,z1,amp,f,seed,bas,mat):
    def g(x,z):
        e=ss(z1,z1-(z1-z0)*.45,z)*ss(z0,z0+(z1-z0)*.2,z);creux=1-.42*np.exp(-(x/(150 if z1>-500 else 240))**2);return bas+crete(x,z,seed,amp,f)*e*creux
    grille(nom,np.linspace(-760,760,640),np.linspace(z0,z1,260),g,mat)
def mat_mont(neigeux):
    m=M('mont',.95,.1);n=m.bruit(.02,10);n2=m.bruit(.12,10);roc=m.mix(m.rampe(n2,(.35,0),(.65,1)),'#5c6068','#8b8d8f');foret=m.mix(m.rampe(m.bruit(.5,6),(.35,0),(.65,1)),*{'midi':('#26361c','#40542a'),'vent':('#4a3418','#7a5426'),'neige':('#26361c','#40542a')}[NOM]);lim=m.math('ADD',m.z,m.math('MULTIPLY',m.math('SUBTRACT',n2,.5),60));c=m.mix(m.bande(lim,neigeux[0],neigeux[1]),foret,roc)
    blanc=m.math('MULTIPLY',m.bande(lim,neigeux[2],neigeux[3]),m.bande(m.nz,.35,.62),None,True)
    if NEIGE:blanc=m.math('MAXIMUM',blanc,m.math('MULTIPLY',m.bande(m.nz,.45,.75),.85))
    c=m.mix(blanc,c,'#f2f6fc');return m.fini(c,n2,.8,6)
mont('m1',-560,-250,23,.0125,3,-16,mat_mont((14,34,46,60)))
mont('m2',-1250,-600,58,.0062,11,-30,mat_mont((10,40,52,84)))

# ---------- végétation ----------
mt=mat_simple('#4a3a2a');roc=mat_roc()
def zone(n,x0,x1,z0,z1,cond):
    x=rg.uniform(x0,x1,n);z=rg.uniform(z0,z1,n);k=cond(x,z);x,z=x[k],z[k];return np.stack([x,H(x,z),z],1)
dr=lambda x,z:np.abs(x-rivx(z))
chat=lambda x,z:(np.abs(x)>13)&(np.abs(x)<40)&(z>-8)&(z<6.2)
cata=lambda x,z:(np.abs(x)>5.6)&(np.abs(x)<35)&(z>8.6)&(z<13.6)
if not NEIGE:
    mh=mat_feuille(HERBE if not VENT else ('#7d7a3a','#a59650','#c2ae72'));tf=[touffe(34,.42,.3,mh),touffe(26,.6,.26,mh),touffe(40,.3,.36,mh)]
    N=int(150000);P=zone(N,-60,60,-30,33,lambda x,z:(dr(x,z)>5.2)&~cata(x,z)&(~chat(x,z)|(rg.random(len(x))<.16)));seme('herbe',tf,P,rg.uniform(.6,1.35,len(P)))
    P=zone(3500,-60,60,8.8,33,lambda x,z:(dr(x,z)>5.4)&cata(x,z)&(rg.random(len(x))<.5));seme('herbe2',tf,P,rg.uniform(.35,.8,len(P)))
    if not VENT:
        fl=[touffe(9,.5,.3,mat_feuille((c,c),rough=.5)) for c in ('#e8d23a','#f2f0ea','#c43a30')];P=zone(5200,-60,60,-28,33,lambda x,z:(dr(x,z)>6)&~cata(x,z)&~chat(x,z)&(ondes(x*2.1,z*1.7)>.25));seme('fleurs',fl,P,rg.uniform(.5,.95,len(P)))
VERT={'midi':('#567a2a','#729a3a','#436826'),'vent':('#a85a22','#c98f34','#94401f','#b3a03c','#7d8a3a'),'neige':('#5a5248','#6a6054')}[NOM];SAP={'midi':('#2c4a22','#3f6430'),'vent':('#27401e','#3a5526'),'neige':('#182a1a','#22382a')}[NOM]
mfs=mat_feuille(SAP,.9);saps=[sapin(1,mt,mfs,s) for s in (1,2,3)]
if NEIGE:feus=[feuillu(1,mt,mat_feuille(VERT,.9),500,seed=s) for s in (1,2)]
else:feus=[feuillu(1,mt,mat_feuille(VERT),seed=s) for s in (1,2,3,4)]
# lisière derrière les châteaux, bosquets, forêts lointaines
P=zone(900,-70,70,-46,-15,lambda x,z:(dr(x,z)>9)&(ondes(x*1.3+3,z*1.6)>.12)&(z<-17-4*np.sin(x*.13)));P=P[rg.permutation(len(P))[:230]];seme('lis',feus+saps,P,rg.uniform(4.2,7.4,len(P)),incl=.08)
P=zone(26000,-230,230,-300,-46,lambda x,z:(dr(x,z)>13)&(ondes(x*.33+1,z*.4)>-.12));P=P[:9000];seme('foret',saps+feus,P,rg.uniform(4.5,8.5,len(P)),incl=.06)
# buissons et arbres au bord du cadre
P=np.array([(-41.5,0,3),(42.3,0,4.5),(-44,0,12),(44.5,0,14),(-39.5,0,-7),(40.3,0,-8.5),(-47,0,-2),(48,0,0)],float);P[:,1]=H(P[:,0],P[:,2]);seme('bord',feus if not NEIGE else saps+feus,P,np.array([6.5,7,8,7.5,6,7,9,8.]),incl=.05)
P=zone(700,-52,52,-14,32,lambda x,z:(dr(x,z)>5.6)&~chat(x,z)&~cata(x,z)&(np.abs(ondes(x*1.9,z*2.3))>.42));P=P[:120];seme('buis',feus if not NEIGE else saps,P,rg.uniform(.7,1.5,len(P)),incl=.3)
rocs=[rocher(s,roc) for s in range(5)]
P=zone(900,-16,16,-46,40,lambda x,z:(dr(x,z)>2.6)&(dr(x,z)<6));seme('galets',rocs,P,rg.uniform(.12,.55,len(P))**1.0,incl=1)
P=zone(400,-55,55,-24,34,lambda x,z:(dr(x,z)>5.5)&~chat(x,z)&~cata(x,z));P=P[:80];seme('rocs',rocs,P,rg.uniform(.25,1.1,len(P)),incl=.8)

# ---------- lumière et cadrage (identiques à scene.js) ----------
SOL={'midi':(-.46,.70,.55),'vent':(-.80,.36,.48),'neige':(.52,.62,.58)}[NOM]
W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;wn=W.node_tree.nodes;bg=wn['Background'];ls=W.node_tree.links
tc=wn.new('ShaderNodeTexCoord');sx=wn.new('ShaderNodeSeparateXYZ');ls.new(tc.outputs['Generated'],sx.inputs[0]);r=wn.new('ShaderNodeValToRGB');ls.new(sx.outputs[2],r.inputs[0]);e=r.color_ramp.elements
CIEL={'midi':(('#cfe0ee',0),('#8fb9e2',.25),('#3f78c0',.9)),'vent':(('#f3c98e',0),('#c9b3a8',.22),('#6f8bb0',.9)),'neige':(('#2a3c5c',0),('#16243f',.3),('#0a1226',.9))}[NOM];e.new(.5)
for q,(c,p) in zip(e,CIEL):q.position=p;q.color=lin(c)
ls.new(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value={'midi':1.0,'vent':.85,'neige':.42}[NOM]
l=bpy.data.lights.new('soleil','SUN');l.energy={'midi':6.2,'vent':6.0,'neige':1.3}[NOM];l.angle=.012 if not VENT else .02;l.color={'midi':(1,.95,.86),'vent':(1,.80,.58),'neige':(.62,.76,1)}[NOM];lo=bpy.data.objects.new('soleil',l);COL.objects.link(lo);d=Vector((SOL[0],-SOL[2],SOL[1]));lo.rotation_euler=d.to_track_quat('Z','Y').to_euler()
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);COL.objects.link(co);S.camera=co;CP=Vector((0,-108,27));CT=Vector((0,0,11.8));co.location=CP;co.rotation_euler=(CP-CT).to_track_quat('Z','Y').to_euler();cam.sensor_fit='HORIZONTAL';cam.angle=2*math.atan(42/(CP-CT).length);cam.clip_end=5000
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SPP;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.diffuse_bounces=3;S.cycles.transparent_max_bounces=4;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.03
S.render.film_transparent=True;S.render.resolution_x=LARG;S.render.resolution_y=round(LARG*57/84);S.render.resolution_percentage=100;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure={'midi':.15,'vent':.2,'neige':.55}[NOM]
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
# la brume : chaque matière tire vers la couleur du ciel avec la distance
BR,DEB,LON,FMAX={'midi':('#a9c6e4',118,900,.80),'vent':('#dcc0a2',118,760,.80),'neige':('#1b2a48',112,560,.90)}[NOM]
for m in bpy.data.materials:
    N=m.node_tree.nodes;L=m.node_tree.links;out=N.get('Material Output')
    if not out or not out.inputs[0].is_linked:continue
    src=out.inputs[0].links[0].from_socket;cd=N.new('ShaderNodeCameraData');e1=N.new('ShaderNodeMath');e1.operation='MULTIPLY_ADD';e1.inputs[1].default_value=-1/LON;e1.inputs[2].default_value=DEB/LON;L.new(cd.outputs['View Distance'],e1.inputs[0])
    e2=N.new('ShaderNodeMath');e2.operation='EXPONENT';L.new(e1.outputs[0],e2.inputs[0]);e3=N.new('ShaderNodeMath');e3.operation='SUBTRACT';e3.use_clamp=True;e3.inputs[0].default_value=1;L.new(e2.outputs[0],e3.inputs[1]);e4=N.new('ShaderNodeMath');e4.operation='MULTIPLY';e4.inputs[1].default_value=FMAX;L.new(e3.outputs[0],e4.inputs[0])
    lp=N.new('ShaderNodeLightPath');e5=N.new('ShaderNodeMath');e5.operation='MULTIPLY';L.new(e4.outputs[0],e5.inputs[0]);L.new(lp.outputs['Is Camera Ray'],e5.inputs[1])
    em=N.new('ShaderNodeEmission');em.inputs[0].default_value=lin(BR);em.inputs[1].default_value=1.0 if not NEIGE else .8;mx=N.new('ShaderNodeMixShader');L.new(e5.outputs[0],mx.inputs[0]);L.new(src,mx.inputs[1]);L.new(em.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],out.inputs[0])
S.render.filepath=f'{OUT}/{NOM}.png'
print('scène prête',round(time.time()-t0),'s',flush=True);bpy.ops.render.render(write_still=True);print('rendu',round(time.time()-t0),'s')
