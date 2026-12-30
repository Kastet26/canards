"""La berge : un tapis de mousse, de brins d'herbe et de minuscules fleurs, 200 × 130 cm d'un seul tenant. Rend aussi mousse-h.png, la hauteur (pour un bord d'eau découpé)."""
from socle import *
import time
sortie = sys.argv[1]; px = float(sys.argv[2]); ech = int(sys.argv[3]); L, H = (200, 130) if len(sys.argv) < 6 else (float(sys.argv[4]), float(sys.argv[5]))
t = time.time(); s = neuf(L, H, px, ech, transp=False, soleil=3.0, ciel=1.0); rd = random.Random(3); rg = np.random.default_rng(3)
def vert(nom, a, b, c, rough=.75):
    m = Mat(nom); i = m.n('ShaderNodeObjectInfo'); g = m.n('ShaderNodeNewGeometry'); n = m.n('ShaderNodeTexNoise', Scale=.07, Detail=4.0); m.lie(g, 'Position', n, 'Vector')
    r = m.rampe((.3, lin(a)), (.52, lin(b)), (.72, lin(c))); m.lie(n, 0, r, 'Fac'); hs = m.n('ShaderNodeHueSaturation'); m.lie(r, 0, hs, 'Color')
    mp = m.n('ShaderNodeMapRange'); m.lie(i, 'Random', mp, 0); mp.inputs[3].default_value = .72; mp.inputs[4].default_value = 1.35; m.lie(mp, 0, hs, 'Value'); m.lie(hs, 0, m.p, 'Base Color'); m.set(Roughness=rough); m.sock(m.p.inputs, 'Subsurface Weight').default_value = .15; m.sock(m.p.inputs, 'Subsurface Radius').default_value = (.3, .5, .1); return m
MO = vert('mousse', '#4d7a22', '#7fa82f', '#a9c63f'); HE = vert('herbe', '#3f7a2a', '#6aa03a', '#94c152', .5); TE = Mat('terre'); TE.set(Base_Color=(*lin('#3d4a1f'), 1), Roughness=.95)
def coul(nom, c, rough=.5):
    m = Mat(nom); m.set(Base_Color=(*lin(c), 1), Roughness=rough); return m
BL, JA, BE, RO = coul('blanc', '#f6f3ee'), coul('jaune', '#f4c52a'), coul('bleu', '#6f9bea'), coul('rose', '#ee8fb4')
# le relief : des coussins de mousse
def relief(x, y): return 1.5 * noise.noise(Vector((x * .085, y * .085, 1))) + .8 * noise.noise(Vector((x * .22, y * .22, 5))) + .35 * noise.noise(Vector((x * .6, y * .6, 9)))
nx, ny = int(L * 1.6), int(H * 1.6); V = []; F = []
for j in range(ny + 1):
    for i in range(nx + 1):
        x, y = (i / nx - .5) * (L + 6), (j / ny - .5) * (H + 6); V.append((x, y, relief(x, y)))
for j in range(ny):
    for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
pose(maille('sol', V, F, TE))
# une touffe de mousse = une petite étoile de brins ; un brin d'herbe = une lame courbe
def lames(n, haut, larg, ouv, mat, graine, seg=3):
    r = random.Random(graine); V = []; F = []
    for _ in range(n):
        a = r.uniform(0, 6.283); inc = r.uniform(.15, 1) * ouv; h = haut * r.uniform(.6, 1.1); w = larg * r.uniform(.7, 1.2); d = (math.cos(a), math.sin(a)); q = (-d[1], d[0]); x0, y0 = r.uniform(-.25, .25) * haut, r.uniform(-.25, .25) * haut; b = len(V)
        for k in range(seg + 1):
            u = k / seg; av = math.sin(inc * u) * h * u ** .6 * 1.0; z = h * u * math.cos(inc * u); l = w * (1 - u) ** .7 * .5
            V += [(x0 + d[0] * av + q[0] * l, y0 + d[1] * av + q[1] * l, z), (x0 + d[0] * av - q[0] * l, y0 + d[1] * av - q[1] * l, z)]
        for k in range(seg): F.append((b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2))
    return maille('lames', V, F, mat)
MT = [lames(26, .75, .16, 1.35, MO, i) for i in range(8)]; HT = [lames(9, 2.6, .24, 1.25, HE, 50 + i, 5) for i in range(8)]
import bpy
def nuage(nom, mailles, n, ech, filtre=None):
    """une copie par point : objets liés, rangés dans une collection"""
    c = bpy.data.collections.new(nom); bpy.context.scene.collection.children.link(c)
    P = rg.uniform((-L / 2 - 1, -H / 2 - 1), (L / 2 + 1, H / 2 + 1), (n, 2))
    for x, y in P:
        if filtre and not filtre(x, y): continue
        pose(rd.choice(mailles), (x, y, relief(x, y) - .06), (rd.uniform(-.25, .25), rd.uniform(-.25, .25), rd.uniform(0, 6.283)), rd.uniform(*ech), c)
k = L * H / 26000
nuage('mousse', MT, int(100000 * k), (.8, 1.45)); nuage('herbe', HT, int(5200 * k), (.6, 1.25), lambda x, y: noise.noise(Vector((x * .06, y * .06, 30))) > -.02)
print('touffes', round(time.time() - t), flush=True)
def fleur(np_, r, mat, coeur, rc):
    V = []; F = []; mi = []
    for i in range(np_):
        a = 6.283 * i / np_; b = len(V); d = (math.cos(a), math.sin(a)); q = (-d[1], d[0]); lw = r * math.sin(math.pi / np_) * .95
        prof = [(.12, .35, 0), (.45, .95, .1), (.8, 1.0, .12), (1.0, .45, .05)]
        for (u, w, z) in prof: V += [(d[0] * u * r + q[0] * w * lw, d[1] * u * r + q[1] * w * lw, z * r), (d[0] * u * r - q[0] * w * lw, d[1] * u * r - q[1] * w * lw, z * r)]
        for k in range(3): F.append((b + 2 * k, b + 2 * k + 1, b + 2 * k + 3, b + 2 * k + 2)); mi.append(0)
    v, f = ico(2); b = len(V); V += [(x * rc, y * rc, z * rc * .6 + .08 * r) for x, y, z in v]; F += [[i + b for i in x] for x in f]; mi += [1] * len(f)
    m = maille('fleur', V, F, mat); m.materials.append(coeur.m); m.polygons.foreach_set('material_index', mi); return m
FL = [fleur(13, .85, BL, JA, .26), fleur(5, .62, BE, JA, .15), fleur(5, .72, RO, JA, .17), fleur(5, .6, JA, JA, .18)]
c = bpy.data.collections.new('fleurs'); bpy.context.scene.collection.children.link(c)
for (cx, cy) in rg.uniform((-L / 2, -H / 2), (L / 2, H / 2), (int(300 * k), 2)):
    e = rd.choices(range(4), (3, 4, 2, 1.2))[0]
    for _ in range(rd.randint(2, 7) if e else rd.randint(1, 4)):
        x, y = cx + rd.gauss(0, 1.3), cy + rd.gauss(0, 1.3); pose(FL[e], (x, y, relief(x, y) + rd.uniform(.9, 1.7)), (rd.uniform(-.35, .35), rd.uniform(-.35, .35), rd.uniform(0, 6.3)), rd.uniform(.8, 1.2), c)
rendu(os.path.join(sortie, 'mousse.png')); print('fini', round(time.time() - t), 's')
