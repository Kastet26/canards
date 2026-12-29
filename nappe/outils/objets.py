"""Ce qui descend le courant : le bateau en papier, la lanterne carrée et la lanterne lotus (allumées, pour la nuit), une feuille d'érable.
   v/bin/python objets.py sortie/ bateau|lanternes|erable px échantillons"""
from socle import *
sortie, quoi, px, ech = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])
def nom(n): return os.path.join(sortie, n + '.png')
def papier(c, em=0, transl=.35):
    m = Mat('papier'); g = m.n('ShaderNodeNewGeometry'); n = m.n('ShaderNodeTexNoise', Scale=6.0, Detail=6.0); m.lie(g, 'Position', n, 'Vector'); r = m.rampe((.3, tuple(x * .86 for x in lin(c))), (.7, lin(c))); m.lie(n, 0, r, 'Fac'); m.lie(r, 0, m.p, 'Base Color'); m.set(Roughness=.8)
    t = m.n('ShaderNodeBsdfTranslucent'); m.lie(r, 0, t, 'Color'); x = m.n('ShaderNodeMixShader'); x.inputs[0].default_value = transl; m.t.links.new(m.p.outputs[0], x.inputs[1]); m.t.links.new(t.outputs[0], x.inputs[2]); m.t.links.new(x.outputs[0], m.sortie.inputs[0]); return m
if quoi == 'bateau':  # 15 cm, proue à droite ; liseré rouge
    neuf(17, 9, px, ech, soleil=2.4, ciel=.95); P = papier('#fbfaf5', transl=.2); R = papier('#d8402f', transl=.2); a, w, h = 7.6, 2.55, 2.3
    def bord(t, s, z, e=1.0): # t de -1 (poupe) à 1 (proue)
        return (a * t, s * w * e * (1 - abs(t) ** 1.7), z)
    N = 28; T = [-1 + 2 * k / N for k in range(N + 1)]
    for s in (1, -1):
        V, F, V2, F2 = [], [], [], []
        for t in T: hz = h * (.62 + .38 * abs(t) ** 1.6); V += [bord(t, s, hz), bord(t, s, 0, .34)]; V2 += [bord(t, s, hz + .05, 1.0), bord(t, s, hz * .93, .80)]
        for k in range(N): F.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2)); F2.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
        pose(maille('coque', V, F, P, False)); pose(maille('lisere', [(x, y * 1.01, z + .02) for x, y, z in V2], F2, R, False))
        # le repli intérieur et la voile : deux grands triangles
        pose(maille('pli', [(-a * .98, 0, h * .97), (0, s * w * .97, h * .60), (a * .98, 0, h * .97), (0, s * .32, h * .36)], [(0, 1, 3), (1, 2, 3)], P, False))
        pose(maille('voile', [(-a * .60, s * .10, h * .42), (a * .60, s * .10, h * .42), (a * .10, s * .03, h * 2.2), (-a * .10, s * .03, h * 2.2), (0, s * 1.05, h * .40)], [(0, 4, 3), (4, 2, 3), (4, 1, 2)], P, False))
    pose(maille('fond', [bord(t, s, 0, .34) for s in (1, -1) for t in T], [(k, k + 1, N + 2 + k, N + 1 + k) for k in range(N)], P, False)); rendu(nom('bateau'))
def bougie(z=0, e=230):
    ci = Mat('cire'); ci.set(Base_Color=(*lin('#fff1cf'), 1), Roughness=.5); fl = Mat('flamme'); fl.sock(fl.p.inputs, 'Emission Color').default_value = (1, .62, .2, 1); fl.sock(fl.p.inputs, 'Emission Strength').default_value = 9; v, f = ico(3)
    pose(maille('ci', [(math.cos(k * .2618) * .8, math.sin(k * .2618) * .8, zz) for zz in (z, z + 1.1) for k in range(24)] + [(0, 0, z + 1.05)], [(k, (k + 1) % 24, 24 + (k + 1) % 24, 24 + k) for k in range(24)] + [(24 + k, 24 + (k + 1) % 24, 48) for k in range(24)], ci)); pose(maille('fl', [(x * .3, y * .3, zz * .62 + z + 1.8) for x, y, zz in v], f, fl))
    l = bpy.data.lights.new('b', 'POINT'); l.energy = e; l.color = (1, .76, .46); l.shadow_soft_size = .5; o = bpy.data.objects.new('b', l); o.location = (0, 0, z + 2.6); bpy.context.scene.collection.objects.link(o)
