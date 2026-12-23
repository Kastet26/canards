"""Outils communs aux images calculées de « Vaisseau en détresse » (Blender en module Python : pip install bpy).
Tout est modélisé ici, par programme : formes simples, biseaux, matières à panneaux et usure. Vue de dessus, nez vers +Y."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

PI = math.pi


def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'AUTO'
    return s


# ---------- matières ----------
def _mix(N, L, mode, fac, a, b):
    m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = mode
    for k, v in ((0, fac), (6, a), (7, b)):
        if hasattr(v, 'links') or hasattr(v, 'is_linked'):
            L.new(v, m.inputs[k])
        else:
            m.inputs[k].default_value = v if k == 0 else (*v, 1) if len(v) == 3 else v
    return m.outputs[2]


def _rampe(N, L, src, stops):
    r = N.new('ShaderNodeValToRGB'); L.new(src, r.inputs[0])
    e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for el, (p, c) in zip(e, stops):
        el.position = p; el.color = (c, c, c, 1) if isinstance(c, (int, float)) else (*c, 1)
    return r.outputs[0]


def peinture(nom, base, rug=.5, metal=.0, panneaux=1.0, lignes=1.0, usure=1.0, bosse=.3, larg=.62, haut=.3, tons=.72):
    """Tôle peinte : grands et petits panneaux mêlés (vus de dessus), tons inégaux, coulures, éclats aux arêtes."""
    m = bpy.data.materials.new(nom); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); oi = N.new('ShaderNodeObjectInfo')
    # décalage par objet : deux pièces voisines n'ont pas le même calepinage
    dec = N.new('ShaderNodeVectorMath'); dec.operation = 'ADD'; L.new(tc.outputs['Object'], dec.inputs[0])
    sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs[0].default_value = (7.3, 3.1, 0); L.new(oi.outputs['Random'], sc.inputs['Scale']); L.new(sc.outputs[0], dec.inputs[1])
    def brique(ech, lg, ht, mort, dx):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (dx, dx * .37, 0); L.new(dec.outputs[0], mp.inputs['Vector'])
        br = N.new('ShaderNodeTexBrick'); L.new(mp.outputs[0], br.inputs['Vector'])
        br.inputs['Scale'].default_value = ech; br.inputs['Mortar Size'].default_value = mort; br.inputs['Mortar Smooth'].default_value = .25
        br.inputs['Bias'].default_value = 0; br.inputs['Brick Width'].default_value = lg; br.inputs['Row Height'].default_value = ht; br.offset = .5; br.squash = 1.6; br.squash_frequency = 3
        br.inputs['Color1'].default_value = (*base, 1); br.inputs['Color2'].default_value = (*[x * tons for x in base], 1); br.inputs['Mortar'].default_value = (*[x * .16 for x in base], 1)
        return br
    A = brique(panneaux, larg, haut, .007 * lignes, 0); B = brique(panneaux * 2.6, larg * .8, haut * 1.4, .011 * lignes, .31)
    n0 = N.new('ShaderNodeTexNoise'); n0.inputs['Scale'].default_value = .55; n0.inputs['Detail'].default_value = 2; L.new(dec.outputs[0], n0.inputs['Vector'])
    msk = _rampe(N, L, n0.outputs[0], [(.52, 0.), (.56, 1.)])
    col = _mix(N, L, 'MIX', msk, A.outputs['Color'], B.outputs['Color'])
    fac = N.new('ShaderNodeMix'); L.new(msk, fac.inputs[0]); L.new(A.outputs['Fac'], fac.inputs[2]); L.new(B.outputs['Fac'], fac.inputs[3]); fac = fac.outputs[0]
    # grandes nuances et crasse
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .9; n1.inputs['Detail'].default_value = 8; L.new(dec.outputs[0], n1.inputs['Vector'])
    col = _mix(N, L, 'MULTIPLY', .6 * usure, col, _rampe(N, L, n1.outputs[0], [(.3, .5), (.7, 1.)]))
    # coulures le long du vaisseau
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, .3, 1); L.new(dec.outputs[0], mp.inputs['Vector'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.5; n2.inputs['Detail'].default_value = 5; L.new(mp.outputs[0], n2.inputs['Vector'])
    col = _mix(N, L, 'MULTIPLY', .45 * usure, col, _rampe(N, L, n2.outputs[0], [(.42, .45), (.62, 1.)]))
    # éclats de peinture sur les arêtes : le métal nu apparaît
    ge = N.new('ShaderNodeNewGeometry'); n3 = N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 9; n3.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n3.inputs['Vector'])
    pm = N.new('ShaderNodeMath'); pm.operation = 'MULTIPLY'; L.new(_rampe(N, L, ge.outputs['Pointiness'], [(.53, 0.), (.6, 1.)]), pm.inputs[0]); L.new(_rampe(N, L, n3.outputs[0], [(.5, 0.), (.62, 1.)]), pm.inputs[1])
    ec = N.new('ShaderNodeMath'); ec.operation = 'MULTIPLY'; L.new(pm.outputs[0], ec.inputs[0]); ec.inputs[1].default_value = .55 * usure
    col = _mix(N, L, 'MIX', ec.outputs[0], col, (.34, .35, .37))
    L.new(col, b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    # relief : joints creusés, grain
    n4 = N.new('ShaderNodeTexNoise'); n4.inputs['Scale'].default_value = 40; n4.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], n4.inputs['Vector'])
    h = N.new('ShaderNodeMath'); h.operation = 'MULTIPLY_ADD'; L.new(fac, h.inputs[0]); h.inputs[1].default_value = -1.; L.new(_m(N, L, n4.outputs[0], .04), h.inputs[2])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bosse; bu.inputs['Distance'].default_value = .05; L.new(h.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def _m(N, L, src, k):
    q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(src, q.inputs[0]); q.inputs[1].default_value = k; return q.outputs[0]


def metal(nom, base, rug=.4, met=.9, grain=.2):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 6; n.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], n.inputs['Vector'])
    L.new(_mix(N, L, 'MULTIPLY', .6, base, _rampe(N, L, n.outputs[0], [(.3, .5), (.7, 1.)])), b.inputs['Base Color'])
    L.new(_rampe(N, L, n.outputs[0], [(.3, rug * .7), (.7, min(1, rug * 1.4))]), b.inputs['Roughness'])
    b.inputs['Metallic'].default_value = met
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; L.new(tc.outputs['Object'], n2.inputs['Vector'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grain; bu.inputs['Distance'].default_value = .02; L.new(n2.outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def feuille_or(nom='or'):
    """Isolant doré froissé des réservoirs."""
    m = bpy.data.materials.new(nom); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (.72, .43, .09, 1); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .3
    tc = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = 7; v.inputs['Detail'].default_value = 3; v.inputs['Roughness'].default_value = .65; L.new(tc.outputs['Object'], v.inputs['Vector'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .7; bu.inputs['Distance'].default_value = .08; L.new(_rampe(N, L, v.outputs[0], [(.35, 0.), (.5, 1.), (.65, 0.)]), bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def panneau_solaire(nom='solaire'):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick'); L.new(tc.outputs['Object'], br.inputs['Vector'])
    br.offset = 0; br.inputs['Scale'].default_value = 3.6; br.inputs['Mortar Size'].default_value = .018; br.inputs['Brick Width'].default_value = .5; br.inputs['Row Height'].default_value = .5
    br.inputs['Bias'].default_value = 0; br.inputs['Color1'].default_value = (.008, .018, .06, 1); br.inputs['Color2'].default_value = (.014, .03, .095, 1); br.inputs['Mortar'].default_value = (.3, .32, .36, 1)
    L.new(br.outputs['Color'], b.inputs['Base Color']); b.inputs['Metallic'].default_value = .3
    L.new(_rampe(N, L, br.outputs['Fac'], [(0, .2), (1, .5)]), b.inputs['Roughness'])
    b.inputs['Coat Weight'].default_value = .6
    return m


def lumiere(nom, coul, force, groupe):
    """Matière qui éclaire ; « groupe » sert à allumer une famille à la fois (fenêtres, alarme, moteurs)."""
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[c * .12 for c in coul], 1); b.inputs['Roughness'].default_value = .25
    b.inputs['Emission Color'].default_value = (*coul, 1); b.inputs['Emission Strength'].default_value = force
    m['groupe'] = groupe; m['force'] = force
    return m


def verre(nom='verre'):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (.02, .05, .08, 1); b.inputs['Roughness'].default_value = .06; b.inputs['Metallic'].default_value = .6; b.inputs['Coat Weight'].default_value = 1
    return m


def allume(groupes):
    """Ne laisse éclairer que les groupes cités."""
    for m in bpy.data.materials:
        if 'groupe' in m:
            m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = m['force'] if m['groupe'] in groupes else 0


# ---------- formes ----------
def _fin(o, mat, biseau=.03, lisse=False, seg=2):
    if mat: o.data.materials.append(mat)
    if biseau:
        bv = o.modifiers.new('b', 'BEVEL'); bv.width = biseau; bv.segments = seg; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
    if lisse:
        for p in o.data.polygons: p.use_smooth = True
    return o


def objet(nom, verts, faces, mat=None, biseau=.03, lisse=False):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o)
    return _fin(o, mat, biseau, lisse)


def boite(nom, t, pos, mat, biseau=.03, rot=(0, 0, 0)):
    x, y, z = t[0] / 2, t[1] / 2, t[2] / 2
    V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    o = objet(nom, V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, biseau)
    o.location = pos; o.rotation_euler = rot
    return o


def tronc(nom, bas, haut, z0, z1, pos, mat, biseau=.03, dec=(0, 0), rot=(0, 0, 0)):
    """Boîte à flancs inclinés : rectangle « bas » (lx, ly) à z0, rectangle « haut » à z1, décalé de dec."""
    a, b = bas[0] / 2, bas[1] / 2; c, d = haut[0] / 2, haut[1] / 2; e, f = dec
    V = [(-a, -b, z0), (a, -b, z0), (a, b, z0), (-a, b, z0), (-c + e, -d + f, z1), (c + e, -d + f, z1), (c + e, d + f, z1), (-c + e, d + f, z1)]
    o = objet(nom, V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, biseau)
    o.location = pos; o.rotation_euler = rot
    return o


def lisse_angle(o, deg=40):
    for p in o.data.polygons: p.use_smooth = True
    try: o.data.set_sharp_from_angle(angle=math.radians(deg))
    except Exception: pass


def cyl(nom, r, l, pos, mat, axe='Y', r2=None, n=40, biseau=.02, lisse=True):
    """Cylindre ou cône tronqué le long de l'axe donné (r à l'arrière ou en bas, r2 à l'avant ou en haut)."""
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=l, location=pos)
    o = bpy.context.object; o.name = nom
    o.rotation_euler = {'Y': (-PI / 2, 0, 0), 'X': (0, PI / 2, 0), 'Z': (0, 0, 0)}[axe]
    _fin(o, mat, biseau, False)
    if lisse: lisse_angle(o)
    return o


