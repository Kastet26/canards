"""Ce qui entoure le village : sapins, arbre de Noël, arbres nus, rochers, lampadaire, bonhomme de neige, gens, patineurs, cerf, montgolfière, barrières, pont.   python nature.py sortie/ px échantillons [nom…]"""
from base import *
D, px, ech, Q = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
def veut(n): return not Q or n in Q
def aiguilles(c='#1f4a34', neige=.75):
    """vert sombre dessous, neige sur ce qui regarde le ciel"""
    m = Mat('aig'); g = m.n('ShaderNodeNewGeometry'); a = m.n('ShaderNodeVertexColor', {'layer_name': 'k'}); s = m.n('ShaderNodeSeparateColor'); m.lie(a, 0, s, 0); n = m.n('ShaderNodeTexNoise', Scale=1.6, Detail=6.0, Roughness=.65); m.lie(g, 'Position', n, 'Vector')
    x = m.n('ShaderNodeMath', {'operation': 'ADD'}); m.t.links.new(s.outputs[0], x.inputs[0]); m.lie(n, 0, x, 1); k = 1.24 - neige * .5; r = m.rampe((k - .10, (0, 0, 0)), (k + .06, (1, 1, 1))); r2 = r; dv = m.n('ShaderNodeMath', {'operation': 'MULTIPLY'}); dv.inputs[1].default_value = .55; m.t.links.new(x.outputs[0], dv.inputs[0]); r.color_ramp.elements[0].position = (k - .10) * .55; r.color_ramp.elements[1].position = (k + .06) * .55; m.lie(dv, 0, r2, 'Fac')
    v = m.rampe((.3, tuple(q * .5 for q in lin(c))), (.7, lin(c))); m.lie(n, 0, v, 'Fac'); y = m.melange(); m.lie(r2, 0, y, 0); m.lie(v, 0, y, 1); y.inputs[2].default_value = (.84, .90, .98, 1); m.lie(y, 0, m.p, 'Base Color'); m.set(Roughness=.7); return m
