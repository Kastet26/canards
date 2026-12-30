# Les images du bouton interdit, calculées avec Blender (Cycles) : pip install bpy pillow fonttools brotli
#   python images.py <sortie> [socle] [bouton] [vert] [cloche] [gyro] [fond] [bougie]        ECH=64 (échantillons), TAILLE=900
# Le panneau est dans le plan z = 0, le bouton pousse vers +z. Toutes les pièces partagent la même vue inclinée : elles se posent l'une sur l'autre.
import sys, os, math, bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
SORTIE = sys.argv[1]; QUOI = sys.argv[2:]; ECH = int(os.environ.get('ECH', 64)); T = int(os.environ.get('TAILLE', 900))
ICI = os.path.dirname(os.path.abspath(__file__)); POLICE = os.environ.get('POLICE', '')
LARGE = 11.0          # largeur vue par les pièces, en unités

def scene(l, h, large, incline=22, cible=(0, 0, 0), transparent=True, expo=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = large * (max(l, h) / l if h > l else 1)
    o = bpy.data.objects.new('c', cam); a = math.radians(incline); d = Vector((0, -math.sin(a), math.cos(a)))
    o.location = Vector(cible) + d * 40; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ECH; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8
    sc.render.resolution_x = l; sc.render.resolution_y = h; sc.render.film_transparent = transparent; sc.cycles.film_transparent_glass = True
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = expo
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    return sc

def monde(coul, force):
    n = bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value = (*coul, 1); n.inputs[1].default_value = force

def lampe(typ, pos, force, coul=(1, 1, 1), taille=4, vers=(0, 0, 0), tailley=None):
    l = bpy.data.lights.new('l', typ); l.energy = force; l.color = coul
    if typ == 'AREA':
        l.size = taille
        if tailley: l.shape = 'RECTANGLE'; l.size_y = tailley
    elif typ == 'POINT': l.shadow_soft_size = taille
    o = bpy.data.objects.new('l', l); o.location = pos; o.rotation_euler = (Vector(vers) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o); return o

def eclairage():
    monde((0.10, 0.12, 0.16), 0.5)
    lampe('AREA', (-9, 12, 16), 4600, (1, .95, .88), 7); lampe('AREA', (4, 22, 20), 2600, (1, .97, .93), 9)
    lampe('AREA', (13, 3, 12), 700, (.75, .85, 1), 5)
    lampe('AREA', (0, -14, 9), 420, (1, .8, .65), 9, tailley=3)

def mat(coul, rug=.4, metal=0., **k):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*coul, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    for c, v in k.items(): b.inputs[c.replace('_', ' ')].default_value = v
    return m

def use(m, ech=3., force=.25, creux=.02, sombre=.5):
    """l'usure : des rayures et des taches dans la rugosité, un peu de relief"""
    t = m.node_tree; N = t.nodes; L = t.links; b = N['Principled BSDF']
    co = N.new('ShaderNodeTexCoord'); a = N.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = ech; a.inputs['Detail'].default_value = 9; a.inputs['Roughness'].default_value = .68
    L.new(co.outputs['Object'], a.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .75
    base = b.inputs['Roughness'].default_value; r.inputs['To Min'].default_value = max(.03, base - force * .5); r.inputs['To Max'].default_value = min(1, base + force)
    L.new(a.outputs['Fac'], r.inputs['Value']); L.new(r.outputs['Result'], b.inputs['Roughness'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = creux; L.new(a.outputs['Fac'], bu.inputs['Height']); L.new(bu.outputs['Normal'], b.inputs['Normal'])
    # des éclats sombres
    if sombre:
        a2 = N.new('ShaderNodeTexNoise'); a2.inputs['Scale'].default_value = ech * 1.7; a2.inputs['Detail'].default_value = 12; a2.inputs['Roughness'].default_value = .75; L.new(co.outputs['Object'], a2.inputs['Vector'])
        r2 = N.new('ShaderNodeMapRange'); r2.inputs['From Min'].default_value = .60; r2.inputs['From Max'].default_value = .70; r2.inputs['To Max'].default_value = sombre; L.new(a2.outputs['Fac'], r2.inputs['Value'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = b.inputs['Base Color'].default_value; mx.inputs[7].default_value = (.05, .04, .03, 1)
        L.new(r2.outputs['Result'], mx.inputs[0]); L.new(mx.outputs[2], b.inputs['Base Color'])
    return m

def tour(profil, m, seg=160, pos=(0, 0, 0), ferme=False):
    """un solide de révolution autour de z : profil = [(rayon, z)…]"""
    V, F = [], []; n = len(profil)
    for i in range(seg):
        a = 2 * math.pi * i / seg; V += [(r * math.cos(a), r * math.sin(a), z) for r, z in profil]
    for i in range(seg):
        for j in range(n if ferme else n - 1):
            k = (j + 1) % n; i2 = (i + 1) % seg; F.append((i * n + j, i2 * n + j, i2 * n + k, i * n + k))
    me = bpy.data.meshes.new('t'); me.from_pydata(V, [], F); me.validate(); o = bpy.data.objects.new('t', me); o.location = pos; bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    me.materials.append(m); return o

def arrondi(P, r, pas=7):
    """arrondit les angles d'un profil"""
    R = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[i + 1]); u, v = (a - b), (c - b); k = min(r, u.length * .48, v.length * .48); p, q = b + u.normalized() * k, b + v.normalized() * k
        for j in range(pas + 1):
            t = j / pas; R.append(tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q))
    R.append(P[-1]); return R

def receveur():
    bpy.ops.mesh.primitive_plane_add(size=60); o = bpy.context.object; o.is_shadow_catcher = True; return o

def rend(nom):
    sc = bpy.context.scene; sc.render.filepath = os.path.join(SORTIE, nom + '.png'); bpy.ops.render.render(write_still=True); print('fait', nom, flush=True)

# ---------- la plaque émaillée jaune, son trou, son texte ----------
def lettre(c, r, ang, taille, m, z, dehors=True):
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = c; cu.size = taille; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .012; cu.bevel_depth = .006
    if POLICE: cu.font = bpy.data.fonts.load(POLICE)
    o = bpy.data.objects.new('x', cu); o.location = (r * math.cos(ang), r * math.sin(ang), z); o.rotation_euler = (0, 0, ang - math.pi / 2 if dehors else ang + math.pi / 2)
    cu.materials.append(m); bpy.context.scene.collection.objects.link(o)

def texte_rond(s, r, milieu, taille, m, z, pas, dehors=True):
    LARG = {'I': .5, ' ': .55, 'N': 1.02, 'P': .96, 'A': 1.0, 'E': .88, 'S': .93, 'U': 1.0, 'Y': .98, 'R': .98, 'D': 1.0, 'G': 1.0}
    l = [LARG.get(c, 1) * pas for c in s]; x = -sum(l) / 2
    for c, w in zip(s, l):
        a = x + w / 2; x += w
        if c != ' ': lettre(c, r, milieu - a if dehors else milieu + a, taille, m, z, dehors)

def fais_socle():
    scene(T, T, LARGE); eclairage(); tour([(3.06, -.03), (40, -.03)], mat((.5, .5, .5))).is_shadow_catcher = True       # le receveur d'ombre est percé
    noir = use(mat((.012, .012, .013), .35), 5, .2, .01, 0)
    jaune = use(mat((1.0, .50, .006), .62, Coat_Weight=.15, Coat_Roughness=.3), 2.4, .2, .012, .8)
    acier = use(mat((.42, .43, .45), .3, 1.), 6, .3, .01, .3)
    tour(arrondi([(3.05, -.4), (3.05, .30), (4.86, .30), (4.86, -.02)], .09), jaune)
    tour(arrondi([(4.78, 0), (4.78, .42), (5.12, .42), (5.12, -.02)], .1), acier)
    tour([(3.06, .31), (3.10, -1.4), (2.6, -1.7), (0, -1.7)], noir)
    texte_rond('NE PAS APPUYER', 3.93, math.pi / 2, 1.18, noir, .30, .182)
    texte_rond('DANGER', 3.93, -math.pi / 2, .98, noir, .30, .165, False)
    for a in (180 + 18, -18):       # deux rivets
        r = math.radians(a); tour(arrondi([(.26, .28), (.24, .42), (.0, .47)], .08), acier, 40, (3.93 * math.cos(r), 3.93 * math.sin(r), 0))
    rend('socle')

def rouge(coul=(.62, .004, .006), lueur=0., teinte=(1, .05, .02)):
    return mat(coul, .2, 0., Coat_Weight=1., Coat_Roughness=.04, Subsurface_Weight=.12, Emission_Color=(*teinte, 1), Emission_Strength=lueur)

def fais_bouton(nom, enfonce, m):
    scene(T, T, LARGE); eclairage(); receveur()
    acier = use(mat((.55, .56, .58), .2, 1.), 7, .22, .006, 0); noir = mat((.01, .01, .011), .45)
    tour(arrondi([(2.62, .02), (3.0, .02), (3.0, .62), (2.86, .78), (2.60, .78), (2.60, .1)], .08), acier)      # la bague
    tour([(2.61, .12), (0, .12)], noir)
    z = -1.05 * enfonce
    P = arrondi([(2.44, .15), (2.50, 1.55 + z), (2.36, 1.95 + z), (1.5, 2.20 + z), (0, 2.27 + z)], .34, 12); tour(P, m(), 220)
    rend(nom)

def fais_cloche():
    scene(T, T, LARGE); eclairage(); receveur()
    v = mat((1, 1, 1), .02, 0., Transmission_Weight=1., IOR=1.5); acier = use(mat((.5, .4, .2), .22, 1.), 6, .2, .006, 0)
    P = [(3.3 * math.cos(a), .15 + 3.0 * math.sin(a)) for a in [i * math.pi / 2 / 40 for i in range(41)]]; Q = [(max(0, r - .09 * max(.0, 1)), z - .06 if z > .3 else z) for r, z in P][::-1]
    tour(P + Q, v, 200); tour(arrondi([(3.2, .0), (3.2, .3), (3.6, .3), (3.6, 0)], .09), acier); rend('cloche')

def fais_gyro():
    scene(T // 2, T // 2, 8, incline=0)
    monde((.1, .12, .16), .5); lampe('AREA', (-6, 8, 12), 900, (1, .95, .9), 5); lampe('AREA', (7, -2, 9), 250, (.7, .85, 1), 4)
    # vu de face, debout : l'axe du gyrophare est y
    acier = use(mat((.05, .05, .055), .35, .6), 5, .2, .01, .2); r = mat((.55, .003, .004), .1, 0., Coat_Weight=1., Emission_Color=(1, .05, .02, 1), Emission_Strength=.12); chrome = mat((.8, .8, .8), .1, 1.)
    for o in (tour(arrondi([(0, -2.6), (2.5, -2.6), (2.5, -2.0), (2.2, -1.6), (0, -1.6)], .15), acier), tour(arrondi([(1.95, -1.6), (1.95, .9), (1.5, 1.75), (0, 2.0)], .5, 14), r), tour(arrondi([(1.9, -1.62), (2.1, -1.62), (2.1, -1.35), (1.9, -1.35)], .05), chrome)):
        o.rotation_euler = (math.radians(-90), 0, 0)
    rend('gyro')

def fais_fond():
    """le panneau : de l'acier peint, sombre, usé, avec deux joints"""
    l = int(T * 1.8); scene(l, l, 20, incline=0, transparent=False)
    monde((.10, .12, .16), .35); lampe('AREA', (-9, 15, 17), 9500, (1, .93, .84), 7, (-1, 3, 0)); lampe('AREA', (13, 6, 22), 900, (.6, .75, 1), 9)
    m = use(mat((.055, .072, .085), .42, .35), .9, .35, .03, .55); N = m.node_tree.nodes; L = m.node_tree.links
    # le grain de la peinture, en plus de l'usure
    g = N.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = 34; g.inputs['Detail'].default_value = 4; b2 = N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .16; b2.inputs['Distance'].default_value = .02
    co = N.new('ShaderNodeTexCoord'); L.new(co.outputs['Object'], g.inputs['Vector']); L.new(g.outputs['Fac'], b2.inputs['Height'])
    pr = N['Principled BSDF']; anc = pr.inputs['Normal'].links[0].from_node; L.new(anc.outputs['Normal'], b2.inputs['Normal']); L.new(b2.outputs['Normal'], pr.inputs['Normal'])
    bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(m); rend('fond')

def fais_vis():
    scene(160, 160, 2.2); eclairage(); receveur(); acier = use(mat((.45, .46, .48), .25, 1.), 6, .3, .01, .3); noir = mat((.01, .01, .01), .5)
    tour(arrondi([(.78, 0), (.78, .16), (.6, .3), (0, .36)], .1), acier, 60)
    for a in (35, 125):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .33)); o = bpy.context.object; o.scale = (.95, .15, .12); o.rotation_euler = (0, 0, math.radians(a)); o.data.materials.append(noir)
    rend('vis')

def fais_bougie(allumee):
    l = int(T * 1.8); sc = scene(l, l, 20, transparent=False); cam = sc.camera; cam.data.type = 'PERSP'; cam.data.lens = 86; cam.data.sensor_width = 36
    cam.location = (0, -39, 3.2); cible = Vector((0, 0, -.2)); cam.rotation_euler = (cible - cam.location).to_track_quat('-Z', 'Y').to_euler()
    SOL = -5.0; HAUT = .1
    bois = use(mat((.16, .07, .03), .38, Coat_Weight=.35, Coat_Roughness=.2), .7, .3, .02, .6); mur = use(mat((.10, .115, .12), .8), 1.1, .15, .05, .3)
    laiton = use(mat((.72, .46, .14), .24, 1.), 5, .25, .008, .25); cire = mat((.93, .84, .66), .42, 0., Subsurface_Weight=.9, Subsurface_Radius=(1.0, .42, .16), Subsurface_Scale=.75); meche = mat((.015, .012, .01), .9)
    # le bois : des veines
    t = bois.node_tree; w = t.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = .55; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 4; w.bands_direction = 'Y'
    co = t.nodes.new('ShaderNodeTexCoord'); ma = t.nodes.new('ShaderNodeMapping'); ma.inputs['Scale'].default_value = (.12, 1, 1); t.links.new(co.outputs['Object'], ma.inputs['Vector']); t.links.new(ma.outputs['Vector'], w.inputs['Vector'])
    cr = t.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.10, .04, .016, 1); cr.color_ramp.elements[1].color = (.24, .11, .045, 1); t.links.new(w.outputs['Color'], cr.inputs['Fac']); t.links.new(cr.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 2, SOL - .6)); o = bpy.context.object; o.scale = (60, 14, 1.2); o.data.materials.append(bois); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .12; bv.segments = 4
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 7, 0), rotation=(math.radians(90), 0, 0)); bpy.context.object.data.materials.append(mur)
    tour(arrondi([(0, .02), (2.5, .02), (2.9, .42), (2.75, .5), (2.4, .2), (1.35, .2), (1.2, .95), (1.12, .95), (1.1, .3)], .09), laiton, pos=(0, 0, SOL))
    # le corps : un bord irrégulier, une cuvette de cire fondue
    seg = 160; prof = [(1.0, .3), (1.0, 1.5), (.99, 3), (1.0, HAUT - SOL - .35), (.98, HAUT - SOL - .08), (.9, HAUT - SOL), (.78, HAUT - SOL - .04), (.6, HAUT - SOL - .2), (.3, HAUT - SOL - .27), (0, HAUT - SOL - .29)]
    o = tour(arrondi(prof, .1), cire, seg, (0, 0, SOL))
    for v in o.data.vertices:
        a = math.atan2(v.co.y, v.co.x); k = max(0, (v.co.z - (HAUT - SOL - 1.2)) / 1.2); v.co.z += k * (.13 * math.sin(a * 2 + .6) + .07 * math.sin(a * 5)); f = 1 + .012 * math.sin(a * 3 + v.co.z * 1.3); v.co.x *= f; v.co.y *= f
    for a, h, r in ((-1.9, 2.1, .15), (-1.35, 3.1, .19), (-.75, 1.3, .14), (-2.6, 2.6, .16), (.3, 1.8, .15)):        # les coulures
        x, y = 1.0 * math.cos(a), 1.0 * math.sin(a); top = HAUT - .22
        c = bpy.data.curves.new('d', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 8; s = c.splines.new('BEZIER'); s.bezier_points.add(2)
        for i, (z, ra) in enumerate(((top, r * .8), (top - h * .55, r * .72), (top - h, r * 1.25))):
            p = s.bezier_points[i]; p.co = (x * (1 + .01 * i), y * (1 + .01 * i), z); p.radius = ra; p.handle_left_type = p.handle_right_type = 'AUTO'
        c.use_fill_caps = True; c.materials.append(cire); bpy.context.scene.collection.objects.link(bpy.data.objects.new('d', c))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 1.25, location=(x * 1.02, y * 1.02, top - h), segments=24, ring_count=16); bpy.context.object.data.materials.append(cire); bpy.ops.object.shade_smooth()
    c = bpy.data.curves.new('m', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .055; s = c.splines.new('BEZIER'); s.bezier_points.add(2)
    for i, p in enumerate(((0, 0, HAUT - .3), (.02, 0, HAUT + .15), (.12, 0, HAUT + .5))): s.bezier_points[i].co = p; s.bezier_points[i].handle_left_type = s.bezier_points[i].handle_right_type = 'AUTO'
    c.use_fill_caps = True; c.materials.append(meche); bpy.context.scene.collection.objects.link(bpy.data.objects.new('m', c))
    if allumee:
        monde((.05, .06, .09), .05); lampe('POINT', (0.1, -.05, HAUT + 1.5), 900, (1, .52, .18), .38); lampe('POINT', (0.1, -.0, HAUT + .75), 110, (1, .45, .12), .12)
        lampe('AREA', (-5, -20, 9), 1500, (1, .58, .28), 9)
    else:
        monde((.25, .35, .55), .06); lampe('AREA', (-12, -10, 12), 1100, (.45, .6, 1), 6)
    bpy.context.view_layer.update()
    for n, p in (('meche', (.12, 0, HAUT + .5)), ('pied', (.0, 0, HAUT - .2)), ('haut', (0, 0, HAUT + 3))): u = world_to_camera_view(sc, cam, Vector(p)); print(n, round(u.x, 4), round(1 - u.y, 4), flush=True)
    rend('bougie-' + ('oui' if allumee else 'non'))

os.makedirs(SORTIE, exist_ok=True)
if 'socle' in QUOI: fais_socle()
if 'vis' in QUOI: fais_vis()
if 'bouton' in QUOI:
    for i, e in enumerate((0, .35, .7, 1)): fais_bouton('b%d' % i, e, rouge)
if 'lueur' in QUOI:
    for i, e in ((0, 0), (3, 1)): fais_bouton('l%d' % i, e, lambda: rouge(lueur=1.5))
if 'essai' in QUOI: fais_bouton('b0', 0, rouge)
if 'vert' in QUOI:
    for i, e in ((0, 0), (3, 1)): fais_bouton('v%d' % i, e, lambda: rouge((.01, .30, .045), .25, (.05, 1, .2)))
if 'cloche' in QUOI: fais_cloche()
if 'gyro' in QUOI: fais_gyro()
if 'fond' in QUOI: fais_fond()
if 'bougie' in QUOI: fais_bougie(True); fais_bougie(False)