def boule(nom, r, pos, mat, ech=(1, 1, 1), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=pos)
    o = bpy.context.object; o.name = nom; o.scale = ech
    for p in o.data.polygons: p.use_smooth = True
    if mat: o.data.materials.append(mat)
    return o


def prisme(nom, contour, z0, z1, mat, biseau=.03):
    """Plaque : contour (x, y) vu de dessus, entre z0 et z1."""
    n = len(contour); V = [(x, y, z0) for x, y in contour] + [(x, y, z1) for x, y in contour]
    F = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return objet(nom, V, F, mat, biseau)


def coque(nom, stations, mat, biseau=.05, plat=.62, epaule=.38, ventre=.8):
    """Fuselage : sections octogonales (y, demi-largeur, hauteur) reliées entre elles."""
    V = []; F = []
    for y, w, h in stations:
        V += [(w, y, -.3 * h), (w, y, epaule * h), (plat * w, y, h), (-plat * w, y, h), (-w, y, epaule * h), (-w, y, -.3 * h), (-.6 * w, y, -ventre * h), (.6 * w, y, -ventre * h)]
    n = len(stations)
    for i in range(n - 1):
        for k in range(8):
            a = i * 8 + k; b = i * 8 + (k + 1) % 8
            F.append((a, b, b + 8, a + 8))
    F.append(tuple(range(8))); F.append(tuple(range((n - 1) * 8, n * 8)))
    return objet(nom, V, F, mat, biseau)


