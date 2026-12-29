"""Ce qui pousse et ce qui flotte : pierres plates (sous les verres), galets de berge, fougères, touffes, feuilles de nénuphar, fleurs qui s'ouvrent.
   v/bin/python plantes.py sortie/ quoi px échantillons     quoi = pierres | galets | fougeres | touffes | feuilles | fleur | petales"""
from socle import *
sortie, quoi, px, ech = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])
rd = random.Random(11)
def nom(n): return os.path.join(sortie, n + '.png')
def pente(m, a, b, axe='Z'):
    return None
def roche(c1, c2, c3, mousse=.0, rough=.6, k=1.0, ou=0.0):
    m = Mat('roche'); tc = m.n('ShaderNodeTexCoord'); co = m.n('ShaderNodeMapping'); m.lie(tc, 'Object', co, 'Vector'); co.inputs['Scale'].default_value = (k, k, k); co.inputs['Location'].default_value = (ou, ou * 1.7, ou * .6); n = m.n('ShaderNodeTexNoise', Scale=1.3, Detail=9.0, Roughness=.68); m.lie(co, 0, n, 'Vector'); r = m.rampe((.3, lin(c1)), (.52, lin(c2)), (.72, lin(c3))); m.lie(n, 0, r, 'Fac')
    f = m.n('ShaderNodeTexNoise', Scale=11.0, Detail=8.0, Roughness=.8); m.lie(co, 0, f, 'Vector'); a = m.melange('OVERLAY', .55); m.lie(r, 0, a, 1); m.lie(f, 0, a, 2); fin = a
    if mousse:
        g = m.n('ShaderNodeTexNoise', Scale=2.2, Detail=5.0); m.lie(co, 0, g, 'Vector'); gr = m.rampe((.62 - mousse * .2, (0, 0, 0)), (.7 - mousse * .1, (1, 1, 1))); m.lie(g, 0, gr, 'Fac'); b = m.melange('MIX', 0); m.lie(gr, 0, b, 0); m.lie(a, 0, b, 1); b.inputs[2].default_value = (*lin('#6f9434'), 1); fin = b
    m.lie(fin, 0, m.p, 'Base Color'); m.set(Roughness=rough); bu = m.n('ShaderNodeBump', Strength=.5, Distance=.12); m.lie(f, 0, bu, 'Height'); m.lie(bu, 0, m.p, 'Normal'); return m

if quoi == 'pierres':  # dalle plate, 14 cm de large dans une image de 16 cm
    for i, (c, mo) in enumerate([(('#5d676b', '#8b9799', '#b9c2c0'), .5), (('#7a6a56', '#ab9a80', '#d6c8ad'), .4), (('#4f5a63', '#77858e', '#a5b1b6'), .7), (('#8a7461', '#b99f86', '#dfcbb2'), .3), (('#64706a', '#92a097', '#c0cbbf'), .8), (('#6d6a70', '#9a969c', '#c9c5c8'), .5)]):
        neuf(16, 16, px, ech); V, F = ico(5); d = Vector((i * 17.3, i * 5.1, 3)); out = []
        for v in V:
            p = Vector(v); an = math.atan2(p.y, p.x); k = 1 + .13 * noise.noise(Vector((math.cos(an) * 1.1, math.sin(an) * 1.1, i * 9.7))) + .035 * noise.noise(Vector((math.cos(an) * 4, math.sin(an) * 4, i * 3.1)))
            r = math.hypot(p.x, p.y); q = (abs(r) ** .72) / max(r, 1e-6); z = (1 if p.z > 0 else -1) * (abs(p.z) ** .6) * 1.7 + .34 * noise.noise(Vector((p.x * 1.6, p.y * 1.6, i * 7))) + .1 * noise.noise(Vector((p.x * 5, p.y * 5, i * 7))); out.append((p.x * q * k * 6.6, p.y * q * k * 6.6, z))
        pose(maille('dalle', out, F, roche(*c, mousse=mo, k=.2, ou=i * 3.7))); rendu(nom(f'pierre{i}'))
