"""Les poissons (carpes koï et petits poissons), droits, tête à droite : la page les plie en nageant. La libellule et le papillon, ailes à part.
   v/bin/python animaux.py sortie/ koi|menu|libellule|papillon px échantillons [numéro]"""
from socle import *
sortie, quoi, px, ech = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])
def nom(n): return os.path.join(sortie, n + '.png')
def interp(x, P):
    for (a, b), (c, d) in zip(P, P[1:]):
        if x <= c: t = (x - a) / (c - a); t = t * t * (3 - 2 * t); return b + (d - b) * t
    return P[-1][1]
LARG = [(0, .02), (.012, .30), (.04, .52), (.10, .80), (.17, 1.0), (.30, 1.12), (.42, 1.06), (.58, .78), (.74, .46), (.88, .25), (1, .19)]   # demi-largeur vue de dessus / 1,9 cm
HAUT = [(0, .02), (.012, .2), (.05, .5), (.15, .92), (.32, 1.18), (.55, .9), (.75, .5), (.9, .34), (1, .32)]
def nageoire(m, contour, rayons, base, col1, col2, bosse=.3, alpha=(.95, .45)):
    """éventail : base -> bout ; contour(t) = longueur du rayon t (0..1), rayons = direction(t)"""
    nt, nl = 64, 16; V, F, K = [], [], []
    for a in range(nt + 1):
        t = a / nt; an, l, (bx, by, bz) = rayons(t), contour(t), base(t); ray = .5 + .5 * math.cos(t * 6.283 * 15)
        for b in range(nl + 1):
            u = b / nl; V.append((bx + math.cos(an) * l * u, by + math.sin(an) * l * u, bz + bosse * math.sin(u * 2.4 + t * 3) * .5 - .5 * u)); c = Vector(col1).lerp(Vector(col2), min(1, u * 1.3)) * (.82 + .25 * ray); K.append((*c, (alpha[0] + (alpha[1] - alpha[0]) * u ** .7) * (.62 + .38 * ray) * (1 if u < .96 else .55)))
    for a in range(nt):
        for b in range(nl): p = a * (nl + 1) + b; F.append((p, p + 1, p + nl + 2, p + nl + 1))
    me = maille('nag', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(x) for c in K for x in c]); return pose(me)
def matiere(brillant=.28, voile=False):
    m = Mat('peau'); at = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); m.lie(at, 0, m.p, 'Base Color'); m.set(Roughness=brillant); m.sock(m.p.inputs, 'Coat Weight').default_value = .5; m.sock(m.p.inputs, 'Coat Roughness').default_value = .18
    if voile: m.lie(at, 1, m.p, 'Alpha'); m.sock(m.p.inputs, 'Coat Weight').default_value = 0
    return m
