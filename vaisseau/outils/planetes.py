"""Les planètes du fond, une par secteur (Blender, Cycles) : géante à anneaux, monde de glace, planète rouge, géante verte, et la Terre de l'arrivée.
  python3 planetes.py [essai] [anneaux glace rouge verte terre]     -> ../img/p_<nom>.webp
L'atmosphère (liseré lumineux côté soleil) est ajoutée après le rendu, sur l'image."""
import sys, os, math
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI)
from kit import *
from kit import _rampe, _mix
import bpy, bmesh

ESSAI = 'essai' in sys.argv
QUOI = [a for a in sys.argv[1:] if a != 'essai'] or ['anneaux', 'glace', 'rouge', 'verte', 'terre']
AZ, EL = 128, 38


def base(nom):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']


def bruit(N, L, vec, ech, det=8, rug=.55, dist=0.):
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = ech; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rug; n.inputs['Distortion'].default_value = dist
    L.new(vec, n.inputs['Vector']); return n.outputs[0]


def calc(N, L, op, a, b=None):
    m = N.new('ShaderNodeMath'); m.operation = op
    for k, v in ((0, a), (1, b)):
        if v is None: continue
        if hasattr(v, 'is_linked'): L.new(v, m.inputs[k])
        else: m.inputs[k].default_value = v
    return m.outputs[0]


def gazeuse(coul, freq=5., remous=.07, graine=0.):
    """Géante gazeuse : bandes de largeurs inégales le long de Z, ourlées de remous, striées dans le sens du vent."""
    m, N, L, b = base('gaz'); tc = N.new('ShaderNodeTexCoord'); ob = tc.outputs['Object']
    z = N.new('ShaderNodeSeparateXYZ'); L.new(ob, z.inputs[0])
    t1 = _rampe(N, L, bruit(N, L, ob, 2.6, 9, .62, .8), [(0., -1.), (1., 1.)]); t2 = _rampe(N, L, bruit(N, L, ob, .9, 3, .5), [(0., -1.), (1., 1.)])
    zz = calc(N, L, 'ADD', calc(N, L, 'ADD', z.outputs['Z'], calc(N, L, 'MULTIPLY', t1, remous)), calc(N, L, 'MULTIPLY', t2, remous * .6))
    n1 = N.new('ShaderNodeTexNoise'); n1.noise_dimensions = '1D'; n1.inputs['Scale'].default_value = freq; n1.inputs['Detail'].default_value = 2.5; n1.inputs['Roughness'].default_value = .6
    L.new(calc(N, L, 'ADD', zz, graine), n1.inputs['W'])
    col = _rampe(N, L, n1.outputs[0], [(.24 + .52 * i / (len(coul) - 1), c) for i, c in enumerate(coul)])
    # stries fines étirées le long des parallèles
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 16); L.new(ob, mp.inputs['Vector'])
    st = _rampe(N, L, bruit(N, L, mp.outputs[0], 3, 10, .6, .4), [(.25, .72), (.75, 1.22)])
    col = _mix(N, L, 'MULTIPLY', 1., col, st)
    # pôles plus sombres
    col = _mix(N, L, 'MULTIPLY', 1., col, _rampe(N, L, calc(N, L, 'ABSOLUTE', z.outputs['Z']), [(.55, 1.), (1., .55)]))
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .9
    for k in ('Specular IOR Level',):
        if k in b.inputs: b.inputs[k].default_value = .1
    return m


def crateres(N, L, ob, ech, part=.45, rayon=.2):
    v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = ech; v.inputs['Randomness'].default_value = 1; L.new(ob, v.inputs['Vector'])
    sp = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], sp.inputs[0])
    masque = _rampe(N, L, sp.outputs[0], [(1 - part - .02, 0.), (1 - part, 1.)])
    taille = calc(N, L, 'MULTIPLY', v.outputs['Distance'], _rampe(N, L, sp.outputs[1], [(0., 2.2), (1., .8)]))      # rayons variés
    forme = _rampe(N, L, taille, [(0., -.9), (rayon * .7, -.75), (rayon, .28), (rayon * 1.35, 0.), (1., 0.)])
    return calc(N, L, 'MULTIPLY', forme, masque)