def sapin(R, H, graine, m, etages=11, x0=0, y0=0):
    """étages de branches retombantes, faites de rameaux dentelés"""
    r = random.Random(graine); V, F, K = [], [], []
    for e in range(etages):
        t = e / (etages - 1); z = .5 + (H - .9) * t ** .92; L = R * (1 - t) ** .88 + .22; n = max(5, round(13 - 7 * t)); dec = r.random() * 6.28
        for b in range(n):
            a = dec + b * 6.283 / n + r.uniform(-.14, .14); l = L * r.uniform(.84, 1.08); pas = 9; ca, sa = math.cos(a), math.sin(a)
            for q in range(pas):   # la branche : une suite de petits éventails
                for s in (-1, 0, 1):
                    u0 = q / pas; u1 = min(1, u0 + .30); w = .42 * l * (1 - u0 * .8) * (.45 if s else .16); an = s * r.uniform(.50, .85); lo = l * .34 * (1 - u0 * .62)
                    bx, bz = l * u0, z - .42 * l * u0 ** 1.5 + .10 * l * u0; dx, dy = math.cos(an) * lo, math.sin(an) * lo; k0 = len(V)
                    for (px_, py_, dz, kk) in ((bx, 0, 0, .62 - .25 * u0), (bx + dx * .5 - dy * .22, dy * .5 + dx * .22, .02, .42), (bx + dx, dy, -.24 * lo, .15 + .25 * r.random()), (bx + dx * .5 + dy * .22, dy * .5 - dx * .22, .02, .42)):
                        V.append((x0 + ca * px_ - sa * py_, y0 + sa * px_ + ca * py_, bz + dz)); K.append((kk + .18 * t, 0, 0, 1))
                    F.append((k0, k0 + 1, k0 + 2, k0 + 3))
    me = maille('sapin', V, F, m, False); c = me.color_attributes.new('k', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', [float(q) for k in K for q in k]); o = pose(me); cyl(bois('#4a3222', 'Z'), (x0, y0, 0), (x0, y0, H * .8), .22, .06, 10); return o
S0 = dict(soleil=1.7, ciel=.70)
for i, (R, H, g) in enumerate(((3.1, 8.0, 1), (2.6, 7.2, 5), (3.5, 9.4, 8), (2.1, 5.4, 12))):
    if veut(f'sapin{i}'): scene(9.4, 11.4, px, ech, 22, **S0); sapin(R, H, g, aiguilles(neige=(.50, .34, .42, .60)[i]), (11, 10, 13, 8)[i]); butte(neige(), 0, 0, R * .62, R * .62, .4, i); sort(D, f'sapin{i}', False, (0, .13))
if veut('noel'):
    scene(11.4, 15, px, ech, 30, **S0); R, H = 3.9, 11.5; sapin(R, H, 21, aiguilles('#1c5236', .42), 15); r = random.Random(4); C = ['#ffd24a', '#ff4a36', '#ffb84a', '#6ab4ff', '#ffd24a']; M = [lueur(c, 1.6, 26) for c in C]; O = [uni('#c8232c', .15, .6), uni('#d9a441', .15, 1)]
    for k in range(120): t = r.random() ** 1.25; a = r.random() * 6.283; z = .9 + (H - 1.6) * t; q = (R * (1 - t) ** .88 + .1) * .93; p = (math.cos(a) * q, math.sin(a) * q, z - .30 * q * .6); boule(M[k % 5], p, .13, 2) if k % 3 else boule(O[k % 2], p, .24, 3)
    E = lueur('#ffe07a', 1.6, 30); V = [(0, -.22, H + .2), (0, .22, H + .2)] + [(math.sin(k * math.pi / 5) * (.85 if k % 2 == 0 else .36), 0, H + .2 + math.cos(k * math.pi / 5) * (.85 if k % 2 == 0 else .36)) for k in range(10)]; pose(maille('et', V, [(s, 2 + k, 2 + (k + 1) % 10) for k in range(10) for s in (0, 1)], E, False)); [lampe((math.cos(a) * 3.4, math.sin(a) * 3.4, z), 13) for a in (-.6, -1.57, -2.5, .8, 2.4) for z in (2.0, 5.5)]; butte(neige(), 0, 0, 3.4, 3.4, .5, 5); sort(D, 'noel', decal=(0, .16))
for i in range(2):
    if veut(f'arbre{i}'):
        scene(9, 9, px, ech, 16, **S0); r = random.Random(30 + i); B = uni('#4a3a30', .85, neige=.5)
        def branche(p, d, l, e, n):
            q = p + d * l; cyl(B, p, q, e, e * .72, 8, False)
            if n: [branche(q, (d + Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-.15, .5))) * .72).normalized(), l * r.uniform(.66, .86), e * .66, n - 1) for _ in range(3 if n > 2 else 2)]
        branche(Vector((0, 0, 0)), Vector((0, 0, 1)), 1.5, .28, 6); butte(neige(), 0, 0, 1.1, 1.1, .4, i); sort(D, f'arbre{i}', False)
for i in range(3):
    if veut(f'rocher{i}'): scene(8, 8, px, ech, 0, **S0); R = uni('#77787c', .85, neige=.80, grain=.2); pose(galet(50 + i, .7, .42, 5, R), (0, 0, .5), (0, 0, i), 2.3); pose(galet(60 + i, .7, .42, 4, R), (1.9, -1.0, .3), (0, 0, i * 2), 1.3); pose(galet(70 + i, .7, .42, 4, R), (-1.8, 1.1, .2), (0, 0, i * 3), 1.0); sort(D, f'rocher{i}', False)
