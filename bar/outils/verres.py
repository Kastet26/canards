"""Les photos des verres : modelées et rendues avec Blender (pip install bpy), Cycles, sur un papier de couleur en plein soleil.
   python verres.py <dossier des textures> <dossier de sortie> [taille] [échantillons] [clé clé …]
   Unité : le centimètre. Chaque verre est décrit dans COCKTAILS, en bas."""
import bpy,math,random,sys,os,time
from mathutils import Vector,Matrix,Euler
TEX,OUT=[os.path.abspath(a)+'/' for a in sys.argv[1:3]];TAILLE=int(sys.argv[3]) if len(sys.argv)>3 else 900;ECH=int(sys.argv[4]) if len(sys.argv)>4 else 110;SEUL=sys.argv[5:]
PI=math.pi;R=random.Random(3);MATS={}
def lin(h):
    h=h.lstrip('#');return tuple((v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4) for v in[int(h[i:i+2],16)/255 for i in(0,2,4)])+(1,)
def neuf(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;return m,t.nodes,t.links,t.nodes['Principled BSDF']
def ombre(N,L,sh,col,out,prend=1.,loin=12):
    """à travers le verre et la boisson, l'ombre laisse passer la lumière, teintée ; après « loin » rebonds, le rayon passe tout droit"""
    lp=N.new('ShaderNodeLightPath');mx=N.new('ShaderNodeMixShader');tr=N.new('ShaderNodeBsdfTransparent')
    if isinstance(col,tuple):tr.inputs[0].default_value=col
    else:L.new(col,tr.inputs[0])
    a=N.new('ShaderNodeMath');a.operation='MULTIPLY';a.inputs[1].default_value=prend;L.new(lp.outputs['Is Shadow Ray'],a.inputs[0])
    g=N.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=loin;L.new(lp.outputs['Ray Depth'],g.inputs[0]);x=N.new('ShaderNodeMath');x.operation='MAXIMUM';L.new(a.outputs[0],x.inputs[0]);L.new(g.outputs[0],x.inputs[1])
    L.new(x.outputs[0],mx.inputs[0]);L.new(sh,mx.inputs[1]);L.new(tr.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],out.inputs[0])
def verre(nom='verre',c=(.985,.995,.99,1),ior=1.46,ru=0.,loin=12,lisere=0):
    if nom in MATS:return MATS[nom]
    m,N,L,b=neuf(nom);o=N['Material Output'];b.inputs['Base Color'].default_value=c;b.inputs['Roughness'].default_value=ru;b.inputs['IOR'].default_value=ior;b.inputs['Transmission Weight'].default_value=1
    if lisere:
        # sur un papier sombre, un pied de verre plein ne reflète que le papier et disparaît : un liseré clair sur les bords, comme le ferait un carton blanc de photographe
        w=N.new('ShaderNodeLayerWeight');w.inputs['Blend'].default_value=.22;p=N.new('ShaderNodeMath');p.operation='POWER';p.inputs[1].default_value=2.2;L.new(w.outputs['Facing'],p.inputs[0])
        k=N.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=lisere;L.new(p.outputs[0],k.inputs[0]);b.inputs['Emission Color'].default_value=(1,1,1,1);L.new(k.outputs[0],b.inputs['Emission Strength'])
    ombre(N,L,b.outputs[0],tuple(v*.975 for v in c[:3])+(1,),o,loin=loin);MATS[nom]=m;return m
def liquide(nom,cols,trouble,z0,z1):
    """cols : [(hauteur 0..1, couleur)], trouble : 0 = limpide, 1 = lait"""
    m,N,L,b=neuf(nom);o=N['Material Output'];g=N.new('ShaderNodeNewGeometry');s=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],s.inputs[0])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.35;n.inputs['Detail'].default_value=3;n.inputs['Distortion'].default_value=1.5;L.new(g.outputs['Position'],n.inputs['Vector'])
    r=N.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=z0;r.inputs['From Max'].default_value=z1;L.new(s.outputs['Z'],r.inputs[0]);ad=N.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';ad.inputs[1].default_value=.22;L.new(n.outputs[0],ad.inputs[0])
    sb=N.new('ShaderNodeMath');sb.operation='SUBTRACT';sb.inputs[1].default_value=.11;L.new(r.outputs[0],ad.inputs[2]);L.new(ad.outputs[0],sb.inputs[0])
    q=N.new('ShaderNodeValToRGB');e=q.color_ramp.elements;q.color_ramp.interpolation='EASE'
    while len(e)<len(cols):e.new(.5)
    for i,(p,c) in enumerate(cols):e[i].position=p;e[i].color=lin(c)
    L.new(sb.outputs[0],q.inputs[0]);L.new(q.outputs[0],b.inputs['Base Color']);b.inputs['IOR'].default_value=1.33;b.inputs['Roughness'].default_value=.0 if trouble<.2 else .12*trouble
    b.inputs['Transmission Weight'].default_value=1-trouble
    # l'ombre d'une boisson trouble est plus dense
    d=N.new('ShaderNodeMix');d.data_type='RGBA';d.blend_type='MULTIPLY';d.inputs[0].default_value=min(1,.12+trouble*.75);L.new(q.outputs[0],d.inputs[6]);d.inputs[7].default_value=(.42,.36,.34,1);ombre(N,L,b.outputs[0],d.outputs[2],o);return m
def mat(nom,c,ru=.4,coat=0,me=0,sss=0,bump=0,bs=6,var=0,trans=0,sheen=0):
    if nom in MATS:return MATS[nom]
    m,N,L,b=neuf(nom);I=b.inputs;I['Base Color'].default_value=lin(c);I['Roughness'].default_value=ru;I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.06;I['Metallic'].default_value=me;I['Transmission Weight'].default_value=trans;I['Sheen Weight'].default_value=sheen
    if sss:I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=(1,.6,.4);I['Subsurface Scale'].default_value=.35
    if bump or var:
        co=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=bs;n.inputs['Detail'].default_value=5;L.new(co.outputs['Object'],n.inputs['Vector'])
        if bump:u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.06;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],I['Normal'])
        if var:
            r=N.new('ShaderNodeValToRGB');k=lin(c);r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.65;r.color_ramp.elements[0].color=tuple(v*(1-var) for v in k[:3])+(1,);r.color_ramp.elements[1].color=tuple(min(1,v*(1+var)) for v in k[:3])+(1,);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],I['Base Color'])
    MATS[nom]=m;return m
