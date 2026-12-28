# Le cadre doré du tableau vivant : un relief calculé (moulures, entrelacs, perles, rosaces d'angle),
# rendu par Blender (Cycles) comme une vraie dorure à la feuille, patinée.
# L'image est faite pour « border-image » : quatre angles de B pixels et, au milieu de chaque côté,
# une période P de l'ornement, qui se répète sans raccord visible.
# Usage : python3 cadre.py <sortie.png> [échantillons]
import sys, numpy as np, bpy, math

B, P = 220, 220
S = 2 * B + P
K = 2                      # points du relief par pixel
N = S * K

def lisse(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def profil(t):
    """Hauteur de la moulure, du bord extérieur (t = 0) au bord de la toile (t = 1)."""
    h = 0.62 * lisse(0.0, 0.035, t)                                     # chant extérieur
    h += 0.40 * np.sqrt(np.clip(1 - ((t - 0.115) / 0.075) ** 2, 0, 1))  # gros tore
    h -= 0.20 * np.exp(-((t - 0.235) / 0.035) ** 2)                      # gorge
    h -= 0.10 * lisse(0.26, 0.31, t)                                     # la frise est un peu plus basse
    h -= 0.22 * lisse(0.70, 0.80, t)                                     # doucine vers la toile
    h += 0.07 * np.exp(-((t - 0.745) / 0.02) ** 2)                       # filet
    h -= 0.22 * lisse(0.93, 1.0, t)                                      # feuillure
    return h

def entrelacs(s, t):
    """Sur la frise : deux rubans qui se croisent, une fleurette dans chaque œil. s le long du côté, t en travers (0..1)."""
    c = 0.505; A = 0.135; v = (t - c)
    ph = 2 * np.pi * s / P
    h = np.zeros_like(s)
    for sg in (1, -1):
        y = sg * A * np.sin(ph); pente = sg * A * 2 * np.pi / P * np.cos(ph) * B
        d = np.abs(v - y) / np.sqrt(1 + pente ** 2) * B          # distance au ruban, en pixels
        ruban = np.clip(1 - (d / 11.0) ** 2, 0, 1) ** 0.5
        ruban *= 1 - 0.55 * np.exp(-(d / 3.2) ** 2)              # une rainure au milieu du ruban
        dessus = 0.5 + 0.5 * sg * np.cos(ph)                     # lequel passe dessus au croisement
        h = np.maximum(h, ruban * (0.75 + 0.25 * dessus))
    # fleurettes à six pétales, au centre de chaque œil
    for dec in (0.25, 0.75):
        ds = ((s / P - dec + 0.5) % 1.0 - 0.5) * P; dv = v * B
        r = np.hypot(ds, dv); a = np.arctan2(dv, ds)
        petale = np.clip(1 - (r / (15.5 * (0.72 + 0.28 * np.cos(6 * a)))) ** 2, 0, 1) ** 0.6
        coeur = np.clip(1 - (r / 4.6) ** 2, 0, 1) ** 0.5
        h = np.maximum(h, 0.8 * petale * (0.55 + 0.45 * lisse(0, 9, r)) + 0.5 * coeur)
    return h * lisse(0.30, 0.335, t) * lisse(0.705, 0.675, t)

def perles(s, t):
    c = 0.875; pas = P / 10.0
    ds = ((s / pas + 0.5) % 1.0 - 0.5) * pas; dv = (t - c) * B
    return np.sqrt(np.clip(1 - (ds * ds + dv * dv) / 8.6 ** 2, 0, 1))

def cordon(s, t):
    """Torsade sur le gros tore."""
    c = 0.115; v = (t - c) / 0.075
    return 0.5 + 0.5 * np.cos(2 * np.pi * (s / (P / 7.0)) + v * 1.9)

def relief():
    y, x = (np.mgrid[0:N, 0:N] + 0.5) / K
    # distance à chaque bord extérieur
    dg, dd, dh, db = x, S - x, y, S - y
    d = np.minimum(np.minimum(dg, dd), np.minimum(dh, db))
    t = d / B
    horizontal = np.minimum(dh, db) <= np.minimum(dg, dd)       # côtés du haut et du bas
    s = np.where(horizontal, x, y) - B                           # abscisse le long du côté, 0 au début de la période centrale
    h = profil(t)
    orn = 0.105 * entrelacs(s, t) + 0.085 * perles(s, t) * lisse(0.80, 0.84, t) + 0.035 * cordon(s, t) * np.sqrt(np.clip(1 - ((t - 0.115) / 0.075) ** 2, 0, 1))
    # dans les angles, l'ornement s'efface sous une grande rosace
    masque = np.ones_like(h)
    for cx in (B * 0.505, S - B * 0.505):
        for cy in (B * 0.505, S - B * 0.505):
            dx, dy = x - cx, y - cy; r = np.hypot(dx, dy); a = np.arctan2(dy, dx)
            masque *= lisse(34, 50, r)
            feuille = np.clip(1 - (r / (41 * (0.70 + 0.30 * np.abs(np.cos(2 * a))) )) ** 2, 0, 1) ** 0.55
            nerv = 1 - 0.35 * np.exp(-(np.minimum(np.abs(dx - dy), np.abs(dx + dy)) / 3.0) ** 2) * lisse(8, 20, r)
            pet2 = np.clip(1 - (r / (23 * (0.74 + 0.26 * np.cos(8 * a + np.pi / 8)))) ** 2, 0, 1) ** 0.6
            bouton = np.clip(1 - (r / 9.0) ** 2, 0, 1) ** 0.5
            ros = np.maximum(0.13 * feuille * nerv * (0.45 + 0.55 * lisse(0, 34, r)), np.maximum(0.17 * pet2 * (0.6 + 0.4 * lisse(0, 16, r)), 0.24 * bouton))
            h = np.maximum(h, np.where(r < 43, profil(np.full_like(t, 0.5)) + ros, -9))
    h = h + orn * masque
    # hors du cadre (le trou de la toile) : à plat, on le retirera
    h = np.where(t > 1.0, profil(np.array(1.0)), h)
    return h.astype(np.float32), (t <= 1.002)

def scene(h, dedans, sortie, ech):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    HZ = 52.0                                          # hauteur du relief, en pixels
    # un maillage en grille, déplacé par le relief
    import bmesh
    me = bpy.data.meshes.new('cadre')
    n = N
    yy, xx = np.mgrid[0:n, 0:n]
    co = np.stack([(xx + 0.5) / K - S / 2, S / 2 - (yy + 0.5) / K, h * HZ], -1).reshape(-1, 3).astype(np.float32)
    i = (yy[:-1, :-1] * n + xx[:-1, :-1]).reshape(-1)
    faces = np.stack([i, i + n, i + n + 1, i + 1], 1)
    garde = (dedans[:-1, :-1] & dedans[1:, 1:] & dedans[1:, :-1] & dedans[:-1, 1:]).reshape(-1)
    faces = faces[garde]
    me.vertices.add(len(co)); me.vertices.foreach_set('co', co.reshape(-1))
    me.loops.add(len(faces) * 4); me.loops.foreach_set('vertex_index', faces.reshape(-1).astype(np.int32))
    me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start', np.arange(0, len(faces) * 4, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(faces), 4, np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    me.update(); me.validate()
    # creux et arêtes, pour la patine : hauteur moins hauteur floutée
    import cv2
    creux = (h - cv2.GaussianBlur(h, (0, 0), 3.0 * K)) * 0.6 + (h - cv2.GaussianBlur(h, (0, 0), 9.0 * K)) * 0.6
    col = me.color_attributes.new('patine', 'FLOAT_COLOR', 'POINT')
    c = np.zeros((n * n, 4), np.float32); c[:, 0] = np.clip(0.5 + creux.reshape(-1) * 9.5, 0, 1); c[:, 3] = 1
    col.data.foreach_set('color', c.reshape(-1))
    ob = bpy.data.objects.new('cadre', me); sc.collection.objects.link(ob)
    # la dorure
    m = bpy.data.materials.new('or'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    att = nt.nodes.new('ShaderNodeVertexColor'); att.layer_name = 'patine'
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(att.outputs['Color'], sep.inputs['Color'])
    bruit = nt.nodes.new('ShaderNodeTexNoise'); bruit.inputs['Scale'].default_value = 0.035; bruit.inputs['Detail'].default_value = 6
    fin = nt.nodes.new('ShaderNodeTexNoise'); fin.inputs['Scale'].default_value = 0.6; fin.inputs['Detail'].default_value = 3
    # couleur : or, bol rouge sur les arêtes usées, brun dans les creux
    r_creux = nt.nodes.new('ShaderNodeValToRGB'); e = r_creux.color_ramp.elements
    e[0].position = 0.16; e[0].color = (0.030, 0.016, 0.008, 1); e[1].position = 0.50; e[1].color = (0.80, 0.52, 0.17, 1)
    e2 = r_creux.color_ramp.elements.new(0.34); e2.color = (0.30, 0.15, 0.045, 1)
    nt.links.new(sep.outputs[0], r_creux.inputs['Fac'])
    usure = nt.nodes.new('ShaderNodeMath'); usure.operation = 'MULTIPLY'
    r_arete = nt.nodes.new('ShaderNodeValToRGB'); r_arete.color_ramp.elements[0].position = 0.62; r_arete.color_ramp.elements[1].position = 0.80
    nt.links.new(sep.outputs[0], r_arete.inputs['Fac'])
    r_bruit = nt.nodes.new('ShaderNodeValToRGB'); r_bruit.color_ramp.elements[0].position = 0.50; r_bruit.color_ramp.elements[1].position = 0.64
    nt.links.new(bruit.outputs['Fac'], r_bruit.inputs['Fac'])
    nt.links.new(r_arete.outputs['Color'], usure.inputs[0]); nt.links.new(r_bruit.outputs['Color'], usure.inputs[1])
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.inputs['Color2'].default_value = (0.36, 0.085, 0.04, 1)
    nt.links.new(usure.outputs[0], mix.inputs['Fac']); nt.links.new(r_creux.outputs['Color'], mix.inputs['Color1'])
    nt.links.new(mix.outputs['Color'], bs.inputs['Base Color'])
    # métal partout sauf dans la crasse des creux et sur le bol
    r_met = nt.nodes.new('ShaderNodeValToRGB'); r_met.color_ramp.elements[0].position = 0.22; r_met.color_ramp.elements[1].position = 0.46
    nt.links.new(sep.outputs[0], r_met.inputs['Fac'])
    met = nt.nodes.new('ShaderNodeMath'); met.operation = 'SUBTRACT'; met.use_clamp = True
    nt.links.new(r_met.outputs['Color'], met.inputs[0]); nt.links.new(usure.outputs[0], met.inputs[1])
    nt.links.new(met.outputs[0], bs.inputs['Metallic'])
    rug = nt.nodes.new('ShaderNodeMapRange'); rug.inputs['To Min'].default_value = 0.34; rug.inputs['To Max'].default_value = 0.62
    nt.links.new(fin.outputs['Fac'], rug.inputs['Value']); nt.links.new(rug.outputs[0], bs.inputs['Roughness'])
    bosse = nt.nodes.new('ShaderNodeBump'); bosse.inputs['Strength'].default_value = 0.22; bosse.inputs['Distance'].default_value = 1.0
    nt.links.new(fin.outputs['Fac'], bosse.inputs['Height']); nt.links.new(bosse.outputs['Normal'], bs.inputs['Normal'])
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    me.materials.append(m)
    # lumière : un soleil venu d'en haut à gauche (comme dans le tableau), un ciel d'atelier pour les reflets
    def soleil(rx, rz, force, coul, angle):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = force; l.color = coul; l.angle = math.radians(angle)
        o = bpy.data.objects.new('s', l); o.rotation_euler = (math.radians(rx), 0, math.radians(rz)); sc.collection.objects.link(o)
    soleil(52, -42, 2.7, (1.0, 0.93, 0.80), 14)
    soleil(60, 150, 0.55, (0.80, 0.86, 1.0), 40)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; wn = w.node_tree; wn.nodes.clear()
    wo = wn.nodes.new('ShaderNodeOutputWorld'); bg = wn.nodes.new('ShaderNodeBackground')
    geo = wn.nodes.new('ShaderNodeNewGeometry'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(geo.outputs['Incoming'], sx.inputs[0])
    # plus clair vers le haut de la pièce et face au cadre, sombre vers le sol
    ry = wn.nodes.new('ShaderNodeValToRGB'); ee = ry.color_ramp.elements
    ee[0].position = 0.18; ee[0].color = (0.05, 0.035, 0.025, 1); ee[1].position = 0.95; ee[1].color = (1.0, 0.92, 0.80, 1)
    mr = wn.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1
    comb = wn.nodes.new('ShaderNodeMath'); comb.operation = 'ADD'
    my = wn.nodes.new('ShaderNodeMath'); my.operation = 'MULTIPLY'; my.inputs[1].default_value = -0.75
    mxn = wn.nodes.new('ShaderNodeMath'); mxn.operation = 'MULTIPLY'; mxn.inputs[1].default_value = -0.45
    wn.links.new(sx.outputs['Y'], my.inputs[0]); wn.links.new(sx.outputs['X'], mxn.inputs[0])
    wn.links.new(my.outputs[0], comb.inputs[0]); wn.links.new(mxn.outputs[0], comb.inputs[1])
    wn.links.new(comb.outputs[0], mr.inputs['Value']); wn.links.new(mr.outputs[0], ry.inputs['Fac'])
    wn.links.new(ry.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.95
    wn.links.new(bg.outputs[0], wo.inputs['Surface'])
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = S
    co_ = bpy.data.objects.new('c', cam); co_.location = (0, 0, 500); sc.collection.objects.link(co_); sc.camera = co_
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ech; sc.cycles.use_denoising = True
    sc.render.resolution_x = sc.render.resolution_y = S * 2; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = sortie; sc.render.threads_mode = 'AUTO'
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    h, dedans = relief()
    if '--relief' in sys.argv:
        import cv2; cv2.imwrite(sys.argv[1], np.clip(h * 200 + 20, 0, 255).astype(np.uint8)); sys.exit()
    scene(h, dedans, sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 96)
