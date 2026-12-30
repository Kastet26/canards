# Les accessoires en volume du tableau vivant (nez rouge, lunettes noires, chapeau pointu, ballon, perle, montre),
# rendus par Blender (Cycles) avec la lumière du tableau : elle vient d'en haut à gauche.
# Usage : python3 objets.py <dossier de sortie> [nom ...]
import sys, os, math, bpy
from mathutils import Vector

def neuf(l, h, cadre_l, ech=64):
    """Scène vide, caméra de face (orthographique) qui voit cadre_l unités de large, image l x h."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = cadre_l * max(1, h / l) if h > l else cadre_l
    o = bpy.data.objects.new('c', cam); o.location = (0, -20, 0); o.rotation_euler = (math.radians(90), 0, 0); sc.collection.objects.link(o); sc.camera = o
    def lampe(nom, typ, pos, force, coul, taille=4):
        l_ = bpy.data.lights.new(nom, typ); l_.energy = force; l_.color = coul
        if typ == 'AREA': l_.size = taille
        ob = bpy.data.objects.new(nom, l_); ob.location = pos; sc.collection.objects.link(ob)
        d = Vector((0, 0, 0)) - Vector(pos); ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    lampe('cle', 'AREA', (-7, -9, 8), 900, (1.0, 0.94, 0.84), 5)        # la lumière du tableau
    lampe('doux', 'AREA', (8, -8, -2), 120, (0.75, 0.82, 1.0), 8)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.20, 0.18, 0.15, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ech; sc.cycles.use_denoising = True
    sc.render.resolution_x = l; sc.render.resolution_y = h; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    return sc

def mat(nom, coul, rug=0.4, metal=0.0, **k):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*coul, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    for cle, v in k.items():
        if cle in b.inputs: b.inputs[cle].default_value = v
    return m

def lisse(o, niveaux=2):
    for p in o.data.polygons: p.use_smooth = True
    if niveaux: 
        md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = niveaux

def sphere(r, pos=(0, 0, 0), ech=(1, 1, 1), m=None, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=pos, segments=seg, ring_count=seg // 2); o = bpy.context.object; o.scale = ech
    for p in o.data.polygons: p.use_smooth = True
    if m: o.data.materials.append(m)
    return o

def tore(R, r, pos=(0, 0, 0), rot=(math.radians(90), 0, 0), m=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=pos, rotation=rot, major_segments=72, minor_segments=16); o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    if m: o.data.materials.append(m)
    return o

def cylindre(r, h, pos=(0, 0, 0), rot=(math.radians(90), 0, 0), m=None, r2=None, seg=64):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=pos, rotation=rot, vertices=seg)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=pos, rotation=rot, vertices=seg)
    o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    if m: o.data.materials.append(m)
    return o

def rendu(sc, chemin):
    sc.render.filepath = chemin; bpy.ops.render.render(write_still=True)

def nez(d):
    sc = neuf(240, 240, 2.3)
    m = mat('rouge', (0.72, 0.02, 0.025), 0.22, **{'Coat Weight': 0.6, 'Coat Roughness': 0.08})
    sphere(1.0, m=m)
    rendu(sc, d + '/nez.png')

def lunettes(d):
    sc = neuf(1200, 480, 11.6)
    verre = mat('verre', (0.008, 0.010, 0.014), 0.06, **{'Coat Weight': 1.0, 'Coat Roughness': 0.03})
    orr = mat('or', (0.95, 0.70, 0.28), 0.22, 1.0)
    for sx in (-2.42, 2.42):
        cylindre(1.60, 0.10, (sx, 0, 0), m=verre)
        tore(1.62, 0.10, (sx, 0, 0), m=orr)
    # le pont, en arc
    bpy.ops.mesh.primitive_torus_add(major_radius=0.84, minor_radius=0.085, location=(0, 0, 0.1), rotation=(math.radians(90), 0, 0), major_segments=48, minor_segments=12)
    o = bpy.context.object; o.data.materials.append(orr)
    for p in o.data.polygons: p.use_smooth = True
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, -0.55)); c = bpy.context.object; c.scale = (1.4, 1, 0.8)
    md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; c.hide_render = True; c.display_type = 'WIRE'
    # une branche, qui file vers l'oreille (à droite de l'image)
    cylindre(0.07, 1.5, (4.04 + 0.55, 0.55, 0.45), rot=(math.radians(90), 0, math.radians(-52)), m=orr)
    rendu(sc, d + '/lunettes.png')

def chapeau(d):
    sc = neuf(520, 520, 3.4)
    import bmesh
    # un cône à rayures en spirale : la couleur vient de la position
    m = bpy.data.materials.new('papier'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.45
    geo = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Object'], sep.inputs[0])
    at = nt.nodes.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; nt.links.new(sep.outputs['Y'], at.inputs[0]); nt.links.new(sep.outputs['X'], at.inputs[1])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 0.95; nt.links.new(at.outputs[0], ad.inputs[0]); nt.links.new(sep.outputs['Z'], ad.inputs[2])
    onde = nt.nodes.new('ShaderNodeMath'); onde.operation = 'SINE'
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 6.0; nt.links.new(ad.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], onde.inputs[0])
    rampe = nt.nodes.new('ShaderNodeValToRGB'); rampe.color_ramp.interpolation = 'CONSTANT'
    e = rampe.color_ramp.elements; e[0].position = 0; e[0].color = (0.75, 0.04, 0.05, 1); e[1].position = 0.5; e[1].color = (0.95, 0.72, 0.10, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; nt.links.new(onde.outputs[0], mr.inputs['Value']); nt.links.new(mr.outputs[0], rampe.inputs['Fac'])
    nt.links.new(rampe.outputs['Color'], b.inputs['Base Color'])
    c = cylindre(1.0, 2.5, (0, 0, -0.05), rot=(0, 0, 0), m=m, r2=0.02, seg=96)
    c.rotation_euler = (math.radians(-10), math.radians(7), 0)
    pom = mat('pompon', (0.10, 0.45, 0.80), 0.9, **{'Sheen Weight': 1.0})
    s = sphere(0.24, (0.16, -0.22, 1.24), m=pom); 
    dm = s.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('n', 'CLOUDS'); tx.noise_scale = 0.05; dm.texture = tx; dm.strength = 0.09
    # frange du bas
    fr = mat('frange', (0.10, 0.45, 0.80), 0.8)
    t = tore(1.0, 0.085, (0.0, 0.0, -1.3), rot=(math.radians(-10), math.radians(7), 0), m=fr)
    t.location = (-0.16, 0.22, -1.27)
    rendu(sc, d + '/chapeau.png')

def ballon(d):
    sc = neuf(400, 520, 2.6)
    m = mat('latex', (0.80, 0.03, 0.06), 0.16, **{'Coat Weight': 0.5, 'Coat Roughness': 0.05, 'Transmission Weight': 0.0})
    s = sphere(1.0, (0, 0, 0.32), ech=(1.0, 1.0, 1.18), m=m, seg=64)
    # le bas se resserre vers le nœud
    cylindre(0.16, 0.24, (0, 0, -0.98), rot=(0, 0, 0), m=m, r2=0.05)
    tore(0.085, 0.045, (0, 0, -1.12), rot=(0, 0, 0), m=m)
    rendu(sc, d + '/ballon.png')

def perle(d):
    sc = neuf(160, 240, 1.2)
    m = mat('nacre', (0.93, 0.90, 0.84), 0.16, **{'Coat Weight': 1.0, 'Coat Roughness': 0.1, 'Sheen Weight': 0.3})
    sphere(0.42, (0, 0, -0.28), ech=(1, 1, 1.12), m=m)
    orr = mat('or', (0.95, 0.70, 0.28), 0.25, 1.0)
    cylindre(0.035, 0.5, (0, 0, 0.42), rot=(0, 0, 0), m=orr)
    sphere(0.085, (0, 0, 0.19), m=orr, seg=24)
    rendu(sc, d + '/perle.png')

def montre(d):
    sc = neuf(300, 640, 2.4)
    cuir = mat('cuir', (0.16, 0.07, 0.03), 0.55)
    orr = mat('or', (0.95, 0.70, 0.28), 0.2, 1.0)
    email = mat('email', (0.93, 0.91, 0.84), 0.25)
    noir = mat('noir', (0.02, 0.02, 0.02), 0.4)
    # bracelet : une bande qui s'incurve vers l'arrière en haut et en bas, comme autour d'un poignet
    bpy.ops.mesh.primitive_cylinder_add(radius=2.2, depth=0.62, location=(0, 2.02, 0), rotation=(0, math.radians(90), 0), vertices=96); br = bpy.context.object
    for p in br.data.polygons: p.use_smooth = True
    br.data.materials.append(cuir)
    cylindre(0.60, 0.16, (0, -0.24, 0), m=orr)
    cylindre(0.50, 0.17, (0, -0.25, 0), m=email)
    for ang, lg, ep in ((35, 0.30, 0.035), (-70, 0.42, 0.025)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.sin(math.radians(ang)) * lg / 2, -0.345, math.cos(math.radians(ang)) * lg / 2)); a = bpy.context.object
        a.scale = (ep, 0.01, lg); a.rotation_euler = (0, math.radians(ang), 0); a.data.materials.append(noir)
    for k in range(12):
        a = math.radians(k * 30)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.sin(a) * 0.42, -0.34, math.cos(a) * 0.42)); t = bpy.context.object; t.scale = (0.02, 0.01, 0.07 if k % 3 == 0 else 0.04); t.rotation_euler = (0, a, 0); t.data.materials.append(noir)
    cylindre(0.05, 0.14, (0.66, -0.2, 0), rot=(0, math.radians(90), 0), m=orr)
    rendu(sc, d + '/montre.png')

# ---------------------------------------------------------------- les accessoires des personnages (roles.js)
def tricorne(d):
    """Le bicorne du capitaine, vu de face : un grand croissant galonné d'or dont les pointes tombent sur les oreilles (il cache le béret)."""
    import bmesh
    sc = neuf(1100, 760, 4.3)
    cuir = mat('feutre', (0.014, 0.012, 0.012), 0.55, **{'Sheen Weight': 0.25})
    orr = mat('or', (0.92, 0.66, 0.22), 0.28, 1.0)
    bas = lambda u: 0.05 - 1.05 * abs(u) ** 1.7
    haut = lambda u: bas(u) + 1.15 * max(0.0, 1 - abs(u) ** 6.0) ** 0.5 + 0.03
    bm = bmesh.new(); N, M = 64, 10; g = []
    for i in range(N + 1):
        u = -1 + 2 * i / N; lg = []
        for j in range(M + 1):
            v = j / M; z = bas(u) + (haut(u) - bas(u)) * v
            y = -0.55 * (1 - u * u) - 0.10 * math.sin(v * math.pi) + 0.22 * v     # bombé vers nous, le haut part vers l'arrière
            lg.append(bm.verts.new((u * 1.95, y, z)))
        g.append(lg)
    for i in range(N):
        for j in range(M): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    me = bpy.data.meshes.new('bord'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('bord', me); sc.collection.objects.link(o)
    o.data.materials.append(cuir); sd = o.modifiers.new('e', 'SOLIDIFY'); sd.thickness = 0.09; lisse(o, 1)
    # galon doré le long du bord du haut
    cu = bpy.data.curves.new('galon', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.038; cu.bevel_resolution = 4
    sp = cu.splines.new('POLY'); P = 80; sp.points.add(P)
    for i in range(P + 1):
        u = -0.985 + 1.97 * i / P; sp.points[i].co = (u * 1.95, -0.55 * (1 - u * u) + 0.22 - 0.06, haut(u) - 0.035, 1)
    oc = bpy.data.objects.new('galon', cu); sc.collection.objects.link(oc); oc.data.materials.append(orr)
    # cocarde
    cylindre(0.17, 0.05, (0.0, -0.66, 0.62), m=orr); sphere(0.08, (0.0, -0.72, 0.62), m=mat('rubis', (0.6, 0.02, 0.04), 0.15))
    rendu(sc, d + '/tricorne.png')

def toque(d):
    sc = neuf(600, 760, 3.0)
    blanc = mat('toile', (0.93, 0.92, 0.88), 0.85, **{'Sheen Weight': 0.4})
    cylindre(0.72, 1.25, (0, 0, -0.75), rot=(0, 0, 0), m=blanc, seg=96)
    for k in range(9):
        a = k / 9 * math.tau; sphere(0.50, (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.30 + 0.05 * math.sin(k * 2.3)), (1, 1, 0.82), blanc)
    sphere(0.75, (0, 0, 0.52), (1, 1, 0.7), blanc)
    # plis de la bande
    for k in range(26):
        a = k / 26 * math.tau; cylindre(0.035, 1.15, (math.cos(a) * 0.715, math.sin(a) * 0.715, -0.78), rot=(0, 0, 0), m=blanc, seg=12)
    for o in sc.objects:
        if o.type == 'MESH': o.rotation_euler = (math.radians(-8), math.radians(-6), 0)
    rendu(sc, d + '/toque.png')

def couronne(d):
    sc = neuf(640, 520, 3.0)
    orr = mat('or', (0.95, 0.70, 0.25), 0.24, 1.0)
    rubis = mat('rubis', (0.65, 0.02, 0.05), 0.08, 0.0); saphir = mat('saphir', (0.03, 0.10, 0.60), 0.08, 0.0); perle_ = mat('perle', (0.93, 0.90, 0.84), 0.2)
    import bmesh
    bm = bmesh.new(); N = 120; R = 1.0; anneaux = [[], []]
    for i in range(N):
        a = i / N * math.tau; p = (i / N * 8) % 1.0; h = 0.28 + 0.62 * (1 - abs(2 * p - 1)) ** 1.25      # huit pointes
        anneaux[0].append(bm.verts.new((math.cos(a) * R, math.sin(a) * R, -0.45)))
        anneaux[1].append(bm.verts.new((math.cos(a) * R * 1.06, math.sin(a) * R * 1.06, h - 0.2)))
    for i in range(N): bm.faces.new((anneaux[0][i], anneaux[0][(i + 1) % N], anneaux[1][(i + 1) % N], anneaux[1][i]))
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); o.data.materials.append(orr)
    sd = o.modifiers.new('e', 'SOLIDIFY'); sd.thickness = 0.06
    for p in o.data.polygons: p.use_smooth = True
    tore(1.0, 0.07, (0, 0, -0.45), rot=(0, 0, 0), m=orr); tore(1.02, 0.045, (0, 0, -0.18), rot=(0, 0, 0), m=orr)
    for k in range(8):
        a = (k + 0.5) / 8 * math.tau; sphere(0.085, (math.cos(a) * 1.06, math.sin(a) * 1.06, 0.74), m=perle_)
        b = k / 8 * math.tau; sphere(0.10, (math.cos(b) * 1.02, math.sin(b) * 1.02, -0.31), (1, 1, 1.25), rubis if k % 2 else saphir)
    for o in list(sc.objects):
        if o.type == 'MESH':
            o.rotation_euler.rotate_axis('Z', math.radians(11))
    pv = bpy.data.objects.new('pivot', None); sc.collection.objects.link(pv)
    for o in sc.objects:
        if o.type == 'MESH': o.parent = pv
    pv.rotation_euler = (math.radians(-14), math.radians(-9), 0)
    rendu(sc, d + '/couronne.png')

def monocle(d):
    sc = neuf(360, 360, 2.6)
    orr = mat('or', (0.95, 0.72, 0.30), 0.22, 1.0)
    tore(1.0, 0.085, m=orr); tore(0.16, 0.045, (1.12, 0, -0.42), m=orr)
    rendu(sc, d + '/monocle.png')

def pipe(d):
    sc = neuf(640, 420, 3.6)
    bois = mat('bruyere', (0.22, 0.07, 0.03), 0.3); noir = mat('ebonite', (0.015, 0.012, 0.01), 0.25); orr = mat('or', (0.9, 0.68, 0.3), 0.25, 1.0)
    cendre = mat('braise', (0.9, 0.25, 0.03), 0.9, **{'Emission Color': (1.0, 0.3, 0.05, 1), 'Emission Strength': 2.5})
    q = (0, math.radians(90), 0)
    cylindre(0.11, 1.9, (-0.55, 0, -0.30), rot=q, m=noir, r2=0.075)
    cylindre(0.135, 0.12, (0.44, 0, -0.30), rot=q, m=orr)
    cylindre(0.13, 0.50, (0.74, 0, -0.30), rot=q, m=bois)
    sphere(0.40, (1.12, 0, -0.30), (1, 1, 1.2), bois)
    cylindre(0.40, 0.42, (1.12, 0, 0.05), rot=(0, 0, 0), m=bois, r2=0.36)
    cylindre(0.29, 0.03, (1.12, 0, 0.262), rot=(0, 0, 0), m=cendre)
    rendu(sc, d + '/pipe.png')

def tetine(d):
    sc = neuf(420, 520, 2.8)
    bleu = mat('plastique', (0.35, 0.62, 0.90), 0.3); blanc = mat('ivoire', (0.95, 0.94, 0.90), 0.3)
    o = cylindre(1.0, 0.16, (0, 0, 0.35), m=bleu); o.scale = (1, 1, 0.66)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.06; bv.segments = 4
    sphere(0.34, (0, -0.12, 0.35), (1, 0.6, 1), blanc)
    for x in (-0.62, 0.62): cylindre(0.09, 0.2, (x, -0.02, 0.35), m=mat('trou', (0.05, 0.08, 0.15), 0.6))
    tore(0.46, 0.075, (0, -0.16, -0.22), rot=(math.radians(72), 0, 0), m=blanc)
    rendu(sc, d + '/tetine.png')

def anneau(d):
    sc = neuf(260, 260, 2.6)
    tore(0.9, 0.11, rot=(math.radians(90), 0, math.radians(28)), m=mat('or', (0.98, 0.74, 0.28), 0.18, 1.0))
    rendu(sc, d + '/anneau.png')

if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    tous = dict(nez=nez, lunettes=lunettes, chapeau=chapeau, ballon=ballon, perle=perle, montre=montre, tricorne=tricorne, toque=toque, couronne=couronne, monocle=monocle, pipe=pipe, tetine=tetine, anneau=anneau)
    for n in (sys.argv[2:] or tous): tous[n](d)