if veut('lampadaire'):
    scene(5, 7, px, ech, 40, **S0); F = uni('#17231f', .4, .5); cyl(F, (0, 0, 0), (0, 0, .5), .28, .18, 16); cyl(F, (0, 0, .5), (0, 0, 3.6), .08, .07, 12); boite(F, -.3, .3, -.3, .3, 3.55, 3.65, .02); g = lueur('#ffd08a', 1.4, 22); boite(g, -.23, .23, -.23, .23, 3.65, 4.3, .02); boite(F, -.32, .32, -.32, .32, 4.3, 4.4, .02); coussin(neige(), (-.36, -.36, 4.4), (.72, 0, 0), (0, .72, 0), .26, 12, 12, 1, rond=.3); lampe((0, -.6, 3.4), 9); butte(neige(), 0, 0, .7, .7, .3, 1); sort(D, 'lampadaire', decal=(0, .15))
if veut('bonhomme'):
    scene(5, 6, px, ech, 40, **S0); N = neige(); boule(N, (0, 0, .75), (.95, .95, .85), 5); boule(N, (0, 0, 1.95), .68, 5); boule(N, (0, 0, 2.9), .48, 5); K = uni('#111111', .4); [boule(K, (s * .16, -.44, 3.03), .06, 2) for s in (1, -1)]; [boule(K, (0, -.66, z), .07, 2) for z in (1.75, 2.1)]; cyl(uni('#e8741e', .5), (0, -.42, 2.9), (0, -.95, 2.85), .08, .01, 10); cyl(K, (0, .03, 3.25), (0, .03, 3.3), .5, n=26); cyl(K, (0, .03, 3.3), (0, .03, 3.85), .34, n=26); R = uni('#c8232c', .7); cyl(R, (0, 0, 2.45), (0, 0, 2.62), .46, n=26); boite(R, .1, .32, -.62, -.5, 1.7, 2.5, .03); [cyl(bois('#4a3222'), (s * .6, -.1, 2.1), (s * 1.5, -.3, 2.7), .05, .03, 8) for s in (1, -1)]; butte(N, 0, 0, 1.2, 1.2, .3, 3); sort(D, 'bonhomme', False, (0, .12))
def humain(manteau, bonnet, pant='#2a3040', pose_=0, echarpe='#f0e2bf', robe=False, patins=True, sac=0):
    """un petit personnage de 2,8 cm, tourné vers le bas ; pose_ -1..1 : la jambe d'élan"""
    M, B, P, E, C = uni(manteau, .75), uni(bonnet, .8), uni(pant, .75), uni(echarpe, .8), uni('#e8b795', .55); a = pose_
    for s in (1, -1):
        h = Vector((s * .16, 0, 1.15)); f = Vector((s * (.18 + .55 * max(0, a * s)), .10 + .75 * max(0, a * s), .14 + .25 * max(0, a * s))); cyl(P, h, f, .15, .11, 12); boite(uni('#3a2a22', .5), f.x - .11, f.x + .11, f.y - .26, f.y + .14, f.z - .1, f.z + .08, .03)
        if patins: boite(uni('#c9ccd2', .2, 1), f.x - .02, f.x + .02, f.y - .32, f.y + .18, f.z - .17, f.z - .1, 0)
        q = Vector((s * .32, 0, 1.85)); w = Vector((s * (.78 + .1 * abs(a)), -.18 + .34 * s * a, 1.5)); cyl(M, q, w, .13, .11, 12); boule(B, w, .13, 3)
    cyl(M, (0, 0, .75 if robe else 1.0), (0, 0, 1.75), .52 if robe else .36, .30, 24); boule(M, (0, 0, 1.78), (.36, .28, .28), 4); cyl(E, (0, 0, 1.95), (0, 0, 2.1), .25, .23, 18); boite(E, .02, .2, -.36, -.27, 1.4, 2.0, .02); boule(C, (0, -.02, 2.33), .27, 4); boule(B, (0, .03, 2.42), (.30, .30, .26), 4); boule(E, (0, .05, 2.75), .1, 3); [boule(uni('#111111', .4), (s * .10, -.27, 2.34), .032, 2) for s in (1, -1)]
