"""Atelier commun des mondes de la hotte : maillages numpy, matières, rendu Cycles par lumière séparée.
   Repère : X à droite, Y vers le fond, Z vers le haut ; l'oeil est à l'origine, comme dans la page (scène de monde.js : x, -z, -y).
   Le cadre couvre d.x/d.y de -.42 à .42 et -d.z/d.y de -.20 à .42 : la page lit donc l'image directement avec la direction du regard."""
import sys,math,time,os
import numpy as np
import bpy
from mathutils import Vector,Matrix
X0,X1,Y0,Y1=-.42,.42,-.20,.42
T0=time.time()
def dit(*a):print(f'[{time.time()-T0:6.1f}]',*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;COL=S.collection
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
def camera(larg):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);COL.objects.link(o);S.camera=o;o.rotation_euler=(math.pi/2,0,0)
    w,h=X1-X0,Y1-Y0;c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.lens=36/w;c.shift_x=((X0+X1)/2)/w;c.shift_y=-((Y0+Y1)/2)/w;c.clip_start=.05;c.clip_end=500
    S.render.resolution_x=larg;S.render.resolution_y=round(larg*h/w);S.render.resolution_percentage=100
# ---------- bruit : perlin 3D vectorisé
_rg=np.random.default_rng(11);_P=np.tile(_rg.permutation(256),3);_G=_rg.normal(size=(256,3));_G/=np.linalg.norm(_G,axis=1,keepdims=True)
def perlin(x,y,z):
    x,y,z=np.broadcast_arrays(*(np.asarray(v,float) for v in(x,y,z)));xi,yi,zi=(np.floor(v).astype(int) for v in(x,y,z));xf,yf,zf=x-xi,y-yi,z-zi;f=lambda t:t*t*t*(t*(t*6-15)+10);u,v,w=f(xf),f(yf),f(zf);r=0
    for i in(0,1):
        for j in(0,1):
            for k in(0,1):
                g=_G[_P[_P[_P[(xi+i)&255]+((yi+j)&255)]+((zi+k)&255)]];d=g[...,0]*(xf-i)+g[...,1]*(yf-j)+g[...,2]*(zf-k);r=r+d*(u if i else 1-u)*(v if j else 1-v)*(w if k else 1-w)
    return r*1.6
def fbm(x,y,z,n=5,g=.5,l=2.03):
    a,s=1.,0.
    for i in range(n):s=s+a*perlin(x+i*7.3,y+i*3.1,z-i*5.7);a*=g;x,y,z=x*l,y*l,z*l
    return s
def cretes(x,y,z,n=5,g=.5,l=2.1):
    a,s,p=1.,0.,1.
    for i in range(n):v=1-np.abs(perlin(x+i*9.1,y-i*4.3,z+i*2.7));v=v*v;s=s+a*v*p;p=np.clip(v*1.4,0,1);a*=g;x,y,z=x*l,y*l,z*l
    return s
# ---------- maillages
def maille(nom,V,F,mat=None,lisse=True,att=None):
    V=np.asarray(V,np.float32);F=np.asarray(F);me=bpy.data.meshes.new(nom);me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());k=F.shape[1];me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32));me.polygons.add(len(F));me.polygons.foreach_set('loop_start',(np.arange(len(F))*k).astype(np.int32));me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',np.full(len(F),lisse))
    for n,v in(att or{}).items():a=me.attributes.new(n,'FLOAT','POINT');a.data.foreach_set('value',np.asarray(v,np.float32).ravel())
    o=bpy.data.objects.new(nom,me);COL.objects.link(o)
    if mat:me.materials.append(mat)
    return o
def faces(n,m,boucle=False):
    i=np.arange(n*m).reshape(n,m)
    if boucle:i=np.concatenate([i,i[:,:1]],1)
    return np.stack([i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel()],1)
def nappe(nom,P,mat,boucle=False,att=None):
    """P : tableau n x m x 3"""
    n,m=P.shape[:2];return maille(nom,P.reshape(-1,3),faces(n,m,boucle),mat,att=att)