def semis(nom, zones, mats, graine=1, dens=1.0):
    """Petits équipements posés sur des zones plates : (x0, x1, y0, y1, z, nombre). Un objet par matière."""
    R = random.Random(graine); bms = [bmesh.new() for _ in mats]
    for x0, x1, y0, y1, z, nb in zones:
        for _ in range(int(nb * dens)):
            k = R.choices(range(len(mats)), weights=[5, 3, 1][:len(mats)])[0]
            lx = R.choice([.12, .18, .25, .35, .5]); ly = R.choice([.12, .2, .3, .45, .7]); lz = R.choice([.04, .06, .1, .16])
            if R.random() < .5: lx, ly = min(lx, ly), max(lx, ly) * 1.3
            x = R.uniform(x0 + lx / 2, max(x0 + lx / 2, x1 - lx / 2)); y = R.uniform(y0 + ly / 2, max(y0 + ly / 2, y1 - ly / 2))
            m = Matrix.Translation((x, y, z + lz / 2)) @ Matrix.Diagonal((lx, ly, lz, 1))
            bmesh.ops.create_cube(bms[k], size=1, matrix=m)
    out = []
    for bm, mt in zip(bms, mats):
        me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); out.append(_fin(o, mt, .012, False, 1))
    return out


def texte(nom, s, pos, taille, mat, rot=0, ep=.006):
    cu = bpy.data.curves.new(nom, 'FONT'); cu.body = s; cu.size = taille; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = ep
    o = bpy.data.objects.new(nom, cu); bpy.context.scene.collection.objects.link(o); o.location = pos; o.rotation_euler = (0, 0, rot); o.data.materials.append(mat)
    return o