KOI = [ # fond, taches 1 (seuil), taches 2 (seuil), tête, dos sombre
  dict(f='#fbf4ea', a='#f0561c', sa=.50, b=None, g=3),            # kohaku
  dict(f='#fbf4ea', a='#e8481c', sa=.53, b='#23222a', sb=.64, g=14),  # sanke
  dict(f='#ffb52e', a='#ffcf5e', sa=.45, b=None, g=5),             # ogon doré
  dict(f='#2a2a33', a='#f05a1e', sa=.46, b='#fbf1e4', sb=.52, g=31),  # showa
  dict(f='#fdf8f0', a='#e23a1c', sa=9, b=None, g=8, soleil=1),      # tancho : un seul rond rouge sur la tête
  dict(f='#8fb0c6', a='#f0803a', sa=9, b=None, g=12, flancs=1),     # asagi bleu, flancs orangés
  dict(f='#ff8a2a', a='#fff3e2', sa=.56, b=None, g=22),            # hariwake orange et blanc
]
def poisson(o, L=22.0, ep=1.0, ecailles=True):
    m = matiere(); V, F, K = [], [], []; nu, nv = 420, 120; f, a = Vector(lin(o['f'])), Vector(lin(o['a'])); b = Vector(lin(o['b'])) if o.get('b') else None; g = o['g'] * 7.7; W = 1.9 * L / 22 * ep
    corps = L * .80
    for i in range(nu + 1):
        u = i / nu; x = L / 2 - u * corps; w = interp(u, LARG) * W; h = interp(u, HAUT) * W * .95
        for j in range(nv):
            an = 6.283 * j / nv; y, z = math.cos(an) * w, math.sin(an) * h; V.append((x, y, z))
            q = Vector((x * .16 * 22 / L + g, y * .30 * 22 / L, g * .3)); n1 = noise.noise(q) * .5 + .5 + .12 * noise.noise(q * 3.2); n2 = noise.noise(Vector((x * .24 * 22 / L + 50 + g, y * .42 * 22 / L, 7))) * .5 + .5 + .16 * noise.noise(q * 4.1); c = f.copy()
            def mix(c, d, s, v, k=.035): t = min(1, max(0, (v - s) / k + .5)); return c.lerp(d, t)
            c = mix(c, a, o['sa'], n1)
            if o.get('flancs'): c = mix(c, a, .55, abs(math.cos(an)) * .62 + .1 * noise.noise(q * 5), .1); c = mix(c, Vector(lin('#e8eef0')), .5, 1 - u * 4.2 + .1 * n1, .3)
            if o.get('soleil'): d = math.hypot((u - .135) * 7.4, y / W * .95); c = mix(c, a, 0, .56 - d + .05 * noise.noise(q * 6), .05)
            if b: c = mix(c, b, o['sb'], n2)
            if ecailles and u > .2: # écailles : quinconce, bord sombre
                su, sv = u * 40, an / 6.283 * 44; r = math.floor(su); fr, fs = su - r, (sv + (r % 2) * .5) % 1; d = math.hypot((fr - .0) * .9, (fs - .5) * 1.25); e = max(0, 1 - abs(d - .55) / .16) * min(1, (u - .2) * 8); c = c * (1 - .42 * e) + Vector((1, 1, 1)) * (.05 * max(0, 1 - d * 3))
            dos = math.exp(-(y / W / .16) ** 2); c = c * (1 - .16 * dos * (z > 0))
            if u < .2: # tête lisse, opercules, narines
                op = math.exp(-((u - .185 - .02 * math.cos(an * 2)) / .006) ** 2); c = c * (1 - .32 * op)
            K.append((*[max(0, x_) for x_ in c], 1))
    for i in range(nu):
        for j in range(nv): p, q = i * nv + j, i * nv + (j + 1) % nv; F.append((p, q, q + nv, p + nv))
    me = maille('corps', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(x) for c in K for x in c]); pose(me)
    # yeux et barbillons
    no = Mat('oeil'); no.set(Base_Color=(.01, .01, .012, 1), Roughness=.08); iris = Mat('iris'); iris.set(Base_Color=(*lin('#d9b45a'), 1), Roughness=.25); v, fa = ico(3)
    for s in (1, -1):
        x, y, z = L / 2 - .075 * corps, s * interp(.075, LARG) * W * .95, interp(.075, HAUT) * W * .42; k = W * .115
        pose(maille('iris', [(p[0] * k, p[1] * k * .8, p[2] * k) for p in v], fa, iris), (x, y, z)); pose(maille('oeil', [(p[0] * k * .84, p[1] * k * .8, p[2] * k * .84) for p in v], fa, no), (x, y + s * k * .25, z + k * .22))
        if ecailles:
            pts = [(L / 2 - .012 * corps + .5 * t * W * .5, s * (.30 * W + .42 * W * t), -.05 * t) for t in [k_ / 8 for k_ in range(9)]]; VV, FF = [], []
            for (x_, y_, z_), t in zip(pts, range(9)): r_ = .05 * W * (1 - t / 9); VV += [(x_ - r_, y_, z_), (x_ + r_, y_, z_)]
            for t in range(8): FF.append((2 * t, 2 * t + 1, 2 * t + 3, 2 * t + 2))
            pose(maille('barb', VV, FF, m)); pass
    vo = matiere(.4, True); cl = f.lerp(Vector((1, 1, 1)), .45) if not o.get('b') or o['f'] != '#2a2a33' else Vector(lin('#6a6a74')); cf = (a if o['sa'] < 1 else f).lerp(f, .5)
    if o['f'] == '#8fb0c6': cf = a
    for s in (1, -1):
        X, Y = L / 2 - .205 * corps, s * W * .93
        nageoire(vo, lambda t: W * 1.75 * math.sin(math.pi * (.16 + .74 * t)) ** .55, lambda t: s * (1.85 + 1.0 * t), lambda t: (X - .55 * W * t, Y - s * .15 * W * t, -.25 * W), cf, cl)
        X2 = L / 2 - .50 * corps; nageoire(vo, lambda t: W * 1.12 * math.sin(math.pi * (.2 + .7 * t)) ** .6, lambda t: s * (1.95 + .85 * t), lambda t: (X2 - .4 * W * t, s * W * .72, -.5 * W), cf, cl)
    # la queue : deux lobes étalés, légèrement vrillés
    X3 = -L / 2 + (L - corps) + .9
    nageoire(vo, lambda t: (L - corps) * (.80 + .36 * abs(2 * t - 1) ** 1.3), lambda t: math.pi + (t - .5) * .86, lambda t: (X3, (t - .5) * W * .40, 0), cf, cl, .25, (1, .8))
    # la dorsale : une crête fine couchée d'un côté
    nageoire(vo, lambda t: W * .62 * (1 - t) ** .5 + .12, lambda t: 2.2 + .55 * t, lambda t: (L / 2 - (.36 + .30 * t) * corps, 0, interp(.36 + .3 * t, HAUT) * W * .97), cf, cl, .1, (1, .7))