def image(nom,ru=.35,sss=.6,coat=.35,relief=None,trans=.0):
    k='t_'+nom
    if k in MATS:return MATS[k]
    m,N,L,b=neuf(k);i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(TEX+nom+'.png');co=N.new('ShaderNodeTexCoord');L.new(co.outputs['UV'],i.inputs[0]);L.new(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=ru;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.1
    b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.8,.4);b.inputs['Subsurface Scale'].default_value=.3;b.inputs['Transmission Weight'].default_value=trans
    if relief:h=N.new('ShaderNodeTexImage');h.image=bpy.data.images.load(TEX+relief+'.png');h.image.colorspace_settings.name='Non-Color';L.new(co.outputs['UV'],h.inputs[0]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.55;u.inputs['Distance'].default_value=.05;L.new(h.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    if nom in('citron','vert','orange','pample','concombre','menthe'): # le soleil traverse un peu les tranches et les feuilles
        o=N['Material Output'];tl=N.new('ShaderNodeBsdfTranslucent');mx=N.new('ShaderNodeMixShader');mx.inputs[0].default_value=.16 if nom!='menthe' else .12;L.new(i.outputs[0],tl.inputs[0]);L.new(b.outputs[0],mx.inputs[1]);L.new(tl.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o.inputs[0])
    MATS[k]=m;return m
def objet(V,F,m,lisse=True,uv=None,sub=0,bev=0):
    me=bpy.data.meshes.new('o');me.from_pydata(V,[],F);me.update();o=bpy.data.objects.new('o',me);bpy.context.scene.collection.objects.link(o);me.materials.append(m)
    if uv:
        l=me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices:l.data[li].uv=uv[me.loops[li].vertex_index]
    if lisse:
        for p in me.polygons:p.use_smooth=True
    if bev:q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
def lisse_profil(P,n=10):
    """courbe qui passe par les points ; un point (r,z,'v') reste vif"""
    S=[];k=len(P);v=[len(p)>2 for p in P]
    for i in range(k-1):
        a,b=Vector(P[i][:2]),Vector(P[i+1][:2]);p=a if i==0 or v[i] else Vector(P[i-1][:2]);q=b if i+2>=k or v[i+1] else Vector(P[i+2][:2])
        for j in range(n):
            t=j/n;S.append(.5*((2*a)+(b-p)*t+(2*p-5*a+4*b-q)*t*t+(3*a-p-3*b+q)*t**3))
    S.append(Vector(P[-1][:2]));return[(max(0,s.x),s.y) for s in S]
def tour(P,m,n=96,**k):
    V=[];F=[];K=len(P)
    for r,z in P:
        for i in range(n):a=2*PI*i/n;V.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(K-1):
        for i in range(n):q=(i+1)%n;F.append((j*n+i,j*n+q,(j+1)*n+q,(j+1)*n+i))
    o=objet(V,F,m,**k);import bmesh;b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0005);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free()
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(pts,r,m,n=16,uv=False,ferme=True):
    V=[];F=[];U=[];L=0;T=None
    for i,p in enumerate(pts):
        p=Vector(p);d=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(i-1,0)])).normalized();x=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized() if T is None else(T-d*T.dot(d)).normalized();T=x;y=d.cross(x);q=r(i/(len(pts)-1)) if callable(r) else r
        if i:L+=(p-Vector(pts[i-1])).length
        for j in range(n+1):a=2*PI*j/n;V.append(p+(x*math.cos(a)+y*math.sin(a))*q);U.append((j/n,L))
    for i in range(len(pts)-1):
        for j in range(n):a=i*(n+1)+j;F.append((a,a+1,a+n+2,a+n+1))
    if ferme:
        for i,s in((0,1),(len(pts)-1,-1)):F.append(tuple(i*(n+1)+j for j in range(n))[::s])
    return objet(V,F,m,uv=U if uv else None)
def place(o,loc=(0,0,0),rot=(0,0,0),s=1):
    o.matrix_world=Matrix.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@Matrix.Scale(s,4);return o
def groupe(L,loc=(0,0,0),rot=(0,0,0),s=1):
    M=Matrix.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@Matrix.Scale(s,4)
    for o in L:o.matrix_world=M@o.matrix_world
    return L