if quoi == 'galets':  # petits amas de galets de berge, 14 cm
    C = [roche('#5d676b', '#8b9799', '#c3cbc8', .2, .5), roche('#7a6a56', '#ab9a80', '#dccfb5', .2, .5), roche('#8a5f49', '#b78c6c', '#dab998', 0, .5), roche('#8f8f88', '#c4c2b6', '#ece8dc', 0, .45)]
    for i in range(6):
        neuf(14, 14, px, ech); C = [roche('#5d676b', '#8b9799', '#c3cbc8', .2, .5), roche('#7a6a56', '#ab9a80', '#dccfb5', .2, .5), roche('#8a5f49', '#b78c6c', '#dab998', 0, .5), roche('#8f8f88', '#c4c2b6', '#ece8dc', 0, .45)]; r = random.Random(i + 40); P = []
        for _ in range(900):
            q = r.choice((r.uniform(.9, 2.6), r.uniform(.4, 1.1))); a = r.uniform(0, 6.3); l = abs(r.gauss(0, 2.4)); x, y = l * math.cos(a) * 1.25, l * math.sin(a) * .8
            if math.hypot(x, y) + q < 6.6 and all((x - u) ** 2 + (y - v) ** 2 > ((q + w) * .9) ** 2 for u, v, w in P): P.append((x, y, q))
            if len(P) > 15: break
        for x, y, q in P: pose(galet(r.randrange(999), plat=r.uniform(.5, .75), bosse=.16, n=4, mat=r.choice(C)), (x, y, q * .25), (r.uniform(-.2, .2), r.uniform(-.2, .2), r.uniform(0, 6.3)), q)
        rendu(nom(f'galets{i}'))
def feuillage(a, b, c, rough=.42, fond=None):
    m = Mat('feuillage'); g = m.n('ShaderNodeNewGeometry'); i = m.n('ShaderNodeObjectInfo'); n = m.n('ShaderNodeTexNoise', Scale=.5, Detail=3.0); m.lie(g, 'Position', n, 'Vector'); r = m.rampe((.3, lin(a)), (.52, lin(b)), (.75, lin(c))); m.lie(n, 0, r, 'Fac'); m.lie(r, 0, m.p, 'Base Color'); m.set(Roughness=rough); m.sock(m.p.inputs, 'Subsurface Weight').default_value = .12; return m
def palme(V, F, base, dirn, longueur, arc, larg, r, n=22):
    """une fronde de fougère : une nervure courbe et ses folioles"""
    a = dirn; x, y, z = base
    pts = []; 
    for k in range(n + 1):
        u = k / n; pts.append((x, y, z)); inc = 1.05 - arc * u; x += math.cos(a) * math.cos(inc) * longueur / n; y += math.sin(a) * math.cos(inc) * longueur / n; z += math.sin(inc) * longueur / n; a += r * .02
    for k in range(1, n):
        u = k / n; l = larg * math.sin(math.pi * min(1, u * .9 + .12)) ** .8 * (1 - u * .35); px_, py_, pz = pts[k]; d = math.atan2(pts[k + 1][1] - py_, pts[k + 1][0] - px_)
        for s in (1, -1):
            b = len(V); e = d + s * 1.18; w = longueur / n * .46; q = (math.cos(d) * w, math.sin(d) * w); prof = [(0, .55, 0), (.35, 1, .05), (.7, .7, -.02), (1, .08, -.16)]
            for (t, wi, dz) in prof:
                cx, cy, cz = px_ + math.cos(e) * l * t, py_ + math.sin(e) * l * t, pz + dz * l; V += [(cx + q[0] * wi, cy + q[1] * wi, cz + .03 * s), (cx - q[0] * wi, cy - q[1] * wi, cz)]
            for t in range(3): F.append((b + 2 * t, b + 2 * t + 1, b + 2 * t + 3, b + 2 * t + 2))
    for k in range(n):
        b = len(V); (x0, y0, z0), (x1, y1, z1) = pts[k], pts[k + 1]; d = math.atan2(y1 - y0, x1 - x0); w = .1 * (1 - k / n) + .02; q = (-math.sin(d) * w, math.cos(d) * w); V += [(x0 + q[0], y0 + q[1], z0 + .06), (x0 - q[0], y0 - q[1], z0 + .06), (x1 - q[0], y1 - q[1], z1 + .06), (x1 + q[0], y1 + q[1], z1 + .06)]; F.append((b, b + 1, b + 2, b + 3))