G = [('#b3201c', '#f0e2bf', '#2a3040', '#1f7a4a', False), ('#2a5fa8', '#c8232c', '#3a3a44', '#f3d27a', True), ('#1f7a4a', '#d9a441', '#4a3222', '#c8232c', False), ('#d9803a', '#2a5fa8', '#2a3040', '#f0e2bf', True)]
for i, (m, b, p, e, ro) in enumerate(G):
    for k, a in enumerate((-1, 1)):
        if veut(f'patineur{i}'): scene(3.6, 4.2, px, ech, 42, **S0); humain(m, b, p, a, e, ro); sort(D, f'patineur{i}{"ab"[k]}', False, (0, .20))
    if veut(f'gens{i}'): scene(3.6, 4.2, px, ech, 42, **S0); humain(('#5a2d6d', '#7a4a2c', '#26586a', '#a83a4a')[i], ('#d9a441', '#f0e2bf', '#c8232c', '#f0e2bf')[i], '#2a2a30', 0, ('#c8232c', '#1f7a4a', '#f0e2bf', '#2a5fa8')[i], i % 2 == 1, False); sort(D, f'gens{i}', False, (0, .20))
for k in range(2):
    if veut(f'cerf{k}'):   # vu presque du dessus, la tête à droite
        scene(7, 4.6, px, ech, 14, **S0); P, S, C = uni('#8a5a34', .85, grain=.2), uni('#e9dcc0', .8), uni('#c9a878', .6); boule(P, (-.2, 0, 2.0), (1.35, .55, .62), 5); boule(P, (.75, 0, 2.15), (.62, .46, .6), 4); boule(S, (-1.5, 0, 2.2), (.26, .16, .2), 3); cyl(P, (1.0, 0, 2.3), (1.75, 0, 3.2), .36, .22, 16); boule(P, (2.05, 0, 3.35), (.50, .22, .24), 4); boule(uni('#1a1210', .4), (2.5, 0, 3.28), .09, 3); [boule(P, (1.75, s * .33, 3.55), (.10, .24, .12), 3) for s in (1, -1)]
        for i, (x, s) in enumerate(((.8, 1), (.8, -1), (-1.1, 1), (-1.1, -1))): d = (.55 if (i in (0, 3)) == (k == 0) else -.45); cyl(P, (x, s * .28, 1.8), (x + d * .4, s * .30, .95), .17, .09, 10); cyl(P, (x + d * .4, s * .30, .95), (x + d * 1.1, s * .30, 0), .09, .06, 10)
        for s in (1, -1):
            a = [Vector((1.8, s * .12, 3.6)), Vector((1.55, s * .5, 4.2)), Vector((1.7, s * .95, 4.7)), Vector((2.1, s * 1.05, 5.1))]; [cyl(C, a[j], a[j + 1], .075 - .015 * j, .06 - .015 * j, 8) for j in range(3)]; [cyl(C, a[j], a[j] + Vector((.5, s * .05, .35)), .05, .015, 8) for j in (1, 2)]
        sort(D, f'cerf{k}', False)
