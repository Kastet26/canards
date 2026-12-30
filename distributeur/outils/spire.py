"""Le tour de ressort qui passe devant l'article : python spire.py <sortie>     huit images d'un pas de vis, fond transparent (spire_0.png … spire_7.png)
   Même échelle que les articles : 2,3 unités de côté ; le bas du ressort est à 0,85 sous le centre, comme le pied de l'article."""
import sys,os,math
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(ICI,'../../oscars/outils'))
import bpy
from kit import*
import kit
OUT=os.path.abspath(sys.argv[1]);os.makedirs(OUT,exist_ok=True)
for f in range(8):
    vide();ch=mat('chrome','#e2e4e8',.14,1);r=.80;P=[]
    for i in range(61):
        a=(i/60*1.12-.56+f/8)*2*PI;u=(i/60*1.12-.56);P.append((r*math.sin(a),-.62*u*1.0,r*.80*(1-math.cos(a))+.04))
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=.030;c.bevel_resolution=5;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(P)-1)
    for i,p in enumerate(P):s.points[i].co=(*p,1)
    o=bpy.data.objects.new('r',c);bpy.context.scene.collection.objects.link(o);c.materials.append(ch)
    ciel('#8a929c',.55);lampe(0,-1.4,3.2,170,'#fff4e2',type='AREA',taille=1.6,cible=(0,0,.6));lampe(-3,-4,1.5,90,'#ffdcb4',type='AREA',taille=1.2,cible=(0,0,.6));lampe(3,-4,2.2,90,'#c4d8ff',type='AREA',taille=1.2,cible=(0,0,.6))
    camera((0,-26,1.7),(0,0,.85),lens=36*26/2.3);s=bpy.context.scene;c=s.cycles;s.render.engine='CYCLES';c.samples=40;c.use_denoising=True;s.render.resolution_x=s.render.resolution_y=360;s.view_settings.view_transform='Khronos PBR Neutral';s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=f'{OUT}/spire_{f}.png';bpy.ops.render.render(write_still=True)