# ------------------------------------------------ les verres : (dehors du centre du pied au bord, dedans du bord au fond)
VERRES={
 'long':dict(d=[(0,0),(3.1,0,'v'),(3.35,.25),(3.42,1.2),(3.7,15.3)],i=[(3.52,15.35),(3.24,1.6),(2.9,1.15),(0,1.05)],h=15.3,r=3.7),
 'court':dict(d=[(0,0),(3.7,0,'v'),(4.05,.35),(4.15,1.4),(4.35,9.2)],i=[(4.14,9.25),(3.9,2.),(3.5,1.55),(0,1.45)],h=9.2,r=4.35),
 'coupe':dict(d=[(0,0),(3.5,0,'v'),(3.55,.14),(1.2,.42),(.5,1.1),(.44,3.5),(.48,7.6),(1.2,8.35),(3.9,9.9),(5.1,12.2),(5.2,13.4)],i=[(5.08,13.42),(4.97,12.2),(3.8,10.05),(1.4,8.75),(0,8.5)],h=13.4,r=5.2),
 'martini':dict(d=[(0,0),(3.6,0,'v'),(3.65,.14),(1.1,.42),(.5,1.1),(.44,4),(.48,8.3),(.75,8.9),(5.5,14.6)],i=[(5.4,14.66),(.7,9.25),(0,9.0)],h=14.6,r=5.5),
 'flute':dict(d=[(0,0),(3.1,0,'v'),(3.15,.14),(1.1,.4),(.48,1.1),(.42,3.8),(.48,6.2),(1.3,7.6),(2.45,11.5),(2.6,15.5),(2.35,20.6)],i=[(2.26,20.62),(2.5,15.5),(2.34,11.5),(1.18,7.9),(0,6.8)],h=20.6,r=2.6),
 'ballon':dict(d=[(0,0),(3.7,0,'v'),(3.75,.14),(1.2,.42),(.5,1.1),(.44,4),(.5,7.2),(1.6,7.9),(4.5,10.6),(5.0,13.4),(4.1,17.4)],i=[(3.99,17.42),(4.87,13.4),(4.37,10.75),(1.6,8.25),(0,7.85)],h=17.4,r=5.),
 'tulipe':dict(d=[(0,0),(3.3,0,'v'),(3.35,.2),(1.5,.6),(.75,1.5),(.9,2.5),(2.6,3.9),(3.5,6.8),(3.0,10.5),(3.25,14.),(3.95,17.8)],i=[(3.8,17.85),(3.1,14.),(2.84,10.5),(3.33,6.8),(2.45,4.2),(0,3.2)],h=17.8,r=3.95),
 'chaud':dict(d=[(0,0),(3.,0,'v'),(3.2,.2),(3.35,1.),(3.75,4.),(3.95,9.6)],i=[(3.72,9.65),(3.5,4.),(3.05,1.5),(2.6,1.05),(0,.95)],h=9.6,r=3.95),
}
def coupeR(prof,z):
    """rayon intérieur à la hauteur z"""
    for(a,b),(c,d) in zip(prof,prof[1:]):
        if min(b,d)<=z<=max(b,d) and abs(b-d)>1e-6:return a+(c-a)*(z-b)/(d-b)
    return 0
def cadre_glacons(kind,ri,z0,z1,fond):
    L=[];m=verre('glace',(.97,.99,1,1),1.22,.02,loin=7 if kind=='pilee' else 10)
    def bloc(s,x,y,z,rot):
        V=[(a*s/2,b*s/2,c*s/2) for a in(-1,1) for b in(-1,1) for c in(-1,1)];V=[Vector(v)*(1+R.uniform(-.06,.06)) for v in V];F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];o=objet(V,F,m,bev=s*.1)
        q=o.modifiers.new('d','SUBSURF');q.subdivision_type='SIMPLE';q.levels=q.render_levels=3;t=bpy.data.textures.new('g','CLOUDS');t.noise_scale=s*.5;d=o.modifiers.new('e','DISPLACE');d.texture=t;d.strength=s*.06;d.mid_level=.5;place(o,(x,y,z),rot);L.append(o)
        # le cœur blanc du glaçon
        c=bpy.data.objects.new('c',None)
    if kind=='gros':bloc(ri*1.18,.1,-.1,z0+ri*.62+.1,(4,3,28))
    elif kind=='cubes':
        s=2.5;z=z0+s*.55;i=0
        while z<z1+.7:
            r=coupeR(fond,min(z,z1));e=max(0,r-s*.78)
            if r>3.6:
                for j in range(2):a=i*1.9+j*PI;bloc(s,math.cos(a)*min(e+.55,r-s*.62),math.sin(a)*min(e+.55,r-s*.62),z+R.uniform(-.2,.2),(R.uniform(-18,18),R.uniform(-18,18),R.uniform(0,90)))
            elif r>s*.62:a=i*2.4;bloc(min(s,r*1.12),math.cos(a)*e,math.sin(a)*e,z,(R.uniform(-22,22),R.uniform(-22,22),R.uniform(0,90)))
            z+=s*.93;i+=1
    elif kind=='pilee':
        n=0
        for _ in range(4000):
            z=R.uniform(z0+.3,z1+.75);r=coupeR(fond,min(z,z1+.2))-.5
            if r<=0:continue
            a=R.uniform(0,2*PI);q=r*math.sqrt(R.random())
            if z>z1:q*=.93
            p=Vector((q*math.cos(a),q*math.sin(a),z))
            if any((p-Vector(o.location)).length<.78 for o in L):continue
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=R.uniform(.38,.56));o=bpy.context.object
            for v in o.data.vertices:v.co*=R.uniform(.78,1.1)
            for f in o.data.polygons:f.use_smooth=R.random()<.5
            o.data.materials.append(m);o.location=p;o.scale=(1,R.uniform(.7,1),R.uniform(.7,1));L.append(o);n+=1
            if n>230:break
    return L
# ------------------------------------------------ les garnitures
def disque(nom,r=2.6,ep=.42,zeste='#f2c21a',part=1.,sss=.6):
    """une rondelle (part=1) ou une demi-rondelle (part=.5), debout face à l'axe y"""
    n=72;V=[];F=[];U=[];K=int(n*part);ferme=part>=1;c=[(0,-ep/2),(0,ep/2)]
    for s in(-1,1):
        V.append((0,s*ep/2,0));U.append((.5,.5))
        for j,q in enumerate((.5,.93,1.)):
            for i in range(K+(0 if ferme else 1)):a=2*PI*i/n;y=s*ep/2*(1 if j<2 else .72);V.append((r*q*math.cos(a),y,r*q*math.sin(a)));U.append((.5+.5*q*.955*math.cos(a),.5+.5*q*.955*math.sin(a)))
    W=K if ferme else K+1;B=1+3*W
    for b,s in((0,0),(B,1)):
        for i in range(K):
            q=(i+1)%W;f=(b,b+1+i,b+1+q);F.append(f if s==0 else f[::-1])
            for j in range(2):f=(b+1+j*W+i,b+1+(j+1)*W+i,b+1+(j+1)*W+q,b+1+j*W+q);F.append(f if s==0 else f[::-1])
    for i in range(K):q=(i+1)%W;F.append((1+2*W+i,B+1+2*W+i,B+1+2*W+q,1+2*W+q))
    if not ferme:F+=[(0,1,1+W,1+2*W,B+1+2*W,B+1+W,B+1,B),(1+K,0,B,B+1+K,B+1+W+K,B+1+2*W+K,1+2*W+K,1+W+K)]
    m=image(nom);o=objet(V,F,m,uv=U);o.data.materials.append(mat('z_'+nom,zeste,.38,.3,sss=.2,bump=.35,bs=9))
    for p in o.data.polygons:
        if len(p.vertices)==4 and abs(p.normal.y)<.55:p.material_index=1
    import bmesh;b=bmesh.new();b.from_mesh(o.data);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free();return o