def rouge():
    m, N, L, b = base('rouge'); tc = N.new('ShaderNodeTexCoord'); ob = tc.outputs['Object']
    n = bruit(N, L, ob, 1.5, 12, .6, .5)
    col = _rampe(N, L, n, [(.3, (.13, .055, .04)), (.44, (.36, .14, .07)), (.55, (.56, .26, .12)), (.68, (.7, .42, .22)), (.85, (.8, .6, .4))])
    col = _mix(N, L, 'MULTIPLY', 1., col, _rampe(N, L, bruit(N, L, ob, 11, 8, .65), [(.25, .78), (.75, 1.15)]))
    z = N.new('ShaderNodeSeparateXYZ'); L.new(ob, z.inputs[0])
    cal = calc(N, L, 'ADD', calc(N, L, 'ABSOLUTE', z.outputs['Z']), _rampe(N, L, bruit(N, L, ob, 5, 6), [(0., -.09), (1., .09)]))
    col = _mix(N, L, 'MIX', _rampe(N, L, cal, [(.87, 0.), (.91, 1.)]), col, (.9, .88, .86))
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .88
    h = calc(N, L, 'ADD', calc(N, L, 'ADD', calc(N, L, 'MULTIPLY', bruit(N, L, ob, 5, 12, .62), .9), crateres(N, L, ob, 4.2, .4, .2)), calc(N, L, 'MULTIPLY', crateres(N, L, ob, 11, .35, .2), .45))
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .035; L.new(h, bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def glace():
    m, N, L, b = base('glace'); tc = N.new('ShaderNodeTexCoord'); ob = tc.outputs['Object']
    col = _rampe(N, L, bruit(N, L, ob, 1.3, 10, .6, .6), [(.3, (.5, .6, .74)), (.46, (.7, .78, .87)), (.6, (.84, .88, .93)), (.78, (.72, .66, .58))])
    # lignes de fracture : bords de cellules tordus, à deux échelles, plus ou moins marqués
    tord = N.new('ShaderNodeTexNoise'); tord.inputs['Scale'].default_value = 1.8; tord.inputs['Detail'].default_value = 4; L.new(ob, tord.inputs['Vector'])
    vm = N.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'; vm.inputs[1].default_value = (.7, .7, .7); L.new(tord.outputs['Color'], vm.inputs[0]); L.new(ob, vm.inputs[2])
    lignes = None
    for ech, fin, force in ((2.2, .012, 1.), (5.5, .016, .7), (13, .03, .35)):
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = ech; L.new(vm.outputs[0], v.inputs['Vector'])
        l = calc(N, L, 'MULTIPLY', _rampe(N, L, v.outputs['Distance'], [(0., 1.), (fin, 0.)]), force)
        lignes = l if lignes is None else calc(N, L, 'MAXIMUM', lignes, l)
    lignes = calc(N, L, 'MULTIPLY', lignes, _rampe(N, L, bruit(N, L, ob, 2.4, 3), [(.35, .1), (.6, 1.)]))
    col = _mix(N, L, 'MIX', calc(N, L, 'MULTIPLY', lignes, .8), col, (.36, .2, .14))
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5
    h = calc(N, L, 'SUBTRACT', calc(N, L, 'MULTIPLY', bruit(N, L, ob, 9, 10, .6), .6), lignes)
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .22; bu.inputs['Distance'].default_value = .03; L.new(h, bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    return m


def scene(champ):
    s = vide(); camera(champ, champ, (0, 0)); soleil(4.4, AZ, EL, 1); monde(.02)
    return s


def atmosphere(png, rayon, coul, force=.8, haut=.06, dedans=.1):
    """Halo d'air : s'ajoute autour du disque (rayon en pixels, au centre de l'image) et sur son bord, côté éclairé."""
    import numpy as np
    from PIL import Image
    im = np.asarray(Image.open(png).convert('RGBA')).astype(np.float32) / 255; h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); dx, dy = (x - w / 2 + .5) / rayon, -(y - h / 2 + .5) / rayon; r = np.hypot(dx, dy) + 1e-6
    sx, sy = math.cos(math.radians(AZ)), math.sin(math.radians(AZ))
    jour = np.clip(.5 + .5 * (dx * sx + dy * sy) / r * 1.5, 0, 1) ** 1.5
    dehors = np.where(r >= 1, np.exp(-(r - 1) / haut), 0) * jour * force
    bord = np.where(r < 1, np.exp(-(1 - r) / dedans), 0) * jour * force * .8
    c = np.array(coul, np.float32)
    a = im[..., 3:4]; rgb = im[..., :3] * a + c * (bord[..., None] * a + dehors[..., None] * (1 - a))
    a2 = np.clip(a + dehors[..., None] * (1 - a), 0, 1)
    out = np.concatenate([np.clip(rgb / np.maximum(a2, 1e-4), 0, 1), a2], -1)
    Image.fromarray((out * 255 + .5).astype(np.uint8)).save(png)


def sortie(nom, px, champ, air=None):
    from PIL import Image
    px = px // 2 if ESSAI else px; png = '/tmp/vaisseau/p_' + nom + '.png'
    rendu(png, px, px, 24 if ESSAI else 110)
    if air: atmosphere(png, px / champ, *air)
    dst = os.path.join(ICI, '..', 'img', 'p_' + nom + '.webp'); Image.open(png).save(dst, 'WEBP', quality=86, method=6); print(dst, os.path.getsize(dst) // 1024, 'Ko')


os.makedirs('/tmp/vaisseau', exist_ok=True)
if 'anneaux' in QUOI:
    scene(5.0); incl = (math.radians(-58), math.radians(-18), 0)
    boule('planete', 1, (0, 0, 0), gazeuse([(.42, .3, .2), (.7, .56, .38), (.84, .74, .55), (.56, .38, .24), (.8, .68, .5), (.64, .5, .36), (.88, .8, .64)], 5.5, .05), seg=96).rotation_euler = incl
    bm = bmesh.new(); n = 160       # anneaux : une couronne plate, plus ou moins dense selon le rayon
    for i in range(n):
        a0, a1 = i / n * 2 * PI, (i + 1) / n * 2 * PI
        bm.faces.new([bm.verts.new((math.cos(a) * r, math.sin(a) * r, 0)) for a, r in ((a0, 1.3), (a0, 2.34), (a1, 2.34), (a1, 1.3))])
    me = bpy.data.meshes.new('anneaux'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('anneaux', me); bpy.context.scene.collection.objects.link(o); o.rotation_euler = incl
    m, N, L, b = base('anneau'); tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0]); ray = ln.outputs['Value']
    w = N.new('ShaderNodeTexNoise'); w.noise_dimensions = '1D'; w.inputs['Scale'].default_value = 30; w.inputs['Detail'].default_value = 5; w.inputs['Roughness'].default_value = .7; L.new(ray, w.inputs['W'])
    env = _rampe(N, L, calc(N, L, 'DIVIDE', ray, 2.4), [(1.3 / 2.4, 0.), (1.36 / 2.4, .5), (1.5 / 2.4, .95), (1.74 / 2.4, 1.), (1.77 / 2.4, .04), (1.84 / 2.4, .9), (2.2 / 2.4, .75), (2.26 / 2.4, .2), (2.34 / 2.4, 0.)])
    L.new(calc(N, L, 'MULTIPLY', env, _rampe(N, L, w.outputs[0], [(.3, .3), (.62, 1.)])), b.inputs['Alpha'])
    L.new(_rampe(N, L, w.outputs[0], [(.3, (.5, .4, .3)), (.7, (.9, .82, .68))]), b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1
    o.data.materials.append(m)
    sortie('anneaux', 1200, 5.0, ((1., .8, .55), .5, .04, .08))
if 'glace' in QUOI:
    scene(2.3); boule('planete', 1, (0, 0, 0), glace(), seg=96).rotation_euler = (.6, .3, 0)
    sortie('glace', 720, 2.3, ((.55, .8, 1.), .8, .05, .1))
if 'rouge' in QUOI:
    scene(2.3); boule('planete', 1, (0, 0, 0), rouge(), seg=96).rotation_euler = (math.radians(62), math.radians(24), 0)
    sortie('rouge', 720, 2.3, ((1., .55, .35), .55, .04, .08))
if 'verte' in QUOI:
    scene(2.3); boule('planete', 1, (0, 0, 0), gazeuse([(.03, .16, .17), (.08, .34, .3), (.2, .52, .42), (.05, .24, .26), (.42, .66, .5), (.12, .4, .36), (.6, .76, .58)], 4.2, .09, 3.), seg=96).rotation_euler = (math.radians(-64), math.radians(22), 0)
    sortie('verte', 840, 2.3, ((.45, 1., .75), .7, .05, .1))
if 'terre' in QUOI:
    scene(2.3)
    m, N, L, b = base('terre'); tc = N.new('ShaderNodeTexCoord'); ob = tc.outputs['Object']; n = bruit(N, L, ob, 1.7, 13, .58, .25)
    terres = _rampe(N, L, bruit(N, L, ob, 3.2, 8, .6, .3), [(.32, (.05, .1, .03)), (.48, (.1, .14, .05)), (.6, (.26, .22, .11)), (.74, (.42, .33, .2))])
    mers = _rampe(N, L, n, [(.36, (.004, .016, .07)), (.5, (.008, .04, .13)), (.527, (.02, .1, .2))])
    cote = _rampe(N, L, n, [(.527, 0.), (.534, 1.)])
    col = _mix(N, L, 'MIX', cote, mers, terres)
    col = _mix(N, L, 'MIX', _rampe(N, L, n, [(.7, 0.), (.8, .8)]), col, (.5, .47, .44))       # montagnes
    z = N.new('ShaderNodeSeparateXYZ'); L.new(ob, z.inputs[0])
    pole = calc(N, L, 'ADD', calc(N, L, 'ABSOLUTE', z.outputs['Z']), _rampe(N, L, bruit(N, L, ob, 6, 5), [(0., -.07), (1., .07)]))
    col = _mix(N, L, 'MIX', _rampe(N, L, pole, [(.86, 0.), (.9, 1.)]), col, (.9, .92, .95)); L.new(col, b.inputs['Base Color'])
    L.new(_rampe(N, L, n, [(.52, .42), (.535, .88)]), b.inputs['Roughness'])
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .3; bu.inputs['Distance'].default_value = .02; L.new(calc(N, L, 'MULTIPLY', n, cote), bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    boule('planete', 1, (0, 0, 0), m, seg=96).rotation_euler = (math.radians(66), math.radians(20), .8)
    m, N, L, b = base('nuages'); tc = N.new('ShaderNodeTexCoord'); ob = tc.outputs['Object']       # nuages : grandes masses tordues + moutons fins
    gr = bruit(N, L, ob, 2.2, 12, .64, 2.2); fin = bruit(N, L, ob, 9, 8, .6, .6)
    b.inputs['Base Color'].default_value = (.93, .94, .95, 1); b.inputs['Roughness'].default_value = 1
    L.new(calc(N, L, 'MULTIPLY', _rampe(N, L, gr, [(.5, 0.), (.7, .96)]), _rampe(N, L, fin, [(.3, .45), (.6, 1.)])), b.inputs['Alpha'])
    boule('nuages', 1.012, (0, 0, 0), m, seg=96).rotation_euler = (1.1, .4, .2)
    sortie('terre', 1000, 2.3, ((.4, .66, 1.), 1.1, .05, .12))