if quoi == 'koi':
    L = [int(sys.argv[5])] if len(sys.argv) > 5 else range(len(KOI))
    for i in L: neuf(25, 12.5, px, ech, soleil=2.0, ciel=.95); poisson(KOI[i]); rendu(nom(f'koi{i}'))
if quoi == 'menu':  # vairons : 6 cm
    for i, o in enumerate([dict(f='#c9d6cf', a='#5a7a6a', sa=.5, b=None, g=2), dict(f='#ffa53a', a='#ff7a1e', sa=.5, b=None, g=4)]):
        neuf(7, 3.5, px, ech, soleil=2.1, ciel=1.0); poisson(o, 6.2, .82, False); rendu(nom(f'petit{i}'))
def aile(m, contour, n=80, z=0, bomb=.1):
    P = [contour(k / n) for k in range(n)]; cx, cy = sum(p[0] for p in P) / n, sum(p[1] for p in P) / n; V = [(cx, cy, z + bomb)] + [(x, y, z) for x, y in P]; F = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]; return maille('aile', V, F, m)
if quoi == 'libellule':  # corps et deux paires d'ailes réunies, 10 cm d'envergure
    neuf(11, 11, px, ech, soleil=2.6, ciel=1.2); co = Mat('corps'); g = co.n('ShaderNodeNewGeometry'); w = co.n('ShaderNodeTexWave', {'bands_direction': 'X'}, Scale=.62, Distortion=.0); co.lie(g, 'Position', w, 'Vector'); r = co.rampe((.0, lin('#0e2f4a')), (.28, lin('#1f8fd8')), (1, lin('#6fd4ff'))); co.lie(w, 0, r, 'Fac'); co.lie(r, 0, co.p, 'Base Color'); co.set(Roughness=.25, Metallic=.3)
    V, F = [], []; nu, nv = 120, 20; R = [(0, .16), (.05, .3), (.12, .34), (.16, .2), (.22, .42), (.34, .44), (.40, .2), (.46, .17), (.7, .13), (.9, .16), (1, .07)]
    for i in range(nu + 1):
        u = i / nu; w_ = interp(u, R) * (1 - .06 * abs(math.sin(u * 30)) * (u > .42))
        for j in range(nv): a = 6.283 * j / nv; V.append((4.1 - u * 8.6, math.cos(a) * w_, math.sin(a) * w_))
    for i in range(nu):
        for j in range(nv): p, q = i * nv + j, i * nv + (j + 1) % nv; F.append((p, q, q + nv, p + nv))
    pose(maille('c', V, F, co)); ye = Mat('yeux'); ye.set(Base_Color=(*lin('#2fae8f'), 1), Roughness=.12); v, f = ico(3)
    for s in (1, -1): pose(maille('y', [(x * .27, y * .3, z * .27) for x, y, z in v], f, ye), (3.75, s * .27, .12))
    al = Mat('aile'); g = al.n('ShaderNodeNewGeometry'); vo = al.n('ShaderNodeTexVoronoi', {'feature': 'DISTANCE_TO_EDGE'}, Scale=2.6); mp = al.n('ShaderNodeMapping'); al.lie(g, 'Position', mp, 'Vector'); mp.inputs['Scale'].default_value = (1.4, .7, 0); al.lie(mp, 0, vo, 'Vector'); ra = al.rampe((.0, (1, 1, 1)), (.07, (.25, .25, .25))); al.lie(vo, 0, ra, 'Fac'); al.lie(ra, 0, al.p, 'Alpha'); rc = al.rampe((0, lin('#4a6a78')), (.08, lin('#e6f6ff'))); al.lie(vo, 0, rc, 'Fac'); al.lie(rc, 0, al.p, 'Base Color'); al.set(Roughness=.15)
    for s in (1, -1):
        for x0, l, an, la in ((1.75, 5.0, 1.38, .62), (.95, 4.6, 1.78, .80)):
            def ct(t, l=l, la=la):
                a = 6.283 * t; u = (1 - math.cos(a)) / 2; return u * l, math.sin(a) * la * (.35 + .75 * u) * (1.1 if a > 3.14 else .7)
            o = pose(aile(al, ct), (x0, s * .2, .3), (.06, 0, s * an)); o.scale = (1, s, 1)
    rendu(nom('libellule'))
