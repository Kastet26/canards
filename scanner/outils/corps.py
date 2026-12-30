"""Le corps en hologramme et la main de la plaque, calculés avec Blender : python corps.py <base.obj> <sortie> [corps] [main]    ECH=16
   base.obj : le corps de base de MakeHuman (CC0 depuis septembre 2020), par exemple dans le paquet Python « anny » (anny/data/mpfb2/3dobjs/base.obj) ; on n'en garde que le groupe « body ».
   Tout est rendu en lumière pure sur du noir : la page l'ajoute à ce qu'il y a dessous."""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy,bmesh
import numpy as np
from mathutils import Vector,Matrix
from kit import*
OBJ,OUT=[os.path.abspath(a) for a in sys.argv[1:3]];QUOI=sys.argv[3:] or['corps','main'];ECH=int(os.environ.get('ECH',16));IMAGES=int(os.environ.get('IMAGES',36));os.makedirs(OUT,exist_ok=True)
def lis():
    V=[];F=[];ok=False
    for l in open(OBJ):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '):ok=l.split()[1]=='body'
        elif ok and l.startswith('f '):F.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    V=np.array(V);u=sorted({i for f in F for i in f});n={a:i for i,a in enumerate(u)};V=V[u];V=np.stack([V[:,0],-V[:,2],V[:,1]],1);V[:,2]-=V[:,2].min();h=V[:,2].max();V*=1.75/h;return V,[[n[i] for i in f] for f in F]
def rayon(nom,c,bord,fond,fil,fc,pas=2.2):
    """une peau de lumière : claire sur les contours, à peine visible de face, avec son maillage"""
    m=bpy.data.materials.new(nom);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.clear();o=N.new('ShaderNodeOutputMaterial');t=N.new('ShaderNodeBsdfTransparent');e=N.new('ShaderNodeEmission');a=N.new('ShaderNodeAddShader');L.new(t.outputs[0],a.inputs[0]);L.new(e.outputs[0],a.inputs[1]);L.new(a.outputs[0],o.inputs[0])
    w=N.new('ShaderNodeLayerWeight');w.inputs[0].default_value=.5;p=N.new('ShaderNodeMath');p.operation='POWER';p.inputs[1].default_value=pas;L.new(w.outputs['Facing'],p.inputs[0]);q=N.new('ShaderNodeMath');q.operation='MULTIPLY_ADD';q.inputs[1].default_value=bord;q.inputs[2].default_value=fond;L.new(p.outputs[0],q.inputs[0])
    f=N.new('ShaderNodeWireframe');f.use_pixel_size=False;f.inputs[0].default_value=fil;g=N.new('ShaderNodeMath');g.operation='MULTIPLY_ADD';g.inputs[1].default_value=fc;L.new(f.outputs[0],g.inputs[0]);L.new(q.outputs[0],g.inputs[2]);L.new(g.outputs[0],e.inputs['Strength']);e.inputs['Color'].default_value=lin(c);return m
def rendu(f,w,h):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=ECH;c.use_denoising=False;c.max_bounces=0;c.transparent_max_bounces=32;s.render.resolution_x=w;s.render.resolution_y=h;s.view_settings.view_transform='Standard';s.view_settings.look='None';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.film_transparent=False;s.render.filepath=f;bpy.ops.render.render(write_still=True);print('fait',f,flush=True)
V,F=lis();print(V.shape,len(F),V.min(0),V.max(0),flush=True)
if 'corps' in QUOI:
    vide();ciel('#000000',0);o=objet('corps',V.tolist(),F);o.data.materials.append(rayon('r','#ffffff',.80,.018,.0011,.10,2.4))
    for p in o.data.polygons:p.use_smooth=True
    piv=bpy.data.objects.new('p',None);bpy.context.scene.collection.objects.link(piv);o.parent=piv;camera((0,-7,1.02),(0,0,.875),lens=36*7/1.86);bpy.context.scene.camera.data.sensor_fit='VERTICAL';bpy.context.scene.camera.data.sensor_height=36
    for i in range(IMAGES):piv.rotation_euler=(0,0,i/IMAGES*2*PI);rendu(f'{OUT}/corps_{i:02d}.png',400,680)
if 'main' in QUOI:
    vide();ciel('#000000',0);X=V[:,0];w=X.max()-.205;M=V[X>w];c=M.mean(0);U,S,T=np.linalg.svd(M-c,full_matrices=False);doigts,large,norm=T
    if doigts[0]<0:doigts=-doigts
    garde=[f for f in F if all(X[i]>X.max()-.30 for i in f)];o=objet('main',V.tolist(),garde);o.data.materials.append(rayon('r','#ffffff',.85,.03,.0004,.16,2.0))
    for p in o.data.polygons:p.use_smooth=True
    for s,n in((1,'a'),(-1,'b')):
        n_=norm*s;cam=camera((0,0,0),(0,0,1),ortho=.27);y=Vector(doigts).normalized();z=Vector(n_).normalized();x=y.cross(z).normalized();m=Matrix((x,y,z)).transposed().to_4x4();cc=Vector(c)-y*.012;cam.matrix_world=Matrix.Translation(cc+z*1.5)@m;rendu(f'{OUT}/main_{n}.png',900,900)