# ---------- prise de vue ----------
def camera(larg, haut, centre=(0, 0), z=40):
    s = bpy.context.scene
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = max(larg, haut); cd.clip_end = 200
    c = bpy.data.objects.new('cam', cd); s.collection.objects.link(c); c.location = (centre[0], centre[1], z); s.camera = c
    return c


def soleil(force=4., az=135, el=48, angle=3, coul=(1, .96, .9)):
    """az : d'où vient la lumière, en degrés depuis +X dans le plan (135 = d'en haut à gauche de l'image)."""
    ld = bpy.data.lights.new('soleil', 'SUN'); ld.energy = force; ld.angle = math.radians(angle); ld.color = coul
    o = bpy.data.objects.new('soleil', ld); bpy.context.scene.collection.objects.link(o)
    d = Vector((math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return o


def monde(force=.25, haut=(.55, .65, .9), bas=(.2, .22, .3)):
    w = bpy.data.worlds.new('monde'); bpy.context.scene.world = w; w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0])
    r = N.new('ShaderNodeValToRGB'); L.new(sp.outputs['Z'], r.inputs[0]); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (*bas, 1); r.color_ramp.elements[1].position = 1; r.color_ramp.elements[1].color = (*haut, 1)
    L.new(r.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = force
    return w


def rendu(chemin, px, py, ech=64, vue='AgX', aspect='AgX - Medium High Contrast', expo=0., bruit=True):
    s = bpy.context.scene; r = s.render
    r.resolution_x = px; r.resolution_y = py; r.resolution_percentage = 100; r.film_transparent = True
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
    s.cycles.samples = ech; s.cycles.use_denoising = bruit; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02
    s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3
    s.view_settings.view_transform = vue; s.view_settings.exposure = expo
    try: s.view_settings.look = aspect if vue == 'AgX' else 'None'
    except Exception: pass
    r.filepath = chemin
    bpy.ops.render.render(write_still=True)