if veut('montgolfiere'):
    scene(23, 23, px * .8, ech, 24, soleil=2.0, ciel=.75); V, F, K = [], [], []; R = 8.6; na, nz = 96, 40; r = lambda t: math.sin(min(t * 1.28, 1) * math.pi * .5) if t < .78 else 1 - .72 * ((t - .78) / .22 * .55 + ((t - .78) / .22) ** 2 * .25)
    for j in range(nz + 1):
        t = j / nz; th = t * math.pi * .86; rr = R * math.sin(th) * (1 if th < math.pi / 2 else 1 - .10 * math.sin((th - math.pi / 2) * 1.6)); z = 20 + R * 1.12 * math.cos(th) - (max(0, th - math.pi / 2) ** 2) * 2.0
        for i in range(na): a = i * 2 * math.pi / na; V.append((math.cos(a) * rr * (1 + .02 * abs(math.sin(a * 12)) * math.sin(th)), math.sin(a) * rr * (1 + .02 * abs(math.sin(a * 12)) * math.sin(th)), z))
    C = ['#c8232c', '#f6ead0', '#d9a441', '#f6ead0']; mm = [uni(c, .5, grain=.04) for c in C] + [uni('#1c4a7a', .5, grain=.04)]
    me = maille('ballon', V, [(j * na + i, (j + 1) * na + i, (j + 1) * na + (i + 1) % na, j * na + (i + 1) % na) for j in range(nz) for i in range(na)]); [me.materials.append(x.m) for x in mm]
    for p in me.polygons: j, i = divmod(p.index, na); p.material_index = 4 if 15 <= j < 19 else (i // 4) % 4
    pose(me); boite(bois('#8a5a34'), -1, 1, -1, 1, 3.6, 5.2, .08); [cyl(uni('#4a3222'), (sx, sy, 5.2), (sx * 1.9, sy * 1.9, 9.6), .04, n=6) for sx in (1, -1) for sy in (1, -1)]; lampe((0, 0, 14), 900, (1, .55, .22), 1); [setattr(x, 'x', 1) for x in []]
    for x in mm: t = x.n('ShaderNodeBsdfTranslucent'); b = next(l.from_node for l in x.t.links if l.to_socket == x.p.inputs['Base Color']); x.t.links.new(b.outputs[0], t.inputs[0]); mx = x.n('ShaderNodeMixShader'); mx.inputs[0].default_value = .45; x.t.links.new(x.p.outputs[0], mx.inputs[1]); x.t.links.new(t.outputs[0], mx.inputs[2]); x.t.links.new(mx.outputs[0], x.sortie.inputs[0])
    sort(D, 'montgolfiere', decal=(0, .345))
if veut('barriere'):   # un passage à niveau : le bras baissé
    scene(8, 3.4, px, ech, 36, **S0); [boite(uni('#c8232c' if k % 2 else '#fbf6ea', .5), -2.9 + .72 * k, -2.18 + .72 * k, -.09, .09, 1.35, 1.6, .02) for k in range(8)]; F = uni('#26272b', .5, .4); boite(F, -3.5, -2.9, -.3, .3, 0, 1.75, .04); coussin(neige(), (-3.55, -.35, 1.75), (.7, 0, 0), (0, .7, 0), .25, 10, 10, 2, rond=.3); g = lueur('#ff2a18', .9, 26); boule(g, (-3.2, -.36, 1.4), .16, 3); boule(g, (2.75, -.1, 1.5), .12, 3); butte(neige(), -3.2, 0, .6, .6, .3, 1); sort(D, 'barriere', decal=(0, .10))
if veut('cloture'): scene(9, 3, px, ech, 36, **S0); B = bois('#7a5236'); [boite(B, x - .09, x + .09, -.09, .09, 0, 1.35, .02) for x in (-3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9)]; [boite(B, -4.1, 4.1, -.06, .06, z, z + .16, .02) for z in (.5, .95)]; N = neige(); coussin(N, (-4.1, -.1, 1.1), (8.2, 0, 0), (0, .2, 0), .14, 40, 4, 2, rond=.1); [boule(N, (x, 0, 1.4), (.15, .15, .1), 3) for x in (-3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9)]; sort(D, 'cloture', False, (0, .05))
if veut('portail'):   # l'entrée d'un tunnel, vue de dessus : l'arche de pierre et la neige ; le trou est à droite
    scene(6, 9, px, ech, 0, **S0); P = pierre('#8a8580', 1.4); N = neige()
    for k in range(13): a = (k - 6) / 6 * 1.35; boite(P, .2, 1.3, math.sin(a) * 2.7 - .42, math.sin(a) * 2.7 + .42, math.cos(a) * 2.2 + .6, math.cos(a) * 2.2 + 1.5, .07, (-a, 0, 0))
    [boite(P, .2, 1.4, s * 3.3 - .6, s * 3.3 + .6, 0, 2.0, .08) for s in (1, -1)]; coussin(N, (-2.4, -4, 2.8), (3.3, 0, 0), (0, 8, 0), .7, 30, 40, 8, .3, 1.2); sort(D, 'portail', False)