ZESTE={'citron':'#f2c21a','vert':'#4f9a2b','orange':'#f08a1c','pample':'#f0a04a','concombre':'#2f5f25'}
def feuille(l=3.,w=1.5,creux=.35,courbe=.5):
    V=[];F=[];U=[];a,b=14,8
    for i in range(a+1):
        t=i/a;la=w*.5*(math.sin(PI*min(1,t*1.02)**.72))**.85*(1+.055*(i%2));
        for j in range(b+1):
            s=j/b*2-1;V.append((s*la,t*l*math.cos(courbe*t*.9),creux*abs(s)**1.5*la-.08*math.cos(j*PI)*la*.4-courbe*t*t*l*.42+.05*math.sin(t*26)*abs(s)*la));U.append((.5+s*.48*min(1,la/(w*.5)+.1),.03+t*.94))
    for i in range(a):
        for j in range(b):k=i*(b+1)+j;F.append((k,k+1,k+b+2,k+b+1))
    o=objet(V,F,image('menthe',.42,.15,.15,'menthe_h'),uv=U,sub=1);q=o.modifiers.new('e','SOLIDIFY');q.thickness=.035;return o
def menthe(n=5,s=1.):
    """un bouquet : des paires de feuilles croisées, la plus petite en haut"""
    L=[];z=0
    for i in range(n):
        k=1-.15*i
        for j in range(2):
            o=feuille(3.1*k,1.75*k,.42,.55-.1*i);o.matrix_world=Matrix.Translation((0,0,z))@Matrix.Rotation(math.radians(90*i+180*j+R.uniform(-14,14)),4,'Z')@Matrix.Translation((0,.12,0))@Matrix.Rotation(math.radians(18+15*i+R.uniform(-6,6)),4,'X');L.append(o)
        z+=.62*k
    L.append(tube([(0,0,-4),(.05,0,-1),(0,0,z)],.1,mat('tige','#5c8f3c',.5)));return groupe(L,s=s)
def cerise(r=.95,c='#8e0d1e',queue=True):
    m=mat('cerise'+c,c,.12,1,sss=.12);bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=r);o=bpy.context.object
    for v in o.data.vertices:
        d=math.hypot(v.co.x,v.co.y)/r
        if v.co.z>0:v.co.z-=r*.28*math.exp(-(d/.28)**2)
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);L=[o]
    if queue:L.append(tube([(0,0,r*.68),(.1,.05,r*1.5),(.45,.1,r*2.6),(1.1,.15,r*3.6)],lambda t:.07+.05*(t>.94),mat('queue','#6b7a2c',.5)))
    return L