if quoi == 'papillon':  # une aile droite (avant + arrière) et le corps, 5 cm
    for i, (c1, c2, c3) in enumerate([('#2f7de0', '#7fd0ff', '#10203a'), ('#f59a1e', '#ffd257', '#2a1a10')]):
        neuf(6, 6, px, ech, soleil=2.6, ciel=1.2); m = Mat('aile'); at = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); m.lie(at, 0, m.p, 'Base Color'); m.set(Roughness=.5)
        for (ox, l, an, la) in ((.35, 2.75, .72, 1.15), (-.1, 2.1, -.62, 1.15)):
            V, F, K = [], [], []; na, nr = 160, 40; A, B, C = [Vector(lin(c)) for c in (c1, c2, c3)]
            for a in range(na + 1):
                t = a / na * 6.283
                for k in range(nr + 1):
                    q = k / nr; u = (1 - math.cos(t)) / 2; fest = 1 + .035 * math.cos(t * 13) * u; x, y = (.5 + (u - .5) * q) * l * fest, math.sin(t) * la * (.3 + .8 * u) * q * fest; V.append((x * math.cos(an) - y * math.sin(an) + .06, x * math.sin(an) + y * math.cos(an) + ox, .15 * (1 - q)))
                    av = math.atan2(y, x + .1); ner = math.exp(-((((av * 7) % 1) - .5) / .07) ** 2) * .7; d = x / l; c = A.lerp(B, max(0, min(1, 1.2 - abs(d - .5) * 2.4))); c = c.lerp(C, max(ner * .8, min(1, max(0, (q * (.55 + .5 * u) - .80) / .06)))); 
                    if .86 < q * (.55 + .5 * u) + 0 < .95 and math.cos(t * 13) > .3: c = Vector((1, 1, .95))
                    K.append((*c, 1))
            for a in range(na):
                for k in range(nr): p = a * (nr + 1) + k; F.append((p, p + 1, p + nr + 2, p + nr + 1))
            me = maille('a', V, F, m); ca = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [float(x) for c in K for x in c]); pose(me)
        rendu(nom(f'aile{i}'))
    neuf(6, 6, px, ech); n = Mat('n'); n.set(Base_Color=(*lin('#2a211b'), 1), Roughness=.6); v, f = ico(3); pose(maille('c', [(x * .16, y * 1.15, z * .16) for x, y, z in v], f, n), (0, -.15, 0)); pose(maille('t', [(x * .2, y * .2, z * .2) for x, y, z in v], f, n), (0, 1.02, 0))
    for s in (1, -1):
        VV = []; 
        for k in range(12): t = k / 11; VV += [(s * (.08 + .75 * t ** 1.4) - .025, 1.1 + 1.0 * t, .1), (s * (.08 + .75 * t ** 1.4) + .025, 1.1 + 1.0 * t, .1)]
        pose(maille('an', VV, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(11)], n))
    rendu(nom('papillon-corps'))
