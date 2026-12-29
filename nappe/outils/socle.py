"""La nappe vivante : le socle commun des images calculées avec Blender (module Python bpy, moteur Cycles).
Tout est vu de dessus, à l'échelle : 1 unité = 1 cm. Le soleil vient toujours du même côté (haut gauche de l'image).
Installer : python3 -m venv v && v/bin/pip install bpy pillow numpy scipy   puis   v/bin/python fond.py sortie/ …"""
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, noise

SOLEIL = (math.radians(38), 0, math.radians(-135 + 90 + 0))  # penché de 38°, vient du haut gauche

def neuf(larg, haut, px, ech=64, transp=True, soleil=3.2, ciel=.9, couleur_ciel=(.72, .85, 1), expo=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = ech
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.transparent_max_bounces = 16
    s.render.threads_mode = 'AUTO'
    s.render.film_transparent = transp
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.view_settings.exposure = expo
    s.render.resolution_x = round(larg * px)
    s.render.resolution_y = round(haut * px)
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if transp else 'RGB'
    c = bpy.data.cameras.new('cam'); c.type = 'ORTHO'; c.ortho_scale = max(larg, haut); c.clip_end = 1000
    o = bpy.data.objects.new('cam', c); o.location = (0, 0, 200); s.collection.objects.link(o); s.camera = o
    l = bpy.data.lights.new('soleil', 'SUN'); l.energy = soleil; l.angle = math.radians(3); l.color = (1, .95, .86)
    o = bpy.data.objects.new('soleil', l); s.collection.objects.link(o)
    d = Vector((1, -1, -1.75)).normalized(); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('ciel'); s.world = w; w.use_nodes = True
    b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    b.inputs[0].default_value = (*couleur_ciel, 1); b.inputs[1].default_value = ciel
    out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(b.outputs[0], out.inputs[0])
    return s

def rendu(chemin):
    s = bpy.context.scene; s.render.filepath = os.path.abspath(chemin); bpy.ops.render.render(write_still=True)

class Mat:
    """petite écriture de matériaux : m = Mat('x'); m.n('ShaderNodeTexNoise', Scale=3) ; m.lie(a, 'Fac', b, 'Factor')"""
    def __init__(self, nom):
        self.m = bpy.data.materials.new(nom); self.m.use_nodes = True; self.t = self.m.node_tree
        self.p = next(n for n in self.t.nodes if n.type == 'BSDF_PRINCIPLED'); self.sortie = next(n for n in self.t.nodes if n.type == 'OUTPUT_MATERIAL')
    def n(self, type, props=None, **e):
        x = self.t.nodes.new(type)
        for k, v in (props or {}).items(): setattr(x, k, v)
        for k, v in e.items(): self.sock(x.inputs, k.replace('_', ' ')).default_value = v
        return x
    def sock(self, L, k):
        if isinstance(k, int): return L[k]
        for s in L:
            if s.name == k and s.enabled: return s
        for s in L:
            if s.name.lower() == str(k).lower(): return s
        if k in ('Fac', 'Factor'): return next(s for s in L if s.name in ('Fac', 'Factor'))
        raise KeyError(k, [s.name for s in L])
    def lie(self, a, sa, b, sb): self.t.links.new(self.sock(a.outputs, sa), self.sock(b.inputs, sb)); return b
    def rampe(self, *pts, interp='LINEAR'):
        r = self.t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = interp; e = r.color_ramp.elements
        while len(e) > 1: e.remove(e[-1])
        e[0].position = pts[0][0]; e[0].color = (*pts[0][1], 1)
        for p, c in pts[1:]: q = e.new(p); q.color = (*c, 1)
        return r
    def melange(self, mode='MIX', fac=.5):
        x = self.t.nodes.new('ShaderNodeMixRGB'); x.blend_type = mode; x.inputs[0].default_value = fac; return x
    def set(self, **e):
        for k, v in e.items(): self.sock(self.p.inputs, k.replace('_', ' ')).default_value = v
        return self

def lin(h):
    """couleur web -> linéaire"""
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def maille(nom, sommets, faces, mat=None, lisse=True, uv=None):
    m = bpy.data.meshes.new(nom); m.from_pydata([tuple(map(float, v)) for v in sommets], [], [tuple(map(int, f)) for f in faces]); m.update()
    if uv is not None:
        L = m.uv_layers.new(name='uv')
        for l in m.loops: L.data[l.index].uv = uv[l.vertex_index]
    if lisse: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    if mat: m.materials.append(mat.m if isinstance(mat, Mat) else mat)
    return m

def pose(m, loc=(0, 0, 0), rot=(0, 0, 0), ech=1, coll=None):
    o = bpy.data.objects.new(m.name, m); o.location = loc; o.rotation_euler = rot; o.scale = (ech,) * 3 if isinstance(ech, (int, float)) else ech
    (coll or bpy.context.scene.collection).objects.link(o); return o

def ico(n):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1); v = [tuple(x.co) for x in b.verts]; f = [[x.index for x in p.verts] for p in b.faces]; b.free(); return np.array(v), f

def galet(graine, plat=.55, bosse=.16, n=3, mat=None, nom='galet'):
    """un galet roulé par l'eau, rayon ~1"""
    V, F = ico(n); r = random.Random(graine); d = Vector((r.uniform(-99, 99), r.uniform(-99, 99), r.uniform(-99, 99))); a = r.uniform(.72, 1); out = []
    for v in V:
        p = Vector(v); k = 1 + bosse * noise.noise(p * .8 + d) * 1.6 + bosse * .35 * noise.noise(p * 2.1 + d)
        q = p * k; m = max(abs(q.x), abs(q.y)); out.append((q.x, q.y * a, q.z * plat))
    return maille(nom, out, F, mat)

def semis(larg, haut, tailles, serre=.92, marge=2, graine=1):
    """points sans recouvrement, du plus gros au plus petit : tailles = [(rmin, rmax, essais)…]"""
    rg = np.random.default_rng(graine); cel = 1.0; gx, gy = int((larg + 2 * marge) / cel) + 3, int((haut + 2 * marge) / cel) + 3
    grille = [[[] for _ in range(gy)] for _ in range(gx)]; P = []; R = 0
    for rmin, rmax, essais in tailles:
        for _ in range(essais):
            r = rmin + (rmax - rmin) * rg.random() ** 1.7; x = rg.uniform(-larg / 2 - marge, larg / 2 + marge); y = rg.uniform(-haut / 2 - marge, haut / 2 + marge)
            i, j = int((x + larg / 2 + marge) / cel), int((y + haut / 2 + marge) / cel); k = int((r + max(R, r)) / cel) + 1; ok = True
            for a in range(max(0, i - k), min(gx, i + k + 1)):
                for b in range(max(0, j - k), min(gy, j + k + 1)):
                    for (u, v, q) in grille[a][b]:
                        if (u - x) ** 2 + (v - y) ** 2 < ((r + q) * serre) ** 2: ok = False; break
                    if not ok: break
                if not ok: break
            if ok: grille[i][j].append((x, y, r)); P.append((x, y, r)); R = max(R, r)
    return P