if quoi == 'fougeres':  # rosette vue de dessus, 26 cm
    for i in range(3):
        neuf(26, 26, px, ech); m = feuillage('#3c7a24', '#66a332', '#a6cf55'); r = random.Random(i + 3); nf = r.randint(8, 11)
        for k in range(nf):
            V, F = [], []; palme(V, F, (0, 0, .3), 6.283 * k / nf + r.uniform(-.2, .2), r.uniform(12.5, 16.5), r.uniform(1.35, 1.75), r.uniform(2.1, 2.7), r.uniform(-1, 1) * 1.6, 26); pose(maille('palme', V, F, m))
        rendu(nom(f'fougere{i}'))
if quoi == 'touffes':  # herbes hautes et petites fleurs, 18 cm
    for i in range(4):
        neuf(18, 18, px, ech); r = random.Random(i + 9); m = feuillage(*[('#3f7a2a', '#74a83c', '#b4d364'), ('#557a35', '#8fb350', '#cfdc85'), ('#2f7347', '#55a066', '#93cf8d'), ('#4d7a22', '#86ad38', '#c3d65e')][i]); V = []; F = []
        for _ in range(130):
            a = r.uniform(0, 6.283); inc = r.uniform(.2, 1.35); h = r.uniform(5, 10.5); w = r.uniform(.14, .3); d = (math.cos(a), math.sin(a)); q = (-d[1], d[0]); x0, y0 = r.gauss(0, .8), r.gauss(0, .8); b = len(V)
            for k in range(9):
                u = k / 8; av = math.sin(inc * u) * h * u ** .5 * .85; z = h * u * math.cos(inc * u * .9); l = w * (1 - u) ** .6; V += [(x0 + d[0] * av + q[0] * l, y0 + d[1] * av + q[1] * l, z), (x0 + d[0] * av - q[0] * l, y0 + d[1] * av - q[1] * l, z)]
            for k in range(8): F.append((b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2))
        pose(maille('touffe', V, F, m))
        c = [('#f6f3ee', '#f4c52a'), ('#7f9cf2', '#fff3b0'), ('#f08fb8', '#f7dd55'), ('#b98cf0', '#f7dd55')][i]; pe, co = Mat('p'), Mat('c'); pe.set(Base_Color=(*lin(c[0]), 1), Roughness=.5); co.set(Base_Color=(*lin(c[1]), 1), Roughness=.6)
        for _ in range(11):
            a = r.uniform(0, 6.283); l = r.uniform(1.5, 6.3); np_ = 5; rr = r.uniform(.75, 1.05); V = []; F = []; mi = []
            for k in range(np_):
                e = 6.283 * k / np_; dd = (math.cos(e), math.sin(e)); qq = (-dd[1], dd[0]); b = len(V)
                for (u, w, z) in [(.1, .2, 0), (.4, .62, .08), (.75, .72, .14), (1, .3, .1)]: V += [(dd[0] * u * rr + qq[0] * w * rr * .62, dd[1] * u * rr + qq[1] * w * rr * .62, z * rr), (dd[0] * u * rr - qq[0] * w * rr * .62, dd[1] * u * rr - qq[1] * w * rr * .62, z * rr)]
                for t in range(3): F.append((b + 2 * t, b + 2 * t + 1, b + 2 * t + 3, b + 2 * t + 2)); mi.append(0)
            v, f = ico(2); b = len(V); V += [(x * .2, y * .2, z * .15 + .1) for x, y, z in v]; F += [[n + b for n in x] for x in f]; mi += [1] * len(f)
            me = maille('fl', V, F, pe); me.materials.append(co.m); me.polygons.foreach_set('material_index', mi); pose(me, (l * math.cos(a), l * math.sin(a), 7), (r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(0, 6)))
        rendu(nom(f'touffe{i}'))
