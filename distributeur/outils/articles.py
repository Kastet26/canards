"""Les douze articles du distributeur, modelés et calculés avec Blender (pip install bpy).
   python articles.py <étiquettes> <sortie> [chute] [grand] [clé…]     ECH=48 (échantillons)
   Unité : le décimètre environ. Un article tient dans 1,9 de large et 1,75 de haut, posé en z = 0, sa face vers -y.
     chute : cinq poses, de debout à renversé vers l'avant (les images de la chute)      grand : la photo de trois quarts, pour le ticket"""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy,bmesh
from mathutils import Vector,Matrix,noise
from kit import*
import kit
ETI,OUT=[os.path.abspath(a) for a in sys.argv[1:3]];ARG=sys.argv[3:];ECH=int(os.environ.get('ECH',48))
def neuf(nom,ru=.4,coat=0,me=0):
    m=bpy.data.materials.new(nom);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=ru;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05;b.inputs['Metallic'].default_value=me;return m,t.nodes,t.links,b
def eti(k,ru=.35,coat=.5,me=0,givre=0,froisse=0):
    m,N,L,b=neuf('e_'+k,ru,coat,me);i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(ETI+'/'+k+'.png');i.extension='EXTEND';co=N.new('ShaderNodeTexCoord');L.new(co.outputs['UV'],i.inputs[0]);s=i.outputs[0]
    if givre:
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.6;n.inputs['Detail'].default_value=12;n.inputs['Roughness'].default_value=.72;L.new(co.outputs['Object'],n.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.5;r.inputs[2].default_value=.72;r.inputs[4].default_value=givre;L.new(n.outputs[0],r.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[7].default_value=(.86,.95,1,1);L.new(r.outputs[0],x.inputs[0]);L.new(s,x.inputs[6]);s=x.outputs[2];u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.5;u.inputs['Distance'].default_value=.03;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    if froisse:
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3.2;n.inputs['Detail'].default_value=3;n.inputs['Distortion'].default_value=1.6;L.new(co.outputs['Object'],n.inputs[0]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=froisse;u.inputs['Distance'].default_value=.09;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    L.new(s,b.inputs['Base Color']);return m
def verre(nom='verre',c=(.97,.99,.985,1),ru=0,ior=1.46):
    """le verre laisse passer la lumière dans son ombre"""
    m,N,L,b=neuf(nom,ru);b.inputs['Base Color'].default_value=c;b.inputs['Transmission Weight'].default_value=1;b.inputs['IOR'].default_value=ior;lp=N.new('ShaderNodeLightPath');tr=N.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=c;x=N.new('ShaderNodeMixShader');L.new(lp.outputs['Is Shadow Ray'],x.inputs[0]);L.new(b.outputs[0],x.inputs[1]);L.new(tr.outputs[0],x.inputs[2]);L.new(x.outputs[0],N['Material Output'].inputs[0]);return m
def plastique(nom='coque'):
    """une coque transparente et fine : elle ne dévie rien, elle brille"""
    m,N,L,b=neuf(nom);g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.05;tr=N.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.97,.98,1,1);f=N.new('ShaderNodeLayerWeight');f.inputs[0].default_value=.32;x=N.new('ShaderNodeMixShader');lp=N.new('ShaderNodeLightPath');s=N.new('ShaderNodeMath');s.operation='SUBTRACT';s.use_clamp=True;L.new(f.outputs['Fresnel'],s.inputs[0]);L.new(lp.outputs['Is Shadow Ray'],s.inputs[1]);L.new(s.outputs[0],x.inputs[0]);L.new(tr.outputs[0],x.inputs[1]);L.new(g.outputs[0],x.inputs[2]);L.new(x.outputs[0],N['Material Output'].inputs[0]);return m
def rouleau(r,z0,z1,m,x=0,y=0,a0=0,a1=360,n=96):
    """une étiquette enroulée ; u = .25 fait face (-y) quand le motif est double"""
    V=[];F=[];U=[]
    for i in range(n+1):
        a=math.radians(a0+(a1-a0)*i/n);u=i/n
        for z,v in((z0,0),(z1,1)):V.append((x+r*math.cos(a),y+r*math.sin(a),z));U.append((u,v))
    for i in range(n):F.append((i*2,i*2+2,i*2+3,i*2+1))
    o=objet('r',V,F);l=o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices:l.data[li].uv=U[o.data.loops[li].vertex_index]
        p.use_smooth=True
    o.data.materials.append(m);o.matrix_world=kit.PILE[-1].copy();return o
def face(w,h,m,x=0,y=0,z=0,rx=0,rz=0):
    """un rectangle debout, texture droite, face vers -y"""
    o=objet('f',[(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)],[(0,1,2,3)]);l=o.data.uv_layers.new()
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):l.data[i].uv=q
    o.data.materials.append(m);o.matrix_world=kit.PILE[-1]@Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(rx),4,'X');return o

