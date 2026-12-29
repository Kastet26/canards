"""Le magicien de poche : les objets posés sur le tapis (chapeau, cloche, baguette, enveloppe), calculés en 3D avec Blender.
Usage : pip install bpy pillow ; python3 magicien/outils/objets.py [dossier de sortie] [objet …]
Chaque objet sort en PNG à fond transparent, avec son ombre portée sur le tapis (sauf la baguette, qui se promène :
son ombre est fabriquée à part par images.py). images.py les recadre et les range dans magicien/img/."""
import bpy, bmesh, math, sys, os
from mathutils import Vector

SORTIE = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else '/tmp/rendus'
LESQUELS = sys.argv[2:] or ['chapeau', 'cloche', 'baguette', 'enveloppe']
ECH = int(os.environ.get('ECH', '96'))          # nombre d'échantillons (16 pour un essai rapide)

def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = ECH; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('monde'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.09, 0.08, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    return sc

def matiere(nom, couleur, rugosite=0.5, metal=0.0, **plus):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*couleur, 1); b.inputs['Roughness'].default_value = rugosite; b.inputs['Metallic'].default_value = metal
    for k, v in plus.items():
        if k in b.inputs: b.inputs[k].default_value = v
    return m

def grain(m, force=0.02, echelle=400.0):
    """un léger relief de fibres (feutre, papier)"""
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    bruit = nt.nodes.new('ShaderNodeTexNoise'); bruit.inputs['Scale'].default_value = echelle; bruit.inputs['Detail'].default_value = 6
    bosse = nt.nodes.new('ShaderNodeBump'); bosse.inputs['Strength'].default_value = force
    nt.links.new(bruit.outputs['Fac'], bosse.inputs['Height']); nt.links.new(bosse.outputs['Normal'], b.inputs['Normal'])

def tour(nom, profil, pas=128, lisse=True):
    """solide de révolution : profil = liste de (rayon, hauteur)"""
    me = bpy.data.meshes.new(nom); bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in profil]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=pas, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    if lisse:
        for p in me.polygons: p.use_smooth = True
    return o