if quoi == 'lanternes':
    for i, c in enumerate(('#fff0d2', '#ffb98a')):  # carrée, 9 cm
        neuf(12, 12, px, ech, soleil=.35, ciel=.16, couleur_ciel=(.45, .6, 1)); B = Mat('bois'); B.set(Base_Color=(*lin('#8a5a34'), 1), Roughness=.6); P = papier(c, transl=.75); b, h = 3.9, 6.2; k = .66
        pose(maille('fond', [(-4.6, -4.6, 0), (4.6, -4.6, 0), (4.6, 4.6, 0), (-4.6, 4.6, 0)], [(0, 1, 2, 3)], B, False))
        for a in range(4):
            q = a * math.pi / 2; r = lambda x, y, z: (x * math.cos(q) - y * math.sin(q), x * math.sin(q) + y * math.cos(q), z)
            n = 14; V = [r(-b * k + 2 * b * k * i_ / n if j else -b + 2 * b * i_ / n, -(b * k if j else b) - (.10 * math.sin(i_ * 1.3) if j else 0), .2 + h * .75 * j) for j in (0, 1) for i_ in range(n + 1)]; pose(maille('paroi', V, [(i_, i_ + 1, n + 2 + i_, n + 1 + i_) for i_ in range(n)], P, False))
            for (x0, y0, x1, y1) in ((-b, -b, -b * k, -b * k),): # montant de bois
                d = .16; V = [r(x0 - d, y0 - d, 0), r(x0 + d, y0 - d, 0), r(x0 + d, y0 + d, 0), r(x0 - d, y0 + d, 0), r(x1 - d, y1 - d, h * .8), r(x1 + d, y1 - d, h * .8), r(x1 + d, y1 + d, h * .8), r(x1 - d, y1 + d, h * .8)]; pose(maille('mont', V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], B, False))
        bougie(.1, 330); rendu(nom(f'lanterne{i}'))
    neuf(12, 12, px, ech, soleil=.35, ciel=.16, couleur_ciel=(.45, .6, 1)); P = papier('#ff9ac0', transl=.6); r = random.Random(2)   # lotus de papier
    for (n, l, inc, dec) in ((10, 5.4, .22, 0), (10, 4.6, .55, .31), (8, 3.7, .92, .1)):
        for k in range(n):
            an = 6.283 * k / n + dec; V, F = [], []; nu, nv = 9, 6
            for a in range(nu):
                u = a / (nu - 1); wi = 1.25 * l / 5.4 * math.sin(math.pi * min(1, u * .84 + .12)) ** .8 if u < 1 else .03; x = .5 + math.cos(inc + .25 * u) * l * u; z = math.sin(inc + .35 * u) * l * u
                for b in range(nv): v = b / (nv - 1) * 2 - 1; V.append((x, v * wi, z + .35 * v * v * wi))
            for a in range(nu - 1):
                for b in range(nv - 1): p = a * nv + b; F.append((p, p + nv, p + nv + 1, p + 1))
            pose(maille('p', V, F, P), (0, 0, .1), (0, 0, an))
    bougie(.2, 300); rendu(nom('lanterne2'))
if quoi == 'erable':
    for i, (c1, c2) in enumerate((('#e0471f', '#f59a2a'), ('#f0a020', '#ffd84a'))):
        neuf(8, 8, px, ech, soleil=2.5, ciel=1.0); m = Mat('er'); at = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); m.lie(at, 0, m.p, 'Base Color'); m.set(Roughness=.5); A, B = Vector(lin(c1)), Vector(lin(c2)); lob = [(0, 1), (.82, .86), (-.82, .86), (1.72, .56), (-1.72, .56)]; V, F, K = [], [], []; na, nr = 480, 26
        for a in range(na + 1):
            t = a / na * 6.283 - 3.1416; r_ = .20
            for (d, l) in lob: r_ = max(r_, l * max(0, 1 - abs(t - d) / .50) ** .62)
            r_ *= 1 + .09 * abs(((t * 11 / 3.1416) % 1) - .5) * 2 * (r_ > .3); r_ *= (.25 if abs(abs(t) - 3.1416) < .1 else 1)
            for k in range(nr + 1):
                q = k / nr; x, y = math.cos(t) * r_ * q * 3.7, math.sin(t) * r_ * q * 3.7; ne = max(math.exp(-(((t - d) * q * r_ * 8) / .22) ** 2) for d, _ in lob); V.append((x, y, .4 * math.sin(x * .9 + i) * .4 + .25 * q * q)); K.append((*A.lerp(B, min(1, max(0, .35 + noise.noise(Vector((x * .5, y * .5, i * 5))) * .9 + ne * .55))), 1))
        for a in range(na):
            for k in range(nr): p = a * (nr + 1) + k; F.append((p, p + 1, p + nr + 2, p + nr + 1))
        me = maille('er', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(x) for c in K for x in c]); pose(me, (-.6, 0, 0)); ti = Mat('t'); ti.set(Base_Color=(*lin('#8a4a22'), 1)); pose(maille('tige', [(-.6, -.07, 0), (-.6, .07, 0), (-3.6, .35, 0), (-3.6, .25, 0)], [(0, 1, 2, 3)], ti, False)); rendu(nom(f'erable{i}'))