def calin():
    r=.70;fer=mat('fer','#c9ccd0',.22,1);rouleau(r,.10,1.43,eti('calin',.3,.7),a0=-180,a1=180)
    for z,s in((0,1),(1.53,-1)):tour([(0,z+.05*s),(r-.12,z+.05*s),(r-.09,z+.09*s),(r-.05,z+.09*s),(r-.03,z),(r+.035,z),(r+.045,z+.05*s),(r+.0,z+.1*s)],0,0,0,fer,96)
    tour([(.0,1.50),(.2,1.50),(.22,1.515),(.4,1.515),(.42,1.50)],0,0,0,fer,64);cyl(0,-.32,1.49,.09,.03,fer);box(0,-.13,1.51,.14,.42,.025,fer,.01)
def courage():
    v=verre(c=(.97,.96,.9,1));tour([(0,0),(.46,0),(.52,.05),(.53,.86),(.45,1.05),(.2,1.22),(.17,1.3),(.17,1.5),(.2,1.5),(.2,1.56),(.13,1.56),(.13,1.3),(.4,1.0),(.485,.83),(.475,.09),(0,.09)],0,0,0,v,96)
    l,N,L,b=neuf('whisky',0);b.inputs['Base Color'].default_value=(.95,.38,.04,1);b.inputs['Transmission Weight'].default_value=1;b.inputs['IOR'].default_value=1.34;tour([(0,.095),(.47,.095),(.48,.83),(.41,.98),(0,.98)],0,0,0,l,96)
    li=mat('liege','#b98a55',.9,bump=.5,bs=30);cyl(0,0,1.40,.125,.24,li);cyl(0,0,1.60,.21,.17,mat('capsule','#1b1410',.35,0,coat=.5),bev=.03);rouleau(.536,.20,.80,eti('courage',.55,.1),a0=-138,a1=-42,n=40);cyl(0,0,1.50,.206,.05,mat('or','#d7a43a',.25,1))
def mystere():
    n=mat('laque','#07060b',.12,coat=1);box(0,0,0,1.42,1.2,1.42,n,.05);o=mat('or','#e0ac3c',.22,1)
    c=bpy.data.curves.new('q','FONT');c.body='?';c.size=1.5;c.align_x='CENTER';c.extrude=.05;c.bevel_depth=.018;c.font=bpy.data.fonts.load(os.environ.get('POLICE',ICI+'/alfa.ttf'));q=bpy.data.objects.new('q',c);bpy.context.scene.collection.objects.link(q);c.materials.append(o)
    q.matrix_world=kit.PILE[-1]@Matrix.Translation((0,-.62,.20))@Matrix.Rotation(PI/2,4,'X')
    for x in(-.71,.71):
        for z in(0,1.42):box(x*.955,-.56,z-.06 if z else -.0,.13,.13,.13,o,.03)
def silence():
    v=verre();r=.62;tour([(0,0),(r-.08,0),(r,.07),(r,1.10),(r-.07,1.25),(r-.10,1.42),(r-.15,1.42),(r-.13,1.22),(r-.06,1.08),(r-.06,.13),(r-.12,.09),(0,.09)],0,0,0,v,96);tour([(0,1.66),(r-.1,1.66),(r-.04,1.62),(r-.02,1.34),(r-.05,1.32)],0,0,0,mat('couv','#d8dadc',.28,1),96);rouleau(r+.006,.28,.92,eti('silence',.6,0),a0=-146,a1=-34,n=40)
    for i in range(40):a=i/40*2*PI;box((r-.03)*math.cos(a),(r-.03)*math.sin(a),1.36,.02,.03,.2,mat('couv','#d8dadc',.28,1),.008,(0,0,math.degrees(a)))