def lumieres(cle=900, douce=250):
    """la lampe du magicien : en haut à gauche, chaude ; un contre-jour froid à droite ; une grande boîte à lumière au-dessus pour les reflets"""
    def aire(nom, pos, taille, watts, couleur):
        d = bpy.data.lights.new(nom, 'AREA'); d.shape = 'DISK'; d.size = taille; d.energy = watts; d.color = couleur
        o = bpy.data.objects.new(nom, d); bpy.context.scene.collection.objects.link(o); o.location = pos
        o.rotation_euler = (Vector((0, 0, 0)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
    aire('cle', (-5.5, 4.5, 8.5), 5.0, cle, (1.0, 0.90, 0.74))
    aire('douce', (6.5, -2.0, 6.0), 7.0, douce, (0.80, 0.88, 1.0))
    aire('dessus', (0.5, -1.0, 11.0), 9.0, douce * 0.8, (1.0, 0.97, 0.92))

def sol():
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); p = bpy.context.object; p.is_shadow_catcher = True; return p

def camera(elevation, largeur, cible=(0, 0, 0), l=800, h=800):
    sc = bpy.context.scene; c = bpy.data.cameras.new('cam'); c.type = 'ORTHO'; c.ortho_scale = largeur
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); sc.camera = o
    e = math.radians(elevation); d = 30
    o.location = (cible[0], cible[1] - d * math.cos(e), cible[2] + d * math.sin(e))
    o.rotation_euler = (Vector(cible) - o.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = l; sc.render.resolution_y = h; sc.render.resolution_percentage = 100

def rend(nom):
    sc = bpy.context.scene; sc.render.filepath = os.path.join(SORTIE, nom + '.png'); bpy.ops.render.render(write_still=True); print('→', sc.render.filepath)

# ───────── le chapeau, posé à l'envers, ouverture vers le haut ─────────
def chapeau():
    vide(); sol(); lumieres(1000, 260)
    feutre = matiere('feutre', (0.007, 0.007, 0.009), 0.70, **{'Sheen Weight': 0.22, 'Sheen Roughness': 0.45}); grain(feutre, 0.05, 900)
    satin = matiere('satin', (0.52, 0.02, 0.035), 0.32, **{'Sheen Weight': 0.3, 'Coat Weight': 0.15})
    ruban = matiere('ruban', (0.02, 0.02, 0.022), 0.28, **{'Coat Weight': 0.4})
    H = 1.32
    dehors = tour('dehors', [(0, 0), (0.90, 0), (0.955, 0.035), (1.00, H - 0.06), (1.04, H - 0.01), (1.50, H + 0.02), (1.60, H - 0.03), (1.635, H - 0.07),
                             (1.655, H - 0.03), (1.62, H + 0.03), (1.50, H + 0.07), (1.03, H + 0.05), (0.975, H + 0.02)])
    dehors.data.materials.append(feutre)
    dedans = tour('dedans', [(0.976, H + 0.021), (0.93, 0.09), (0.88, 0.06), (0, 0.06)]); dedans.data.materials.append(satin)
    bande = tour('bande', [(0.998, H - 0.34), (1.012, H - 0.33), (1.018, H - 0.07), (1.004, H - 0.06)]); bande.data.materials.append(ruban)
    camera(47, 5.0, (0.15, 0.0, 0.62), 1000, 900); rend('chapeau')

# ───────── la cloche de comptoir ─────────
def cloche():
    vide(); sol(); lumieres(900, 320)
    laiton = matiere('laiton', (0.93, 0.66, 0.24), 0.16, 1.0)
    noir = matiere('socle', (0.015, 0.013, 0.012), 0.25, **{'Coat Weight': 0.5})
    socle = tour('socle', [(0, 0), (1.02, 0), (1.06, 0.03), (1.06, 0.10), (1.02, 0.15), (0.96, 0.17), (0, 0.17)]); socle.data.materials.append(noir)
    dome = [(0.90 * math.cos(a), 0.16 + 0.62 * math.sin(a)) for a in [i * math.pi / 2 / 40 for i in range(0, 41)]]
    d = tour('dome', [(0.93, 0.15), (0.935, 0.19)] + dome); d.data.materials.append(laiton)
    tige = tour('tige', [(0.11, 0.74), (0.11, 0.80), (0.055, 0.82), (0.055, 0.94), (0.13, 0.955), (0.17, 1.00), (0.17, 1.03), (0.13, 1.065), (0, 1.07)]); tige.data.materials.append(laiton)
    camera(56, 3.4, (0.1, 0.05, 0.42), 800, 760); rend('cloche')

# ───────── la baguette, vue de dessus ─────────
def baguette():
    vide(); lumieres(700, 300)
    laque = matiere('laque', (0.012, 0.012, 0.014), 0.16, **{'Coat Weight': 0.6})
    ivoire = matiere('ivoire', (0.93, 0.90, 0.82), 0.30, **{'Coat Weight': 0.3})
    L, R = 4.6, 0.105
    def cyl(nom, x0, x1, r, m):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=x1 - x0, location=((x0 + x1) / 2, 0, r), rotation=(0, math.pi / 2, 0))
        o = bpy.context.object; o.name = nom; o.data.materials.append(m)
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
        return o
    cyl('corps', -L + 0.62, L - 0.62, R, laque); cyl('bout1', -L, -L + 0.62, R * 1.04, ivoire); cyl('bout2', L - 0.62, L, R * 1.04, ivoire)
    camera(90, 2 * L + 0.3, (0, 0, 0), 1500, 84); rend('baguette')

# ───────── l'enveloppe cachetée, vue de dessus ─────────
def enveloppe():
    vide(); sol(); lumieres(700, 300)
    papier = matiere('papier', (0.86, 0.79, 0.62), 0.78); grain(papier, 0.04, 260)
    cire = matiere('cire', (0.50, 0.015, 0.02), 0.22, **{'Coat Weight': 0.5})
    l, h = 2.3, 1.55
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.012)); c = bpy.context.object; c.scale = (l, h, 0.024); c.data.materials.append(papier)
    me = bpy.data.meshes.new('rabat'); bm = bmesh.new()                       # le rabat, un triangle à pointe arrondie, à peine décollé
    pts = [(-l / 2, h / 2), (l / 2, h / 2)] + [(0.16 * math.cos(a), -0.06 + 0.10 * math.sin(a) - 0.0) for a in [math.radians(x) for x in range(-20, -161, -10)]]
    bas = [bm.verts.new((x, y, 0.026)) for x, y in pts]; bm.faces.new(bas)
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, 0.012))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('rabat', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(papier)
    s = tour('sceau', [(0, 0.038), (0.215, 0.038), (0.245, 0.055), (0.235, 0.085), (0.19, 0.098), (0.165, 0.082), (0.15, 0.07), (0.05, 0.07), (0, 0.09)], 72)
    s.location = (0.0, -0.13, 0); s.data.materials.append(cire)
    dm = s.modifiers.new('bords', 'DISPLACE'); tx = bpy.data.textures.new('b', 'CLOUDS'); tx.noise_scale = 0.35; dm.texture = tx; dm.strength = 0.035; dm.direction = 'NORMAL'
    camera(90, l + 0.9, (0.1, -0.1, 0), 960, int(960 * (h + 0.9) / (l + 0.9))); rend('enveloppe')

os.makedirs(SORTIE, exist_ok=True)
for nom in LESQUELS: globals()[nom]()