def tube(nom,C,R,mat,n=12,dep=None,att=None):
    """un tube le long de la ligne C (k x 3), rayon R (k)"""
    C=np.asarray(C,float);R=np.broadcast_to(np.asarray(R,float),(len(C),));T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;a=np.array([0,0,1.]) if abs(T[0,2])<.9 else np.array([1.,0,0]);U=np.zeros_like(T);u=np.cross(T[0],a);u/=np.linalg.norm(u)
    for i in range(len(C)):u=u-T[i]*(u@T[i]);u/=np.linalg.norm(u)+1e-9;U[i]=u
    W=np.cross(T,U);t=np.linspace(0,2*np.pi,n,endpoint=False);d=np.cos(t)[None,:,None]*U[:,None]+np.sin(t)[None,:,None]*W[:,None];P=C[:,None]+d*R[:,None,None]
    if dep is not None:P=P+d*dep(P,t,np.linspace(0,1,len(C)))[...,None]
    return nappe(nom,P,mat,True,att)
def reunit(L,nom):
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();L[0].name=nom;return L[0]
def copie(o,M):
    c=o.copy();COL.objects.link(c);c.matrix_world=M;return c
def pose(x,y,z,rz=0,e=1,rx=0,ry=0):return Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Diagonal((e,e,e,1) if np.isscalar(e) else(*e,1))
# ---------- matières
class M:
    def __init__(s,nom,rough=.8,spec=.4,col=(.2,.2,.2)):
        s.m=bpy.data.materials.new(nom);s.m.use_nodes=True;s.N=s.m.node_tree.nodes;s.L=s.m.node_tree.links;s.b=next(n for n in s.N if n.type=='BSDF_PRINCIPLED');s.b.inputs['Roughness'].default_value=rough;s.b.inputs['Specular IOR Level'].default_value=spec;s.b.inputs['Base Color'].default_value=(*col,1);g=s.N.new('ShaderNodeNewGeometry');s.pos=g.outputs['Position'];s.nor=g.outputs['Normal'];n=s.N.new('ShaderNodeSeparateXYZ');s.L.new(s.nor,n.inputs[0]);s.nz=n.outputs[2];t=s.N.new('ShaderNodeTexCoord');s.obj=t.outputs['Object']
    def e(s,k,v):
        i=s.b.inputs[k]
        if hasattr(v,'is_output'):s.L.new(v,i)
        else:i.default_value=v
        return s
    def bruit(s,sc,det=8,vec=None,rug=.6,dis=0):
        n=s.N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rug;n.inputs['Distortion'].default_value=dis;s.L.new(vec or s.pos,n.inputs['Vector']);return n.outputs[0]
    def voro(s,sc,vec=None,mode='F1'):
        n=s.N.new('ShaderNodeTexVoronoi');n.feature=mode;n.inputs['Scale'].default_value=sc;s.L.new(vec or s.pos,n.inputs['Vector']);return n.outputs['Distance']
    def etire(s,x,y,z,vec=None):
        n=s.N.new('ShaderNodeVectorMath');n.operation='MULTIPLY';s.L.new(vec or s.pos,n.inputs[0]);n.inputs[1].default_value=(x,y,z);return n.outputs[0]
    def rampe(s,v,*st):
        r=s.N.new('ShaderNodeValToRGB');e=r.color_ramp.elements
        while len(e)<len(st):e.new(.5)
        for q,(p,c) in zip(e,st):q.position=p;q.color=(*c,1) if not np.isscalar(c) else (c,c,c,1)
        s.L.new(v,r.inputs[0]);return r.outputs[0]
    def math(s,op,a,b=0,c=0,clamp=False):
        n=s.N.new('ShaderNodeMath');n.operation=op;n.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if hasattr(v,'is_output'):s.L.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v
        return n.outputs[0]
    def melange(s,f,a,b,mode='MIX'):
        n=s.N.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=mode
        for i,v in((0,f),(6,a),(7,b)):
            if hasattr(v,'is_output'):s.L.new(v,n.inputs[i])
            else:n.inputs[i].default_value=v if i==0 else(*v,1)
        return n.outputs[2]
    def att(s,nom):n=s.N.new('ShaderNodeAttribute');n.attribute_name=nom;return n.outputs['Fac']
    def hasard(s):n=s.N.new('ShaderNodeObjectInfo');return n.outputs['Random']
    def bosse(s,h,force=.5,dist=.05):
        n=s.N.new('ShaderNodeBump');n.inputs['Strength'].default_value=force;n.inputs['Distance'].default_value=dist;s.L.new(h,n.inputs['Height']);s.L.new(n.outputs[0],s.b.inputs['Normal']);return s
