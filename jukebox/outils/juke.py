"""Le juke-box vu de face, calculé par groupes de lumières (Blender en module Python, Cycles).
   FORME=16x9|4x3 SPP=96 ECH=1 python juke.py dossier/   écrit dossier/<forme>-<groupe>.exr et dossier/<forme>.json (la place de chaque élément)
   Unités : la hauteur de l'image vaut 1 (K=10 dans Blender), origine au centre, y vers le haut. Caméra orthographique : ce que l'on calcule
   ici tombe donc exactement où ecran.js écrit ses textes."""
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
K=10
def place(A):
    h=A/2;xi=h-.092;W=2*(xi-.018);g=.024;wl=W*.235;wr=W*.305;x0=-W/2;c0=x0+wl+g;c1=W/2-wr-g;hi,ba=.212,-.358
    dia=min(.5,.752*(c1-c0));po=dia*.62;cx=c1-.02-dia/2;cy=(hi+ba)/2+.022
    n=5;e=.012;hs=(hi-ba-(n-1)*e)/n
    r=lambda x,y,w,k:[round(v,5) for v in(x,y,w,k)] # centre et taille
    return dict(A=round(A,5),tube=dict(m=.045,r=.0215,coin=.125),enseigne=r(0,.312,W,.16),bas=r(0,-.424,W,.088),qr=r(x0+wl/2,(hi+ba)/2,wl,hi-ba),
        bandes=[r(W/2-wr/2,hi-hs/2-i*(hs+e),wr,hs) for i in range(n)],disque=[round(cx,5),round(cy,5),round(dia/2,5),round(dia*.17,5)],
        pochette=r(c0+po/2,cy,po,po),centre=[round(c0,5),round(c1,5),hi,ba])
def rond(w,h,r,n=14,x=0,y=0):
    P=[]
    for cx,cy,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):
            t=math.radians(a+90*i/n);P.append(((x+cx+r*math.cos(t)),(y+cy+r*math.sin(t))))
    return P
def lacet(P,r,m,ferme=True,z=0,ell=1):
    """un jonc (chrome, verre) qui suit le tracé P"""
    c=bpy.data.curves.new('l','CURVE');c.dimensions='3D';c.bevel_depth=r*K;c.bevel_resolution=8;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(P)-1)
    for i,p in enumerate(P):s.points[i].co=(p[0]*K,p[1]*K,z*K,1)
    s.use_cyclic_u=ferme;s.use_smooth=True
    o=bpy.data.objects.new('l',c);bpy.context.scene.collection.objects.link(o);c.materials.append(m);return o
def ajour(ext,trous,z,h,m,bev=.003):
    """plaque découpée : contour extérieur et trous"""
    c=bpy.data.curves.new('a','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=h/2*K-bev*K;c.bevel_depth=bev*K;c.bevel_resolution=4
    for P in[ext]+trous:
        s=c.splines.new('POLY');s.points.add(len(P)-1)
        for i,p in enumerate(P):s.points[i].co=(p[0]*K,p[1]*K,0,1)
        s.use_cyclic_u=True
    o=bpy.data.objects.new('a',c);bpy.context.scene.collection.objects.link(o);o.location=(0,0,(z+h/2)*K);c.materials.append(m);return o
def plaque(R,z,m,h=.004,r=.012,bev=.0015):return ajour(rond(R[2],R[3],r,8,R[0],R[1]),[],z,h,m,bev)
def monture(R,z,m,e=.009,r=.016):
    """le cadre chromé d'une carte : un jonc fin tout autour, un plus fin à l'intérieur"""
    lacet(rond(R[2]+e*.6,R[3]+e*.6,r,8,R[0],R[1]),e*.52,m,z=z);lacet(rond(R[2]-e*.75,R[3]-e*.75,r*.7,8,R[0],R[1]),e*.17,m,z=z-.001)
def cuir(L,m,z):
    """capitonnage : losanges bombés, un bouton à chaque croisement"""
    A=L['A'];pas=.062;w=A-.12;h=1;nx=int(w*300);ny=int(h*300)
    X,Y=np.meshgrid(np.linspace(-w/2,w/2,nx),np.linspace(-h/2,h/2,ny));u=(X/pas+Y/(pas*1.25))/1.0;v=(X/pas-Y/(pas*1.25))/1.0
    fu=np.abs(u/2-np.round(u/2))*2;fv=np.abs(v/2-np.round(v/2))*2 # 0 sur une couture, 1 au milieu
    b=np.power(np.clip(fu,0,1),.42)*np.power(np.clip(fv,0,1),.42);b*=.82+.18*np.clip(np.hypot(fu,fv),0,1);Z=z+.017*b
    V=np.stack([X.ravel()*K,Y.ravel()*K,Z.ravel()*K],1);i=np.arange(nx*ny).reshape(ny,nx);F=np.stack([i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel()],1)
    me=bpy.data.meshes.new('cuir');me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F))*4);me.update();me.validate()
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));o=bpy.data.objects.new('cuir',me);bpy.context.scene.collection.objects.link(o);me.materials.append(m)
    # boutons
    cl=mat('clou','#b98a4a',.25,1)
    for a in range(-40,41):
        for c in range(-40,41):
            if (a+c)%2:continue
            x=pas*(a+c)/2*1.0;y=pas*1.25*(a-c)/2*1.0
            if a%2 or c%2:continue
            if abs(x)<w/2 and abs(y)<.5:tour([(.0055*K*math.sin(t*PI/12),.0035*K*math.cos(t*PI/12)) for t in range(7)][::-1],x*K,y*K,(z+.0015)*K,cl,14)