def danse():
    w,h=1.36,1.74;a,b=48,64;m=eti('danse',.24,.6,.55,froisse=.9);dos=mat('alu','#d9dce2',.25,1)
    for s in(-1,1):
        V=[];F=[];U=[]
        for j in range(b+1):
            v=j/b*2-1
            for i in range(a+1):
                u=i/a*2-1;bord=max(0,abs(v)-.88)/.12;t=.30*(1-abs(u)**2.6)**.7*(1-min(1,abs(v)/.9)**3.2)**.65 if abs(v)<.9 else 0;t+=.03*noise.noise(Vector((u*2.6,v*3.4,s*3)))*(1-abs(u)**4);x=u*w/2*(1-.055*(1-abs(v)**2)*abs(u)**2)
                y=s*max(.006,t)+(.02*math.sin(u*38) if bord>0 else 0);V.append((x,y,(v+1)/2*h));U.append(((u+1)/2,(v+1)/2))
        for j in range(b):
            for i in range(a):k=j*(a+1)+i;f=(k,k+1,k+a+2,k+a+1);F.append(f if s<0 else f[::-1])
        o=objet('s',V,F);l=o.data.uv_layers.new()
        for p in o.data.polygons:
            p.use_smooth=True
            for li in p.loop_indices:l.data[li].uv=U[o.data.loops[li].vertex_index]
        o.data.materials.append(m if s<0 else dos);o.matrix_world=kit.PILE[-1]@Matrix.Translation((0,0,0))
def coque(x,z,w,h,p):
    """une coque moulée : un rectangle arrondi qui sort du carton"""
    V=[];F=[];n=64;K=[(1.06,0),(1.0,.01),(.985,.5),(.95,.86),(.86,.98),(.55,1),(0.001,1)]
    for k,d in K:
        for i in range(n):a=2*PI*i/n;c,s=math.cos(a),math.sin(a);V.append((x+w/2*k*math.copysign(abs(c)**.55,c),-d*p,z+h/2*k*math.copysign(abs(s)**.55,s)))
    for j in range(len(K)-1):
        for i in range(n):q=(i+1)%n;F.append((j*n+i,j*n+q,(j+1)*n+q,(j+1)*n+i))
    o=objet('c',V,F);[setattr(f,'use_smooth',True) for f in o.data.polygons];o.data.materials.append(plastique());o.matrix_world=kit.PILE[-1].copy()
def carton(k,w=1.36,h=1.74):
    box(0,.02,0,w,.035,h,mat('tr'+k,'#cfc8b8',.8),.006);face(w,h,eti(k,.4,.35),0,-.002,0)
def dignite():
    carton('dignite');coque(0,.72,1.16,.78,.34);r=mat('satin','#b3122a',.32,coat=.25,sheen=.5,bump=.15,bs=60)
    for s in(-1,1):
        V=[];F=[];a,b=24,16
        for c in(-1,1):
            for i in range(a+1):
                u=i/a;ha=.09+.17*math.sin(min(1,u*1.12)*PI*.5)**1.2-.035*max(0,u-.86)/.14
                for j in range(b+1):v=j/b*2-1;V.append((s*(.04+.45*u),c*(.085*math.sqrt(max(0,1-v*v))*(.55+.45*math.sin(u*PI*.62)))+.022*math.sin(v*9+u*2)*u,v*ha))
        for c in(0,1):
            for i in range(a):
                for j in range(b):k=c*(a+1)*(b+1)+i*(b+1)+j;F.append((k,k+1,k+b+2,k+b+1))
        o=objet('n',V,F);[setattr(f,'use_smooth',True) for f in o.data.polygons];o.data.materials.append(r);o.matrix_world=kit.PILE[-1]@Matrix.Translation((0,-.15,.72))@Matrix.Rotation(math.radians(-7),4,'Y')
        q=o.modifiers.new('w','WELD');q.merge_threshold=.004
    coussin(0,-.19,.61,.17,.17,.22,r)
def compliment():
    w,h,d=1.72,1.18,.46;box(0,d/2,0,w,d,h,mat('bl','#1470b4',.35,coat=.4),.02);face(w-.02,h-.02,eti('compliment',.35,.5,givre=.75),0,-.004,.01);g=mat('glace','#eaf7ff',.25,sss=.5,coat=.5,bump=.6,bs=20)
    for i in range(46):
        x=R.uniform(-w/2,w/2);s=R.uniform(.02,.065)*(1.5 if R.random()<.15 else 1);z=h if R.random()<.62 else 0;boule(x,R.uniform(0,d*.8),z,s*1.5,g,(1.4,1,.55),n=14)
def excuse():
    r=.40;fer=mat('fer','#c9ccd0',.2,1);rouleau(r,.06,1.22,eti('excuse',.25,.8),a0=-180,a1=180);tour([(0,0),(r-.05,0),(r+.015,.02),(r+.015,.07),(r,.075)],0,0,0,fer,72);tour([(r,1.21),(r+.015,1.22),(r+.012,1.26),(r-.03,1.29),(.2,1.40),(.19,1.43),(0,1.43)],0,0,0,fer,72);n=mat('buse','#1a1a1c',.4);cyl(0,0,1.42,.13,.22,n,bev=.03);cyl(0,-.12,1.55,.028,.03,mat('trou','#e0301e',.4),rot=(90,0,0))