if quoi == 'feuilles':  # nénuphar : 14 cm dans une image de 15
    for i in range(4):
        neuf(15, 15, px, ech, soleil=2.9); r = random.Random(i + 21); fente = r.uniform(.16, .34); m = Mat('nenu'); at = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); m.lie(at, 0, m.p, 'Base Color'); m.set(Roughness=.33); m.sock(m.p.inputs, 'Coat Weight').default_value = .35; m.sock(m.p.inputs, 'Coat Roughness').default_value = .25
        na, nr = 420, 70; V = [(0, 0, 0)]; F = []; K = [None]; c1, c2, c3, bord = [Vector(lin(c)) for c in [('#2f6f33', '#4f9440', '#86bb55', '#8a5a3c'), ('#3b7a2c', '#67a53c', '#a4cc58', '#b0663f'), ('#2b6a48', '#479063', '#7fbf83', '#7a4a4c'), ('#54792a', '#83a53a', '#bfd062', '#a3502f')][i]]
        nv = 15
        for a in range(na + 1):
            u = a / na; an = fente / 2 + u * (6.283 - fente); 
            for k in range(1, nr + 1):
                q = k / nr; R = 6.9 * (1 + .018 * noise.noise(Vector((math.cos(an) * 2.5, math.sin(an) * 2.5, i * 4)))) * (1 - .1 * math.exp(-((min(u, 1 - u)) / .02) ** 2)); rr = q * R
                nerv = abs(((an / 6.283 * nv + .5) % 1) - .5) * 2; ner = math.exp(-(nerv * (3 + 16 * q)) ** 2 * .55); z = .16 * noise.noise(Vector((math.cos(an) * rr * .35, math.sin(an) * rr * .35, i))) + .30 * max(0, q - .9) * 10 * .35 * (1 + .6 * noise.noise(Vector((an * 3, 0, i)))) - .05 * ner * 1.0 + .12 * (1 - q)
                V.append((math.cos(an) * rr, math.sin(an) * rr, z)); br = abs(((an / 6.283 * nv + .5) % 1) - .5) * 2; se = max(0, 1 - abs(((q * 9 - br * 1.6) % 1) - .5) / .07) * (.32 if q < .94 else 0); b = noise.noise(Vector((math.cos(an) * rr * .5, math.sin(an) * rr * .5, i + 8))) * .5 + .5; col = c1.lerp(c2, min(1, max(0, b * 1.3 - .1))).lerp(c3, max(ner * .75, se) + .15 * (1 - q)); col = col.lerp(bord, max(0, (q - .965) / .035) * .8 + .25 * max(0, noise.noise(Vector((math.cos(an) * rr * .28, math.sin(an) * rr * .28, i + 30))) - .28) * 2); K.append((*col, 1))
        K[0] = (*c3, 1)
        for a in range(na):
            F.append((0, 1 + a * nr, 1 + (a + 1) * nr))
            for k in range(nr - 1): p = 1 + a * nr + k; F.append((p, p + 1, p + 1 + nr, p + nr))
        me = maille('nenu', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(x) for c in K for x in c]); pose(me); rendu(nom(f'feuille{i}'))
