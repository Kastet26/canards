"""Le train miniature : les outils communs des images (Blender, module Python bpy). 1 unité = 1 cm, vu de dessus ; les maisons sont vues un peu penchées, la façade vers le bas de l'image.
   Chaque objet donne deux images : nom.png (de jour) et nomL.png (seulement ses lumières, ajoutées la nuit)."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'outils'))
from socle import *
import bmesh
LUEURS = []      # (matériau, force de jour, force de nuit)
LAMPES = []      # points lumineux allumés la nuit seulement
FILTRE = [None]

def scene(larg, haut, px, ech, penche=0, soleil=2.2, ciel=.95):
    LUEURS.clear(); LAMPES.clear()
    s = neuf(larg, haut, px, ech, soleil=soleil, ciel=ciel, couleur_ciel=(.80, .89, 1))
    t = math.radians(penche); c = s.camera; c.location = (0, -200 * math.sin(t), 200 * math.cos(t)); c.rotation_euler = (t, 0, 0)
    if penche:  # le soleil vient de l'avant gauche : la façade est éclairée
        d = Vector((.75, .75, -1.6)).normalized(); bpy.data.objects['soleil'].rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return s

def sort(dossier, nom, nuit=True, decal=(0, 0)):
    s = bpy.context.scene
    s.camera.data.shift_x, s.camera.data.shift_y = decal
    for m, j, n in LUEURS: m.sock(m.p.inputs, 'Emission Strength').default_value = j
    rendu(os.path.join(dossier, nom + '.png'))
    if not nuit: return
    bpy.data.lights['soleil'].energy = 0; w = s.world.node_tree.nodes.get('Background') or next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND'); w.inputs[1].default_value = 0
    for m, j, n in LUEURS: m.sock(m.p.inputs, 'Emission Strength').default_value = n
    for (p, e, c, r) in LAMPES:
        l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; s.collection.objects.link(o)
    s.cycles.samples = int(s.cycles.samples * 1.5); rendu(os.path.join(dossier, nom + 'L.png'))

# ---------- matériaux ----------
def uni(c, rug=.55, metal=0, neige=0, grain=.12, ech=2.2, verni=0):
    """peinture, avec un léger grain ; neige 0..1 : la part des dessus couverte de neige"""
    m = Mat('uni'); g = m.n('ShaderNodeNewGeometry'); n = m.n('ShaderNodeTexNoise', Scale=ech, Detail=5.0); m.lie(g, 'Position', n, 'Vector')
    a = lin(c); r = m.rampe((.3, tuple(x * (1 - grain * 1.6) for x in a)), (.72, tuple(min(1, x * (1 + grain)) for x in a))); m.lie(n, 0, r, 'Fac')
    m.set(Roughness=rug, Metallic=metal)
    if verni: m.sock(m.p.inputs, 'Coat Weight').default_value = verni
    if not neige: m.lie(r, 0, m.p, 'Base Color'); return m
    n2 = m.n('ShaderNodeTexNoise', Scale=.55, Detail=7.0, Roughness=.62); m.lie(g, 'Position', n2, 'Vector'); s = m.n('ShaderNodeSeparateXYZ'); m.lie(g, 'Normal', s, 0)
    h = m.rampe((.55, (0, 0, 0)), (.9, (1, 1, 1))); m.lie(s, 2, h, 'Fac'); k = .62 - .26 * neige; q = m.rampe((k, (0, 0, 0)), (k + .10, (1, 1, 1))); m.lie(n2, 0, q, 'Fac')
    x = m.melange('MULTIPLY', 1); m.lie(h, 0, x, 1); m.lie(q, 0, x, 2); y = m.melange(); m.lie(x, 0, y, 0); m.lie(r, 0, y, 1); y.inputs[2].default_value = (.86, .91, .98, 1); m.lie(y, 0, m.p, 'Base Color')
    b = m.n('ShaderNodeBump', Strength=.6, Distance=.12); m.lie(x, 0, b, 'Height'); m.lie(b, 0, m.p, 'Normal'); return m

def neige():
    m = Mat('neige'); g = m.n('ShaderNodeNewGeometry'); n = m.n('ShaderNodeTexNoise', Scale=1.1, Detail=8.0, Roughness=.6); m.lie(g, 'Position', n, 'Vector')
    r = m.rampe((.25, (.70, .78, .90)), (.7, (.90, .94, .99))); m.lie(n, 0, r, 'Fac'); m.lie(r, 0, m.p, 'Base Color'); m.set(Roughness=.62)
    b = m.n('ShaderNodeBump', Strength=.35, Distance=.25); m.lie(n, 0, b, 'Height'); m.lie(b, 0, m.p, 'Normal')
    m.sock(m.p.inputs, 'Subsurface Weight').default_value = .25; m.sock(m.p.inputs, 'Subsurface Radius').default_value = (.25, .35, .5); return m

def lueur(c, jour=.5, nuit=9, base='#33261a'):
    m = Mat('lueur'); m.set(Base_Color=(*lin(base), 1), Roughness=.25); m.sock(m.p.inputs, 'Emission Color').default_value = (*lin(c), 1); LUEURS.append((m, jour, nuit)); return m

def lampe(p, e=30, c=(1, .68, .34), r=.2): LAMPES.append((p, e, c, r))

def bois(c, sens='X'):
    m = Mat('bois'); g = m.n('ShaderNodeNewGeometry'); mp = m.n('ShaderNodeMapping'); m.lie(g, 'Position', mp, 'Vector'); mp.inputs['Scale'].default_value = {'X': (.5, 7, 7), 'Y': (7, .5, 7), 'Z': (7, 7, .5)}[sens]
    n = m.n('ShaderNodeTexNoise', Scale=1.0, Detail=6.0); m.lie(mp, 0, n, 'Vector'); a = lin(c); r = m.rampe((.3, tuple(x * .55 for x in a)), (.7, tuple(min(1, x * 1.15) for x in a))); m.lie(n, 0, r, 'Fac'); m.lie(r, 0, m.p, 'Base Color'); m.set(Roughness=.75)
    b = m.n('ShaderNodeBump', Strength=.4, Distance=.05); m.lie(n, 0, b, 'Height'); m.lie(b, 0, m.p, 'Normal'); return m

def pierre(c='#8f8a86', taille=1.7):
    m = Mat('pierre'); g = m.n('ShaderNodeNewGeometry'); v = m.n('ShaderNodeTexVoronoi', {'feature': 'DISTANCE_TO_EDGE'}, Scale=taille); m.lie(g, 'Position', v, 'Vector'); w = m.n('ShaderNodeTexVoronoi', Scale=taille); m.lie(g, 'Position', w, 'Vector')
    a = lin(c); r = m.rampe((0, tuple(x * .45 for x in a)), (.08, a)); m.lie(v, 0, r, 'Fac'); x = m.melange('MULTIPLY', .45); m.lie(r, 0, x, 1); bw = m.n('ShaderNodeRGBToBW'); m.lie(w, 'Color', bw, 0); m.lie(bw, 0, x, 2); m.lie(x, 0, m.p, 'Base Color'); m.set(Roughness=.85)
    b = m.n('ShaderNodeBump', Strength=.5, Distance=.1); m.lie(r, 0, b, 'Height'); m.lie(b, 0, m.p, 'Normal'); return m

# ---------- formes ----------
def biseau(o, b, seg=2):
    if b: d = o.modifiers.new('b', 'BEVEL'); d.width = b; d.segments = seg; d.limit_method = 'ANGLE'
    return o
def boite(m, x0, x1, y0, y1, z0, z1, b=.05, rot=(0, 0, 0)):
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); a, d, h = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
    V = [(sx * a, sy * d, sz * h) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    return biseau(pose(maille('boite', V, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m, False), c, rot), b)
def cyl(m, p, q, r, r2=None, n=28, ferme=True, lisse=True):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); r2 = r if r2 is None else r2
    V = [p + (u * math.cos(k * 2 * math.pi / n) + v * math.sin(k * 2 * math.pi / n)) * r for k in range(n)] + [q + (u * math.cos(k * 2 * math.pi / n) + v * math.sin(k * 2 * math.pi / n)) * r2 for k in range(n)]
    F = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]; o = pose(maille('cyl', V, F, m, lisse))
    if ferme: pose(maille('fond', V[:n], [tuple(range(n))[::-1]], m, False)); pose(maille('fond', V[n:], [tuple(range(n))], m, False))
    return o
def boule(m, p, r, n=4, rot=(0, 0, 0)):
    V, F = ico(n); r = (r,) * 3 if isinstance(r, (int, float)) else r; return pose(maille('boule', V, F, m), p, rot, r)
def extrude(m, prof, y0, y1, b=.04, lisse=False):
    """profil (x,z) étiré selon y"""
    n = len(prof); V = [(x, y0, z) for x, z in prof] + [(x, y1, z) for x, z in prof]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)]
    return biseau(pose(maille('ext', V, F, m, lisse)), b)
def extrude_x(m, prof, x0, x1, b=.04, lisse=False):
    n = len(prof); V = [(x0, y, z) for y, z in prof] + [(x1, y, z) for y, z in prof]; F = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    return biseau(pose(maille('ext', V, F, m, lisse)), b)
def coussin(m, coin, u, v, ep, nu=26, nv=26, graine=0, bosse=.12, rond=.35):
    """une couche de neige épaisse posée sur un pan : coin + u*a + v*b, bords arrondis et irréguliers"""
    coin, u, v = Vector(coin), Vector(u), Vector(v); n = u.cross(v).normalized(); n = n if n.z > 0 else -n; V, F = [], []; lu, lv = u.length, v.length
    for i in range(nu + 1):
        for j in range(nv + 1):
            a, b = i / nu, j / nv; d = min(a * lu, (1 - a) * lu, b * lv, (1 - b) * lv); p = coin + u * a + v * b; h = ep * min(1, max(0, d / rond)) ** .5; k = noise.noise(p * .55 + Vector((graine * 7.7, 3, 0)))
            e = noise.noise(p * 1.1 + Vector((graine * 3.1, 9, 4))) * .16 if d < .01 else 0; V.append(p + n * (h * (1 + bosse * 2.2 * k) + .01) + (u.normalized() * e if a in (0, 1) else v.normalized() * e))
    for i in range(nu):
        for j in range(nv): q = i * (nv + 1) + j; F.append((q, q + nv + 1, q + nv + 2, q + 1))
    return pose(maille('neige', V, F, m))
def butte(m, x, y, rx, ry, h, graine=0, n=30):
    """un tas de neige au pied d'un mur"""
    V, F = [(x, y, h)], []
    for k in range(1, 9):
        for i in range(n):
            a = i * 2 * math.pi / n; q = k / 8; w = 1 + .16 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, graine * 5.1))); V.append((x + math.cos(a) * rx * q * w, y + math.sin(a) * ry * q * w, h * (1 - q * q) ** 1.5 + .012 * (8 - k)))
    F += [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for k in range(7):
        for i in range(n): a, b = 1 + k * n + i, 1 + k * n + (i + 1) % n; F.append((a, a + n, b + n, b))
    return pose(maille('butte', V, F, m))