def boule(r,m,loc,ech=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=r,location=loc);o=bpy.context.object;o.scale=ech
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);bpy.context.view_layer.update();return o
def pique(a,b):return tube([a,b],.085,mat('inox','#d8d4cc',.18,me=1))
def paille(c='#d3322b',l=20,r=.36):
    k='paille'+c
    if k not in MATS:
        m,N,L,b=neuf(k);co=N.new('ShaderNodeTexCoord');s=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['UV'],s.inputs[0]);a=N.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=.38;L.new(s.outputs[1],a.inputs[0]);L.new(s.outputs[0],a.inputs[2]);f=N.new('ShaderNodeMath');f.operation='FRACT';L.new(a.outputs[0],f.inputs[0]);g=N.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=.5;L.new(f.outputs[0],g.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';L.new(g.outputs[0],x.inputs[0]);x.inputs[6].default_value=lin('#fbf6ec');x.inputs[7].default_value=lin(c);L.new(x.outputs[2],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6;MATS[k]=m
    o=tube([(0,0,i*l/24) for i in range(25)],r,MATS[k],28,True,False);q=o.modifiers.new('e','SOLIDIFY');q.thickness=.05;return o
def cannelle(l=9):
    m=mat('cannelle','#8a4a22',.75,bump=.6,bs=5,var=.28);V=[];F=[];n=60;K=10
    for i in range(K+1):
        for j in range(n):
            t=j/(n-1);s=1 if t<.5 else -1;u=abs(t-.5)*2;a=PI*2.1*(1-u)*1. ;r=.16+.34*u;cx=.42*s;A=(PI if s>0 else 0)+s*a+(PI if s>0 else 0);V.append((cx+r*math.cos(A)*(1),r*math.sin(A)+.0,(i/K-.5)*l))
    for i in range(K):
        for j in range(n-1):k=i*n+j;F.append((k,k+1,k+n+1,k+n))
    o=objet(V,F,m);q=o.modifiers.new('e','SOLIDIFY');q.thickness=.09;return o
def badiane(r=1.5):
    L=[];m=mat('badiane','#7a3d1c',.6,bump=.5,bs=6,var=.3);g=mat('graine','#5a2408',.12,1)
    for i in range(8):
        a=2*PI*i/8+R.uniform(-.06,.06);k=R.uniform(.88,1.05);V=[];F=[];n=9
        for j in range(n+1):
            t=j/n;w=.3*math.sin(PI*min(1,t*.96+.04))**.7;h=.34*math.sin(PI*min(1,t+.05))**.6;x=(.12+t*1.)*r*k
            V+=[(x,-w*.35,h),(x,-w,h*.45),(x,0,-h*.35),(x,w,h*.45),(x,w*.35,h),(x,0,h*.25)]
        for j in range(n):
            for q in range(6):b=j*6+q;c=j*6+(q+1)%6;F.append((b,c,c+6,b+6))
        o=objet(V,F,m,sub=1);o.matrix_world=Matrix.Rotation(a,4,'Z');L.append(o);s=boule(.17,g,(0,0,0),(1.5,.7,1));s.matrix_world=Matrix.Rotation(a,4,'Z')@Matrix.Translation((r*.62,0,.2))@Matrix.Diagonal((1.5,.6,.9,1));L.append(s)
    return L
def chantilly(r,z,h=4.2):
    """un tourbillon de crème, sorti d'une douille en étoile"""
    m=mat('creme','#fff8ec',.45,sss=.5);n=520;V=[];F=[];k=36;P=[]
    for i in range(n):
        t=i/(n-1);a=2*PI*4.1*t;q=(1-t)**.85;e=r*.62*q;P.append((Vector((e*math.cos(a),e*math.sin(a),z+h*(t**.9)*.8+.35)),r*.46*(1-t)**.7+.05,a))
    for i,(p,q,a) in enumerate(P):
        d=(P[min(i+1,n-1)][0]-P[max(i-1,0)][0]).normalized();x=Vector((math.cos(a),math.sin(a),0));x=(x-d*x.dot(d)).normalized();y=d.cross(x)
        for j in range(k):b=2*PI*j/k;s=q*(1+.17*math.cos(6*b+i*.045));V.append(p+(x*math.cos(b)+y*math.sin(b))*s)
    for i in range(n-1):
        for j in range(k):q=(j+1)%k;F.append((i*k+j,i*k+q,(i+1)*k+q,(i+1)*k+j))
    F.append(tuple(range(k)));F.append(tuple((n-1)*k+j for j in range(k))[::-1]);return objet(V,F,m)
def grain(loc,rot):
    m=mat('cafe','#2c1409',.3,.4,bump=.2,bs=8);bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=24,radius=.55);o=bpy.context.object
    for v in o.data.vertices:
        v.co.x*=1.35;v.co.z*=.62
        if v.co.z>0:v.co.z-=.2*math.exp(-((v.co.y+.05*math.sin(v.co.x*4))/.07)**2)
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);return place(o,loc,rot)
def ananas(r=3.4,ep=.9,rot=0):
    n=14;V=[];U=[];F=[];A=math.radians(64)
    for s in(-1,1):
        V.append((0,s*ep/2,-.0));U.append((.5,.5))
        for i in range(n+1):a=PI/2-A/2+A*i/n;V.append((r*math.cos(a),s*ep/2,r*math.sin(a)));U.append((.5+.48*math.cos(a),.5+.48*math.sin(a)))
    B=n+2
    for i in range(n):F+=[(0,1+i,2+i),(B,B+2+i,B+1+i),(1+i,B+1+i,B+2+i,2+i)]
    F+=[(0,B,B+1,1),(B,0,1+n,B+1+n)];o=objet(V,F,image('ananas',.3,.7,.3),lisse=False,uv=U,bev=.06);L=[o];e=mat('ecorce','#a8782c',.7,bump=.9,bs=2.4,var=.35)
    for i in range(6):
        a=PI/2-A/2+A*(i+.5)/6;b=boule(.36,e,(0,0,0));b.matrix_world=Matrix.Translation(((r+.08)*math.cos(a),0,(r+.08)*math.sin(a)))@Matrix.Diagonal((.95,ep*1.35,.95,1));L.append(b)
    return L
def palmes(n=6,l=6.5):
    L=[];m=mat('palme','#4c8a3a',.45,.2,var=.25,bs=1.2)
    for i in range(n):
        V=[];F=[];K=14;k=l*R.uniform(.72,1.05)
        for j in range(K+1):t=j/K;w=.55*(1-t)**.8*(.5+t*1.1 if t<.5 else 1.05)+.01;V+=[(-w,0,t*k),(0,.22*w,t*k),(w,0,t*k)]
        for j in range(K):b=j*3;F+=[(b,b+1,b+4,b+3),(b+1,b+2,b+5,b+4)]
        o=objet(V,F,m,sub=1);
        for v in o.data.vertices:v.co.y-=.028*v.co.z**2
        o.modifiers.new('e','SOLIDIFY').thickness=.05;o.matrix_world=Matrix.Rotation(math.radians(360/n*i+R.uniform(-15,15)),4,'Z')@Matrix.Rotation(math.radians(10+7*(i%2)),4,'X');L.append(o)
    return L
def romarin(l=9):
    L=[tube([(0,0,0),(.1,0,l*.5),(.35,0,l)],.09,mat('tige2','#7a6a3c',.7))];m=mat('romarin','#4b7350',.5,var=.25,bs=3);V=[];F=[]
    for i in range(110):
        t=.12+.88*i/110;z=t*l;a=i*2.4;k=R.uniform(.9,1.35)*(1.1-.55*t);d=Vector((math.cos(a),math.sin(a),.95+t)).normalized();o=Vector((.35*t*t,0,z));s=d.cross(Vector((0,0,1))).normalized()*.085;b=len(V);u=d.cross(s).normalized()*.035;V+=[o-s*.6,o+u,o+s*.6,o+d*k*.6-s,o+d*k*.6+u*1.6,o+d*k*.6+s,o+d*k];F+=[(b,b+1,b+4,b+3),(b+1,b+2,b+5,b+4),(b+3,b+4,b+6),(b+4,b+5,b+6)]
    L.append(objet(V,F,m));return L