if quoi == 'fleur':  # le nénuphar qui s'ouvre : 16 images, 10 cm chacune ; deux teintes
    teintes = {'rose': ('#f5a8c8', '#fbe3ec', '#e0649c'), 'blanc': ('#f7f2ea', '#fffdf6', '#f3dfae')}
    for nomt, (ca_, cb, cc) in teintes.items():
        for im in range(16):
            o = im / 15; neuf(10, 10, px, ech, soleil=2.7, ciel=1.05); m = Mat('petale'); at = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); m.lie(at, 0, m.p, 'Base Color'); m.set(Roughness=.45); m.sock(m.p.inputs, 'Subsurface Weight').default_value = .3; m.sock(m.p.inputs, 'Subsurface Radius').default_value = (.4, .2, .2)
            r = random.Random(5); A, B, C = [Vector(lin(c)) for c in (ca_, cb, cc)]; rangs = [(8, 4.5, 1.0, 0), (8, 4.2, .82, .39), (8, 3.7, .62, .2), (7, 3.1, .42, .55), (6, 2.4, .2, .1)]
            for ri, (n, long, ouvm, dec) in enumerate(rangs):
                # chaque rang s'ouvre à son tour, de l'extérieur vers le cœur
                t0 = ri * .13; x = min(1, max(0, (o - t0) / .48)); x = x * x * (3 - 2 * x); inc = 1.5 - x * (1.5 - (.1 + .28 * ri)) # angle au-dessus de l'eau
                for k in range(n):
                    V, F, K = [], [], []; an = 6.283 * k / n + dec + r.uniform(-.05, .05); lg = long * r.uniform(.94, 1.05); nu, nv = 13, 8
                    for a in range(nu):
                        u = a / (nu - 1); w = .82 * long / 4.5 * math.sin(math.pi * min(1, u * .86 + .1)) ** .75 * (1.05 - .2 * u); w = w if u < .999 else .02; ic = inc + (.55 - .9 * u) * (1 - .4 * x) * (.6 if ri else .4)
                        # le pétale se courbe : on avance le long d'une ligne qui se redresse puis retombe
                        if a == 0: cx, cz = .25, 0
                        else: cx += math.cos(ic) * lg / (nu - 1); cz += math.sin(ic) * lg / (nu - 1)
                        for b in range(nv):
                            v = b / (nv - 1) * 2 - 1; creux = .32 * v * v * w * (1.3 - .5 * x); V.append((cx - math.sin(ic) * creux * 1.2, v * w, cz + math.cos(ic) * creux)); f = max(0, min(1, u * 1.25 - .1)); st = .5 + .5 * math.sin(v * 21); K.append((*(C.lerp(B, .25).lerp(A, min(1, f * 1.4)).lerp(B, max(0, f - .55) * .8) * (1 - .06 * st)), 1))
                    for a in range(nu - 1):
                        for b in range(nv - 1): p = a * nv + b; F.append((p, p + nv, p + nv + 1, p + 1))
                    me = maille('p', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(q) for c in K for q in c]); pose(me, (0, 0, .1 + ri * .12), (0, 0, an))
            et = Mat('etamine'); et.set(Base_Color=(*lin('#f7c22e'), 1), Roughness=.5); eb = Mat('bout'); eb.set(Base_Color=(*lin('#e8901a'), 1), Roughness=.5); xo = min(1, max(0, (o - .45) / .5))
            for k in range(60):
                a = r.uniform(0, 6.283); l = r.uniform(.15, 1.25) * (.35 + .65 * xo); V, F = ico(2); inc = .9
                me = maille('e', [(x * .075, y * .075, z * .42) for x, y, z in V], F, et); pose(me, (l * math.cos(a), l * math.sin(a), .95 + (1.25 - l) * .35), (-math.sin(a) * l * .55, math.cos(a) * l * .55, 0)); me = maille('b', [(x * .1, y * .1, z * .12) for x, y, z in V], F, eb); pose(me, (l * 1.22 * math.cos(a), l * 1.22 * math.sin(a), 1.35 + (1.25 - l) * .35))
            rendu(nom(f'fleur-{nomt}-{im:02d}'))
if quoi == 'petales':  # pétales de cerisier et feuilles d'automne, 4 et 8 cm
    for i in range(3):
        neuf(4, 4, px, ech); m = Mat('pc'); m.set(Base_Color=(*lin(['#f9c3d6', '#fbdbe6', '#f3a3c0'][i]), 1), Roughness=.5); V = []; F = []; nu, nv = 18, 12
        for a in range(nu):
            u = a / (nu - 1); w = 1.15 * math.sin(math.pi * (.04 + .92 * u) ** 1.25) ** .7
            for b in range(nv): v = b / (nv - 1) * 2 - 1; V.append(((u - .5) * 3 - (.42 * (1 - abs(v)) ** 2 if u > .9 else 0) * (u - .9) * 10, v * w, .5 * v * v * w * [1, .5, 1.3][i] + .25 * math.sin(u * 3 + i)))
        for a in range(nu - 1):
            for b in range(nv - 1): p = a * nv + b; F.append((p, p + nv, p + nv + 1, p + 1))
        pose(maille('pc', V, F, m), (0, 0, 0), (.15, -.1, .3 + i)); rendu(nom(f'petale{i}'))