def lueur(nom,col,f):
    m=bpy.data.materials.new(nom);m.use_nodes=True;N=m.node_tree.nodes;N.clear();e=N.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=f;o=N.new('ShaderNodeOutputMaterial');m.node_tree.links.new(e.outputs[0],o.inputs[0]);return m
def lampe(genre,nom,pos,vers,col,f,taille=1,angle=.05,spot=None):
    l=bpy.data.lights.new(nom,genre);l.color=col;l.energy=f
    if genre=='SUN':l.angle=angle
    elif genre=='AREA':l.size=taille
    else:l.shadow_soft_size=taille
    if spot:l.spot_size=spot;l.spot_blend=.6
    o=bpy.data.objects.new(nom,l);COL.objects.link(o);o.location=pos;o.rotation_euler=(Vector(vers)-Vector(pos)).to_track_quat('-Z','Y').to_euler();return o
def ciel(col,f):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=f;return b
# ---------- rendu
def lit(f):
    i=bpy.data.images.load(f,check_existing=False);i.colorspace_settings.name='Non-Color';w,h=i.size;a=np.empty(w*h*4,np.float32);i.pixels.foreach_get(a);bpy.data.images.remove(i);return a.reshape(h,w,4)[::-1]
def rend(f,larg,spp,reb=5):
    camera(larg) if not S.camera else None
    S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=spp;C.use_adaptive_sampling=True;C.adaptive_threshold=.02;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=reb;C.diffuse_bounces=min(4,reb);C.glossy_bounces=2;C.transmission_bounces=2;C.transparent_max_bounces=12;C.caustics_reflective=C.caustics_refractive=False;C.sample_clamp_indirect=6;S.render.threads_mode='FIXED';S.render.threads=int(os.environ.get('FILS','4'));S.render.use_persistent_data=True
    S.view_settings.view_transform='Raw' if 'Raw' in[v.identifier for v in type(S.view_settings).bl_rna.properties['view_transform'].enum_items] else 'Standard'
    S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGBA';S.render.image_settings.color_depth='16';S.render.film_transparent=True;S.render.filepath=f;bpy.ops.render.render(write_still=True);a=lit(f);dit('rendu',f,a.shape,'moyenne',a[...,:3].mean((0,1)).round(4));return a
def disparite(f,larg):
    """1/profondeur (dans le sens Y), lissée par l'antialiasing"""
    m=bpy.data.materials.new('prof');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();g=N.new('ShaderNodeNewGeometry');x=N.new('ShaderNodeSeparateXYZ');d=N.new('ShaderNodeMath');d.operation='DIVIDE';d.inputs[0].default_value=1;e=N.new('ShaderNodeEmission');o=N.new('ShaderNodeOutputMaterial');L.new(g.outputs['Position'],x.inputs[0]);L.new(x.outputs[1],d.inputs[1]);L.new(d.outputs[0],e.inputs[0]);L.new(e.outputs[0],o.inputs[0])
    vl=bpy.context.view_layer;vl.material_override=m;C=S.cycles;dn=C.use_denoising;C.use_denoising=False;sp=C.samples;C.samples=8;S.render.filepath=f;w=S.world;S.world=None;bpy.ops.render.render(write_still=True);S.world=w;vl.material_override=None;C.use_denoising=dn;C.samples=sp;return lit(f)[...,0]