def bande_lum(x,y,lx,ly,w,cible):
    """la lumière que le tube jette vers l'intérieur : un ruban invisible, juste au-dessus de lui"""
    l=bpy.data.lights.new('r','AREA');l.shape='RECTANGLE';l.size=lx;l.size_y=ly;l.energy=w;l.color=(1,1,1);o=bpy.data.objects.new('r',l);bpy.context.scene.collection.objects.link(o)
    d=(Vector(cible)-Vector((x,y,1.5))).normalized();z=-d;Y=Vector((0,1,0)) if ly>lx else Vector((0,1,0));X=Y.cross(z).normalized();Y=z.cross(X);o.matrix_world=Matrix.Translation((x,y,1.5))@Matrix((X,Y,z)).transposed().to_4x4();o.visible_camera=False;return o
def main(sortie):
    F=os.environ.get('FORME','16x9');A={'16x9':16/9,'4x3':4/3}[F];L=place(A);SPP=int(os.environ.get('SPP',96));E=float(os.environ.get('ECH',1));H=round(1080*E);W=round(H*A)
    os.makedirs(sortie,exist_ok=True);json.dump(L,open(f'{sortie}/{F}.json','w'))
    vide();T=L['tube'];h=A/2
    noyer=bois('noyer','#2a120a','#6b3418',.22,.9,.16,1);chrome=mat('chrome','#e9e7e2',.09,1);chrome2=mat('chrome2','#d8d3c8',.2,1);laiton=mat('laiton','#c79a52',.24,1,var=.05,bs=30)
    fond=mat('cuir','#4a1016',.42,coat=.25,bump=.22,bs=60);noir=mat('noir','#0b0a0c',.35)
    def papier(N,Lk,b,co):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=8;Lk.new(co.outputs['Object'],n.inputs['Vector']);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=lin('#efe3c6');r.color_ramp.elements[1].color=lin('#fbf4e2');Lk.new(n.outputs[0],r.inputs[0]);Lk.new(r.outputs[0],b.inputs['Base Color'])
    carte=mat('carte','#f6ecd4',.62,tex=papier);rouge=mat('rouge','#b3202a',.45)
    # le meuble : tout l'écran, percé d'une fenêtre arrondie
    m=T['m'];de=.030;di=.030;ouvre=lambda d,c:rond(2*(h-m-d),2*(.5-m-d)+.4,max(.02,c-d),20,0,-.2)
    ajour(rond(A+.2,1.2,.02),[ouvre(-de,T['coin'])],-.05,.05,noyer,.006)
    lacet(ouvre(-de-.0045,T['coin']),.0055,chrome,z=.002);lacet(ouvre(-de+.0045,T['coin']),.003,chrome,z=-.012)
    # la gouttière en laiton derrière le tube, et le bandeau intérieur
    ajour(ouvre(-de-.01,T['coin']),[ouvre(di+.004,T['coin'])],-.075,.02,laiton,.001)
    lacet(ouvre(di,T['coin']),.0075,chrome,z=-.03);lacet(ouvre(di+.0115,T['coin']),.0035,chrome,z=-.036)
    # le tube de verre et ses colliers
    P=ouvre(0,T['coin']);P=[p for p in P]
    haut=[p for p in P if p[1]>-.56] # l'ouverture descend sous l'image : on ne voit que le haut
    neon=mat('neon','#ffffff',.08,em=0);neon.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=1
    # deux moitiés : montants, puis arche
    i=sorted(P,key=lambda p:0);PP=P[-1:]+P[:-1]
    k=20
    droite=[(h-m,-.6),(h-m,.5-m-T['coin'])];gauche=[(-(h-m),-.6),(-(h-m),.5-m-T['coin'])]
    arc=[p for p in rond(2*(h-m),2*(.5-m),T['coin'],24) if p[1]>=.5-m-T['coin']-1e-6]
    nA=mat('neonA','#ffffff',.12,coat=1);nB=mat('neonB','#ffffff',.12,coat=1);tz=-.034
    lacet(droite,T['r'],nA,False,tz);lacet(gauche,T['r'],nA,False,tz);lacet(arc,T['r'],nB,False,tz)
    for s in(-1,1):
        for y in(.5-m-T['coin'],-.02,-.42):
            for d in(-.006,.006):lacet([(s*(h-m)+(T['r']+.003)*math.cos(t*PI/16),y+d) for t in range(17)],.0035,chrome,False,tz+.012)
            box(s*(h-m)*K,y*K,(tz+.0)*K,(T['r']*2+.012)*K,.014*K,(T['r']+.004)*K,chrome2,.02)
    # l'intérieur : cuir capitonné
    cuir(L,fond,-.105)
    # l'enseigne : verre opale rétroéclairé, cadre chromé à gradins
    e=L['enseigne'];opale=mat('opale','#fff0cf',.25,coat=.6);plaque(e,-.055,opale,.006,.03);monture(e,-.044,chrome,.012,.034)
    lacet(rond(e[2]-.03,e[3]-.03,.02,8,e[0],e[1]),.0012,rouge,z=-.0487)
    # la plaque du bas
    b=L['bas'];plaque(b,-.055,carte,.006,.02);monture(b,-.045,chrome,.009,.022)
    # la carte du QR code et les cinq bandes de titres, avec leur filet rouge
    q=L['qr'];plaque(q,-.055,carte,.006,.018);monture(q,-.045,chrome,.010,.022)
    for s in L['bandes']:
        plaque(s,-.055,carte,.006,.014);monture(s,-.046,chrome,.0075,.016)
        for d in(-1,1):plaque([s[0],s[1]+d*(s[3]/2-.0125),s[2]-.03,.0035],-.0493,rouge,.0006,.0015,.0002)
    # la platine : plateau tourné, disque et bras
    x,y,r,rl=L['disque'];alu=mat('alu','#cfcac0',.24,1)
    with at(x*K,y*K,0,-.098*K):
        tour([(0,0),((r+.012)*K,0),((r+.012)*K,.024*K),((r+.009)*K,.028*K),((r+.002)*K,.028*K),(r*K,.026*K),(0,.026*K)],0,0,0,alu,160)
        for i in range(96):
            a=i/96*2*PI;box((r+.0125)*math.cos(a)*K,(r+.0125)*math.sin(a)*K,.008*K,.003*K,.006*K,.01*K,noir,.004,(0,0,math.degrees(a)))
        def sillons(N,Lk,b,co):
            v=N.new('ShaderNodeVectorMath');v.operation='LENGTH';Lk.new(co.outputs['Object'],v.inputs[0]);w=N.new('ShaderNodeMath');w.operation='MULTIPLY';w.inputs[1].default_value=95/r/K*2.9;Lk.new(v.outputs['Value'],w.inputs[0]);s=N.new('ShaderNodeMath');s.operation='SINE';Lk.new(w.outputs[0],s.inputs[0])
            # quelques plages plus lisses, comme entre deux morceaux
            n=N.new('ShaderNodeTexNoise');n.noise_dimensions='1D';n.inputs['Scale'].default_value=2.2/r*.25;Lk.new(v.outputs['Value'],n.inputs['W']);u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=.3;u.inputs['Distance'].default_value=.004;ta=N.new('ShaderNodeTangent');ta.direction_type='RADIAL';ta.axis='Z';Lk.new(ta.outputs[0],b.inputs['Tangent']);b.inputs['Anisotropic'].default_value=.88;b.inputs['Anisotropic Rotation'].default_value=.0;Lk.new(s.outputs[0],u.inputs['Height']);Lk.new(u.outputs[0],b.inputs['Normal'])
            mr=N.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.16;mr.inputs['To Max'].default_value=.42;Lk.new(n.outputs[0],mr.inputs[0]);Lk.new(mr.outputs[0],b.inputs['Roughness'])
        vinyle=mat('vinyle','#070708',.3,coat=.2,tex=sillons);vinyle.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.9
        t0=.0285;tour([(0,0),((r-.004)*K,0),((r-.002)*K,.0018*K),((r-.004)*K,.0036*K),((r-.012)*K,.0030*K),(rl*1.12*K,.0030*K),(rl*1.1*K,.0024*K),(0,.0024*K)],0,0,t0*K,vinyle,200)
        etiq=mat('etiq','#f2ead6',.55);tour([(0,0),(rl*K,0),(rl*K,.0006*K),(0,.0006*K)],0,0,(t0+.0024)*K,etiq,96)
        cyl(0,0,(t0+.002)*K,.0052*K,.012*K,chrome)
    # le bras, posé en haut à droite, la cellule sur les premiers sillons
    f=r/.25;bx,by=x+.232*f,y+.196*f;ax,ay=x+.150*f,y-.105*f
    cyl(bx*K,by*K,-.085*K,.036*f*K,.03*K,chrome2,bev=.05);cyl(bx*K,by*K,-.056*K,.024*f*K,.012*K,noir,bev=.04);cyl(bx*K,by*K,-.046*K,.014*f*K,.012*K,chrome,bev=.04)
    dx,dy=bx-ax,by-ay;n=math.hypot(dx,dy);ux,uy=dx/n,dy/n;px,py=-uy,ux
    B=[(bx+ux*.03*f,by+uy*.03*f),(bx,by),(bx-ux*n*.35,by-uy*n*.35),(bx-ux*n*.62+px*-.012*f,by-uy*n*.62+py*-.012*f),(ax+ux*.03*f+px*-.004*f,ay+uy*.03*f+py*-.004*f),(ax,ay)]
    tube([(a*K,c*K,-.036*K) for a,c in B],.0045*f*K,chrome,res=16)
    an=math.degrees(math.atan2(uy,ux));box(ax*K,ay*K,-.052*K,.036*f*K,.017*f*K,.018*K,noir,.03,(0,0,an-6));box((ax-ux*.02*f)*K,(ay-uy*.02*f)*K,-.043*K,.014*f*K,.006*f*K,.004*K,chrome,.01,(0,0,an-6))
    o=tour([(0,-.017*K),(.014*K,-.017*K),(.0165*K,-.013*K),(.0165*K,.013*K),(.014*K,.017*K),(0,.017*K)],0,0,0,chrome2,40);o.matrix_world=Matrix.Translation(((bx+ux*.036*f)*K,(by+uy*.036*f)*K,-.036*K))@Matrix.Rotation(math.atan2(uy,ux),4,'Z')@Matrix.Rotation(PI/2,4,'Y')@Matrix.Scale(f,4)
    # lumières
    camera((0,0,30),(0,0,0),ortho=A*K,haut='Y');bpy.context.scene.camera.data.clip_end=100
    ciel('#8c93a8',.0);G={}
    G['base']=[lampe(-7,8,11,1500,'#ffe2bd',type='AREA',taille=5,cible=(0,0,-1)),lampe(9,3,10,620,'#cfe0ff',type='AREA',taille=4,cible=(0,0,-1)),lampe(0,-9,9,330,'#ffd2a0',type='AREA',taille=6,cible=(0,0,-1))]
    G['disque']=[lampe((x-.10)*K,(y+.36)*K,7,520,'#fff0dc',type='SPOT',cible=(x*K,y*K,-1),r=.35)];G['disque'][0].data.spot_size=math.radians(2*math.degrees(math.atan((r+.05)*K/8)));G['disque'][0].data.spot_blend=.45
    G['montants']=[bande_lum(s*(h-.03)*K,-.05*K,.4,8.2,150,(s*.12*K,-.05*K,-1)) for s in(-1,1)]
    G['arche']=[bande_lum(0,.475*K,(A-.3)*K,.4,230,(0,.02*K,-1))]
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=SPP;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=8;c.diffuse_bounces=3;c.glossy_bounces=4;c.adaptive_threshold=.02;c.sample_clamp_indirect=6;c.caustics_reflective=False;c.caustics_refractive=False;c.filter_width=1.2
    s.render.resolution_x=W;s.render.resolution_y=H;s.render.use_persistent_data=True;s.view_settings.view_transform='Raw';s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGB'
    em=lambda m,v,col='#ffffff':(setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'],'default_value',v),setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'],'default_value',lin(col)))
    for g in(os.environ.get('G') or 'base,montants,arche,disque').split(','):
        for k,l in G.items():
            for o in l:o.hide_render=k!=g
        em(opale,.62 if g=='base' else 0,'#ffdfa6');em(nA,7 if g=='montants' else 0);em(nB,7 if g=='arche' else 0)
        for mm in(nA,nB):mm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=lin('#d8dde0' if g in('base','disque') else '#ffffff')
        s.world.node_tree.nodes['Background'].inputs[1].default_value=.42 if g=='base' else 0
        s.render.filepath=f'{sortie}/{F}-{g}.exr';bpy.ops.render.render(write_still=True)
main(sys.argv[1])