def givre(r,z,c='#ffffff',ep=.2,n=2600):
    m=verre('sel'+c,lin(c)[:3]+(1,),1.35,.35) if c=='#ffffff' else mat('sucre'+c,c,.35,sss=.3);V=[];F=[]
    for _ in range(n):
        a=R.uniform(0,2*PI);b=R.uniform(-.4,PI+.4);q=ep*R.uniform(.7,1.15);p=Vector(((r+q*math.cos(b))*math.cos(a),(r+q*math.cos(b))*math.sin(a),z+q*math.sin(b)-abs(R.gauss(0,.18))*(b<.6)));s=R.uniform(.05,.105);E=Euler((R.uniform(0,3),R.uniform(0,3),0)).to_matrix();k=len(V);V+=[p+E@Vector((x*s,y*s,w*s)) for x in(-1,1) for y in(-1,1) for w in(-1,1)];F+=[tuple(k+i for i in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    return objet(V,F,m,lisse=False)
def bulles(fond,z0,z1,n,centre=False):
    m=verre('bulle',(1,1,1,1),.76,loin=9);src=[];bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=1);b=bpy.context.object;b.data.materials.append(m)
    for p in b.data.polygons:p.use_smooth=True
    for i in range(n):
        z=z0+(z1-z0-.12)*(1-R.random()**1.4 if i%3 else 1);r=coupeR(fond,z)-.12
        if r<=.1:continue
        a=R.uniform(0,2*PI);q=r*(1 if i%2 else math.sqrt(R.random()));o=bpy.data.objects.new('b',b.data);bpy.context.scene.collection.objects.link(o);o.location=(q*math.cos(a),q*math.sin(a),z);s=R.uniform(.035,.1);o.scale=(s,s,s)
    b.location=(0,0,-50)
def anse(r,z0,z1,m,ep=.42,l=2.6):
    P=[];n=26
    for i in range(n+1):a=-PI/2+PI*i/n;P.append((r-.12+l*math.cos(a)**.75 if math.cos(a)>1e-6 else r-.12,0,(z0+z1)/2+(z1-z0)/2*math.sin(a)))
    return tube(P,ep,m,20)
# ------------------------------------------------ la scène
def scene(k,c):
    global R
    bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear();R=random.Random(c.get('graine',7));S=bpy.context.scene;S.render.engine='CYCLES';Y=S.cycles;Y.device='CPU';Y.samples=ECH;Y.use_adaptive_sampling=True;Y.adaptive_threshold=.018;Y.use_denoising=True;Y.denoiser='OPENIMAGEDENOISE';Y.max_bounces=22;Y.transmission_bounces=20;Y.transparent_max_bounces=40;Y.glossy_bounces=6;Y.diffuse_bounces=3;Y.sample_clamp_indirect=6;Y.caustics_reflective=False;Y.caustics_refractive=True;Y.blur_glossy=.6
    S.render.resolution_x=S.render.resolution_y=TAILLE;S.view_settings.view_transform='Standard';S.view_settings.look='None';S.render.image_settings.file_format='PNG'
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;bg=N['Background']
    # le ciel n'est vu que par les reflets : un grand panneau blanc à gauche, un petit à droite
    tc=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Generated'],sp.inputs[0]);bg.inputs[0].default_value=(1,1,1,1);bg.inputs[1].default_value=.55
    sol=bpy.data.lights.new('s','SUN');sol.energy=3.1;sol.angle=math.radians(1.6);sol.color=(1,.965,.9);so=bpy.data.objects.new('s',sol);S.collection.objects.link(so);so.rotation_euler=Vector((-.62,.78,1.02)).to_track_quat('Z','Y').to_euler()
    for(x,y,z,l,h,e) in((-26,-6,16,10,26,2600),(24,10,18,5,24,1300)):
        a=bpy.data.lights.new('a','AREA');a.shape='RECTANGLE';a.size=l;a.size_y=h;a.energy=e;o=bpy.data.objects.new('a',a);S.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(Vector((x,y,z))-Vector((0,0,8))).to_track_quat('Z','Y').to_euler();o.visible_diffuse=False;o.visible_camera=False
    m,N,L,b=neuf('papier');b.inputs['Base Color'].default_value=lin(c['fond']);b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0;objet([(-400,-400,0),(400,-400,0),(400,400,0),(-400,400,0)],[(0,1,2,3)],m)
    g=VERRES.get(c['verre'],None);nv=c.get('niveau',.86)
    metal=c['verre']=='cuivre';bol=c['verre']=='bol'
    if metal or bol:
        if metal:g=dict(d=[(0,0),(3.4,0,'v'),(3.7,.3),(4.2,2.2),(4.35,5),(4.1,9.4)],i=[(3.98,9.42),(4.22,5),(4.05,2.3),(3.4,.6),(0,.45)],h=9.4,r=4.35);mv=mat('cuivre','#f0a070',.4,me=1,bump=.1,bs=.9)
        else:g=dict(d=[(0,0),(2.8,0,'v'),(3.,.2),(3.9,1.2),(4.35,3.4),(4.45,9.2)],i=[(4.08,9.3),(4.,3.5),(3.4,1.3),(0,.7)],h=9.3,r=4.45);mv=mat('email',c.get('tasse','#f7f2e8'),.16,.8)
    else:mv=verre('verre%s'%c.get('lisere',''),lisere=c.get('lisere',0))
    de,ds=lisse_profil(g['d']),lisse_profil(g['i']);rb=g['i'][0][0];ro,ri_=de[-1][0],ds[0][0];hh=g['h'];e=(ro-ri_)/2
    bord=[(coupeR(de,hh-.9) or ro,hh-.9),(coupeR(de,hh-.3) or ro,hh-.3)]+[(ro-e+e*math.cos(t),hh-e+e*math.sin(t)+.0) for t in[i*PI/8 for i in range(9)]]+[(coupeR(ds,hh-.3) or ri_,hh-.3),(coupeR(ds,hh-.9) or ri_,hh-.9)]
    de=[p for p in de if p[1]<hh-1.]+bord;ds=[p for p in ds if p[1]<hh-1.];tour(de+ds,mv)
    if c['verre'] in('chaud','cuivre','bol'):anse(g['r']-.35 if c['verre']=='chaud' else g['r']-.2,1.9,7.7,mv,.4 if metal else .46)
    zf=ds[-1][1];zh=zf+(g['h']-zf)*nv
    P=[(r+.02,z) for r,z in ds if z<zh];P=[(coupeR(ds,zh)+.02,zh)]+P;P[-1]=(0,P[-1][1]-.02);P=[(0,zh)]+P;lq=liquide('liq',c['liquide'],c.get('trouble',0),zf,zh);tour(P,lq)
    if c.get('glace'):cadre_glacons(c['glace'],rb,zf,zh,ds)
    if c.get('bulles'):bulles(ds,zf+.1,zh,c['bulles'])
    ri=coupeR(ds,zh);h=g['h'];rh=g['i'][0][0]
    if c.get('mousse'):q=c['mousse'];e=q.get('ep',.8);PP=[(r+.03,z) for r,z in ds if zh-.02<z<zh+e];tour([(0,zh+e),(coupeR(ds,zh+e)-.12,zh+e+.03),(coupeR(ds,zh+e)+.02,zh+e-.08)]+PP+[(ri+.03,zh-.02),(0,zh-.02)],mat('mousse',q.get('c','#f0dcb8'),.7,sss=.5,bump=.18,bs=5));zh+=e
    for q in c.get('garni',[]):
        t,a=q[0],q[1] if len(q)>1 else {}
        if t=='rondelle': # à cheval sur le bord
            n=a.get('n','citron');r=a.get('r',2.9);an=a.get('a',35);o=disque(n,r,.42,ZESTE[n]);o.matrix_world=Matrix.Rotation(math.radians(an),4,'Z')@Matrix.Translation((rh+.1,0,h+r*.36))@Matrix.Rotation(math.radians(a.get('t',6)),4,'Y')@Matrix.Rotation(math.radians(a.get('v',12)),4,'Z')
        elif t=='dedans': # contre la paroi, dans le verre
            n=a.get('n','citron');r=a.get('r',2.4);o=disque(n,r,.34,ZESTE[n],a.get('part',1.));z=a.get('z',.55)*(zh-zf)+zf;d=coupeR(ds,z)-.55;an=math.radians(a.get('a',-90));o.matrix_world=Matrix.Translation((d*math.cos(an)*a.get('d',.8),d*math.sin(an)*a.get('d',.8),z))@Matrix.Rotation(an+PI/2,4,'Z')@Matrix.Rotation(math.radians(a.get('t',8)),4,'X')@Matrix.Rotation(math.radians(a.get('v',20)),4,'Y')
        elif t=='flotte':
            n=a.get('n','citron');r=a.get('r',2.2);o=disque(n,r,.34,ZESTE[n]);o.matrix_world=Matrix.Translation((a.get('x',.4),a.get('y',-.6),zh+a.get('z',.12)))@Matrix.Rotation(math.radians(a.get('t',84)),4,'X')@Matrix.Rotation(math.radians(a.get('v',10)),4,'Y')
        elif t=='menthe':groupe(menthe(a.get('n',4),a.get('s',1.)),(a.get('x',-1.2),a.get('y',.2),h+a.get('z',.5)),(a.get('rx',6),a.get('ry',-16),a.get('rz',20)))
        elif t=='feuille':
            for i in range(a.get('n',5)):z=zf+(zh-zf)*R.uniform(.12,.9);an=R.uniform(-2.7,-.4);d=coupeR(ds,z)-.45;o=feuille(2.2,1.25,.3,.4);o.matrix_world=Matrix.Translation((d*math.cos(an),d*math.sin(an),z))@Matrix.Rotation(an-PI/2,4,'Z')@Matrix.Rotation(math.radians(80+R.uniform(-15,15)),4,'X')@Matrix.Rotation(R.uniform(-1.2,1.2),4,'Z')
        elif t=='cerise':groupe(cerise(),(a.get('x',.8),a.get('y',-1.2),zh+a.get('z',.55)),(a.get('rx',10),a.get('ry',15),a.get('rz',0)))
        elif t=='pique':
            A=Vector((-rh-1.6,-.5,h+1.4)) if not a.get('bas') else Vector((-rh-.8,-.6,h+.5));B=Vector((rh+.5,.4,h+.25));pique(A,B)
            for i,(f,s) in enumerate(a['q']):
                p=A.lerp(B,s)
                if f=='olive':boule(.85,mat('olive','#8d9440',.22,.6,sss=.2,var=.12,bs=2),p,(1.2,1,1))
                elif f=='cerise':groupe(cerise(queue=False),p)
                elif f=='ananas':groupe(ananas(2.6,.9),p-Vector((0,0,1.6)))
                elif f=='framboise':framb(p)
        elif t=='paille':o=paille(a.get('c','#d3322b'),a.get('l',h+6));x,y=a.get('x',1.),a.get('y',.7);b=Vector((-x*1.1,-y*.2,zf+.2));e=Vector((x*(rh-.5)/1.3,y*(rh-.6)/1.3,h));o.matrix_world=Matrix.Translation(b)@(e-b).to_track_quat('Z','Y').to_matrix().to_4x4()
        elif t=='cannelle':o=cannelle(a.get('l',11));place(o,(a.get('x',1.5),a.get('y',.6),h+a.get('z',.2)),(a.get('rx',-12),a.get('ry',26),a.get('rz',20)))
        elif t=='badiane':groupe(badiane(a.get('r',1.35)),(a.get('x',-.6),a.get('y',-1.),zh+a.get('z',.1)),(a.get('rx',8),a.get('ry',-6),0))
        elif t=='creme':chantilly(rh*.93,zh-.35,a.get('h',4.4))
        elif t=='cacao':
            for i in range(170):an=R.uniform(0,2*PI);q=R.random()**.6*rh*.8;z=zh+4.*(1-q/rh)**.8+.5;boule(R.uniform(.03,.08),mat('cacao','#3d1c0c',.8),(q*math.cos(an),q*math.sin(an),z))
        elif t=='grains':
            for x,y,z in((0,.62,0),(.55,-.35,120),(-.55,-.35,240)):grain((x,y,zh+.12),(0,0,z))
        elif t=='ananas':groupe(ananas(a.get('r',4.2),1.),(rh*.86,-.3,h-1.7),(0,14,-24))
        elif t=='palmes':groupe(palmes(a.get('n',5),a.get('l',6.5)),(a.get('x',-1.),a.get('y',1.2),h-1.4),(-8,-14,0))
        elif t=='romarin':groupe(romarin(a.get('l',10)),(a.get('x',-.8),a.get('y',.4),zh-3.2),(a.get('rx',-6),a.get('ry',-13),0))
        elif t=='baies':
            m=mat('baie',a.get('c','#b3121f'),.14,.9,sss=.12)
            for i in range(a.get('n',6)):an=i*2.399;q=(ri-.75)*math.sqrt((i+.4)/a.get('n',6));boule(.6*R.uniform(.88,1.08),m,(q*math.cos(an),q*math.sin(an),zh+.12+.12*(i%2)))
        elif t=='givre':givre(rh+.06,h-.02,a.get('c','#ffffff'))
        elif t=='zeste': # un ruban d'écorce tordu, posé sur le bord
            V=[];F=[];n=60;l=a.get('l',7.)
            for i in range(n+1):t=i/n;an=t*2.3*PI;e=.55*math.sin(PI*min(1,max(.02,t)))**.35;p=Vector(((t-.5)*l*.62,.75*math.cos(an),.75*math.sin(an)-abs(t-.35)*2.2));V+=[p+Vector((-.5*e,0,.12)),p+Vector((.5*e,0,-.12))]
            for i in range(n):b=i*2;F.append((b,b+1,b+3,b+2))
            o=objet(V,F,mat('peau',a.get('c','#f08a1c'),.4,.3,bump=.3,bs=8,sss=.2),sub=1);o.modifiers.new('e','SOLIDIFY').thickness=.12;place(o,(a.get('x',.6),a.get('y',-1.),h+a.get('z',.5)),(0,a.get('ry',18),a.get('rz',-20)))
        elif t=='celeri':
            V=[];F=[];n=14;l=a.get('l',19)
            for i in range(31):
                t=i/30
                for j in range(n):s=j/(n-1)*2-1;w=1.15*(1-.35*t);V.append((s*w,.55*(1-s*s)*w+.05*math.cos(j*3.1),t*l))
            for i in range(30):
                for j in range(n-1):k_=i*n+j;F.append((k_,k_+1,k_+n+1,k_+n))
            o=objet(V,F,mat('celeri','#a9c95e',.35,.2,sss=.4,var=.14,bs=1.5),sub=1);o.modifiers.new('e','SOLIDIFY').thickness=.3;LL=[o]
            for i in range(9):f=feuille(2.5*R.uniform(.7,1.1),1.7,.3,.5);f.matrix_world=Matrix.Translation((R.uniform(-.6,.6),.4,l+R.uniform(-1.2,.6)))@Matrix.Rotation(i*2.4,4,'Z')@Matrix.Rotation(math.radians(R.uniform(25,70)),4,'X');LL.append(f)
            groupe(LL,(a.get('x',.5),a.get('y',.7),zf+.3),(-7,9,10))
        elif t=='ruban': # une longue lame de concombre, enroulée contre le verre
            V=[];F=[];n=90
            for i in range(n+1):t=i/n;z=zf+.6+(zh-zf-1.)*t;an=-2.7+t*2.9*PI;d=coupeR(ds,z)-.42;V+=[(d*math.cos(an),d*math.sin(an),z-.95),(d*math.cos(an),d*math.sin(an),z),(d*math.cos(an),d*math.sin(an),z+.95)]
            for i in range(n):
                for j in range(2):b=i*3+j;F.append((b,b+1,b+4,b+3))
            o=objet(V,F,mat('lame','#d8ec9a',.3,.2,sss=.2,var=.08,bs=2));o.modifiers.new('e','SOLIDIFY').thickness=.09
        elif t=='framboises':
            for x,y in a['p']:framb(Vector((x,y,zh+.25)))
        elif t=='guimauves':
            m=mat('guimauve','#fff6f2',.6,sss=.6)
            for i in range(a.get('n',9)):an=i*2.4;q=(rh-1.)*math.sqrt((i+.5)/a.get('n',9));tour([(0,.0),(.62,0),(.72,.12),(.72,.95),(.62,1.05),(0,1.05)],m,28).matrix_world=Matrix.Translation((q*math.cos(an),q*math.sin(an),zh-.1+.25*(i%3)))@Euler((R.uniform(-.7,.7),R.uniform(-.7,.7),0)).to_matrix().to_4x4()
    # la photo : longue focale, un peu au-dessus ; le haut et le bas du verre tiennent toujours dans l'image
    co=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',co);S.collection.objects.link(cam);S.camera=cam;co.lens=105;co.sensor_width=36;H=h+c.get('haut',3.2);el=math.radians(c.get('angle',17));cad=max(H*1.36,g['r']*2*2.05)*c.get('zoom',1.);dist=cad*105/36;vise=Vector((c.get('cx',.9),0,H*.5-cad*.03));cam.location=vise+Vector((0,-math.cos(el),math.sin(el)))*dist;cam.rotation_euler=(cam.location-vise).to_track_quat('Z','Y').to_euler();co.clip_end=2000
def framb(p):
    m=mat('framboise','#c81e45',.3,.5,sss=.35)
    for i in range(46):
        t=(i+.5)/46;z=1-2*t;r=math.sqrt(1-z*z);a=i*2.39996;boule(.2,m,p+Vector((r*math.cos(a)*.72,r*math.sin(a)*.72,z*.85)))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cocktails.py'),encoding='utf8').read())
if __name__=='__main__':
    for k,c in COCKTAILS.items():
        if SEUL and k not in SEUL:continue
        if not SEUL and os.path.exists(OUT+k+'.png'):continue
        t=time.time();scene(k,c);bpy.context.scene.render.filepath=OUT+k+'.png';bpy.ops.render.render(write_still=True);print('###',k,round(time.time()-t),'s',flush=True)