def chaussette():
    P=[(-.27,1.0),(.27,1.0),(.27,.42),(.33,.26),(.62,.08),(.72,-.10),(.66,-.27),(.48,-.33),(.05,-.28),(-.18,-.16),(-.28,.05),(-.28,.5)];pts=[]
    n=len(P)
    for i in range(n):
        a,b,c,d=[Vector(P[(i+k)%n]) for k in(-1,0,1,2)]
        if i==0:pts+=[tuple(b),tuple(c)];continue
        for j in range(1,9):t=j/8;q=.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3) if 1<i<n-1 else b.lerp(c,t);pts.append(tuple(q))
    def tricot(N,L,b,co):
        s=N.new('ShaderNodeSeparateXYZ');L.new(co.outputs['Object'],s.inputs[0]);w=N.new('ShaderNodeMath');w.operation='MULTIPLY_ADD';w.inputs[1].default_value=2.55;w.inputs[2].default_value=.8;L.new(s.outputs['Y'],w.inputs[0]);f=N.new('ShaderNodeMath');f.operation='FRACT';L.new(w.outputs[0],f.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.interpolation='CONSTANT';e=r.color_ramp.elements;e[0].position=0;e[0].color=lin('#d2502c');e[1].position=.36;e[1].color=lin('#f0d9a8');q=e.new(.62);q.color=lin('#1f6a5a');L.new(f.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        x=N.new('ShaderNodeTexWave');x.inputs['Scale'].default_value=9;x.inputs['Distortion'].default_value=1.2;x.inputs['Detail'].default_value=1;L.new(co.outputs['Object'],x.inputs[0]);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.7;u.inputs['Distance'].default_value=.035;L.new(x.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    m=mat('laine','#d2502c',.95,sheen=.6,tex=tricot);o=forme(pts,.2,m,-.14,.1,.40,bev=.09,rot=(90,0,0));o.modifiers['b'].segments=5;c=mat('cr','#e9e5da',.8);box(0,-.02,1.32,1.42,.30,.40,c,.02);face(1.40,.40*1.0+.18,eti('chaussette',.6,.1),0,-.175,1.17)
def caillou():
    carton('caillou');bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=.36);o=bpy.context.object
    for v in o.data.vertices:
        d=v.co.normalized();v.co=d*(.36+.10*noise.noise(d*1.4+Vector((4,1,7)))+.05*noise.noise(d*3.1)+.014*noise.noise(d*11))
    def pierre(N,L,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=12;n.inputs['Roughness'].default_value=.7;L.new(co.outputs['Object'],n.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.7;r.color_ramp.elements[0].color=lin('#4c4a47');r.color_ramp.elements[1].color=lin('#a9a49a');L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.6;u.inputs['Distance'].default_value=.03;L.new(n.outputs[0],u.inputs['Height']);L.new(u.outputs[0],b.inputs['Normal'])
    pose(o,mat('pierre','#8a867d',.85,tex=pierre));o.matrix_world=kit.PILE[-1]@Matrix.Translation((0,-.18,.70))@Matrix.Diagonal((1.22,.62,.86,1));coque(0,.70,1.12,.86,.42)
def sansgene():
    w,d,h,t=1.02,.9,1.22,.40;f=eti('sansgene',.38,.4);c=mat('cote','#2f9e53',.4,coat=.4);b=mat('blanc','#f6f6f2',.45,coat=.4)
    face(w,h,f,0,-d/2,0);V=[(-w/2,-d/2,0),(w/2,-d/2,0),(w/2,d/2,0),(-w/2,d/2,0),(-w/2,-d/2,h),(w/2,-d/2,h),(w/2,d/2,h),(-w/2,d/2,h),(-w/2,0,h+t),(w/2,0,h+t)]
    o=objet('b',V,[(1,2,6,5),(3,0,4,7),(2,3,7,6),(4,5,9,8),(6,7,8,9),(5,6,9),(7,4,8),(3,2,1,0)]);o.data.materials.append(c);o.data.materials.append(b)
    for i,p in enumerate(o.data.polygons):p.material_index=1 if i>2 else 0
    o.matrix_world=kit.PILE[-1].copy();box(0,0,h+t-.02,w,.035,.19,b,.01);cyl(0,-.27,h+.12,.13,.10,mat('bouchon','#1c6b36',.35,coat=.4),rot=(48,0,0),bev=.02)
def canard():
    j=mat('jaune','#ffc414',.28,coat=.6,sss=.15);o_=mat('bec','#f0641a',.3,coat=.6);n=mat('oeil','#0b0b0d',.08,coat=1);bl=mat('bl','#ffffff',.2,coat=1)
    M=[]
    def b(x,y,z,r,e=(1,1,1),rot=(0,0,0)):q=boule(x,y,z,r,j,e,rot);M.append(q);return q
    with at(0,0,38):
        b(0,.05,.50,.56,(.98,1.18,.84));b(0,-.20,.46,.46,(1.0,1,.9));b(0,-.30,1.14,.40,(1,1.02,.98));b(0,-.26,.82,.28);b(0,.62,.72,.22,(.8,1.2,.75),(35,0,0));b(0,.76,.88,.12,(.8,1.3,.8),(50,0,0))
        for s in(-1,1):b(s*.46,.14,.56,.30,(.38,1.15,.72),(10,0,s*8))
        bpy.ops.object.select_all(action='DESELECT')
        for q in M:q.select_set(True)
        bpy.context.view_layer.objects.active=M[0];bpy.ops.object.join();q=M[0];r=q.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.022;r.use_smooth_shade=True;s=q.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=22
        boule(0,-.72,1.05,.17,o_,(1.25,1.15,.30),(8,0,0));boule(0,-.70,1.0,.15,o_,(1.05,1.0,.26),(-10,0,0))
        for s in(-1,1):boule(s*.175,-.605,1.25,.085,n,(1,.6,1.15),(0,0,s*24));boule(s*.150,-.655,1.285,.024,bl)
    box(0,-.80,0,.86,.04,.44,mat('ch','#b3241d',.5),.008);face(.84,.42,eti('canard',.45,.3),0,-.823,.01)
ART=dict(calin=calin,courage=courage,mystere=mystere,silence=silence,danse=danse,dignite=dignite,compliment=compliment,excuse=excuse,chaussette=chaussette,caillou=caillou,sansgene=sansgene,canard=canard)
def photo(f,t,e):
    """Khronos PBR Neutral : les couleurs des emballages restent franches"""
    s=bpy.context.scene;s.cycles.film_transparent_glass=True;c=s.cycles;s.render.engine='CYCLES';c.samples=e;c.use_denoising=True;c.max_bounces=20;c.transparent_max_bounces=16;c.sample_clamp_indirect=4;c.adaptive_threshold=.02;c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=s.render.resolution_y=t;s.view_settings.view_transform='Khronos PBR Neutral';s.view_settings.exposure=-.35;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=f;bpy.ops.render.render(write_still=True)
def scene(k,pose_=0,grand=False):
    vide();kit.R.seed(5)
    ciel('#cfd8e6',.55 if grand else .42)
    if grand:
        lampe(-3.4,-4.2,5.2,520,'#fff1de',type='AREA',taille=2.6,cible=(0,0,.8));lampe(4.2,-2.6,2.8,200,'#cfe2ff',type='AREA',taille=2.4,cible=(0,0,.8));lampe(.4,3.6,4,360,'#ffffff',type='AREA',taille=2,cible=(0,0,.9))
        with at(0,0,dict(canard=-6,calin=3,excuse=3,courage=-10,silence=-10).get(k,-24)):ART[k]()
        camera((0,-9.5,2.5),(0,0,.84),lens=138);photo(f'{OUT}/g_{k}.png',820,ECH*2)
    else:
        lampe(0,-1.0,3.4,150,'#fff4e2',type='AREA',taille=1.8,cible=(0,.1,.6));lampe(-3,-4,2.2,120,'#fff0dc',type='AREA',taille=1.6,cible=(0,0,.8));lampe(3,-4,2.2,95,'#eef4ff',type='AREA',taille=1.6,cible=(0,0,.8))
        kit.PILE.append(Matrix.Translation((0,0,.85))@Matrix.Rotation(math.radians(pose_),4,'X')@Matrix.Translation((0,0,-.85)));ART[k]();kit.PILE.pop()
        camera((0,-26,1.7),(0,0,.85),lens=36*26/2.3);photo(f'{OUT}/c_{k}_{pose_}.png',460,ECH)
if __name__=='__main__':
    K=[a for a in ARG if a in ART] or list(ART)
    for k in K:
        if 'chute' in ARG:
            for a in(0,22,48,75,105):scene(k,a)
        if 'grand' in ARG:scene(k,grand=True)
        print('fait',k,flush=True)
