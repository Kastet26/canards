"""La locomotive à vapeur, son tender et les voitures. Vu de dessus, l'avant à droite.   python train.py sortie/ px échantillons [nom…]"""
from base import *
D, px, ech, Q = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
def veut(n): return not Q or n in Q
def roues(xs, r=.62, c='#1a1a1c', y=1.22):
    M = uni(c, .4, .6)
    for x in xs:
        for s in (1, -1): cyl(M, (x, s * y, r), (x, s * (y + .22), r), r, n=30)
def attelage(x, s): A = uni('#2a2a2c', .4, .8); boite(A, min(x, x + s * .5), max(x, x + s * .5), -.12, .12, .75, .95, .02); boule(A, (x + s * .5, 0, .86), .2, 3)
def tampons(x, s):
    A = uni('#3a3a3e', .35, .9)
    for y in (.95, -.95): cyl(A, (x, y, .95), (x + s * .3, y, .95), .11, n=14); cyl(A, (x + s * .3, y, .95), (x + s * .36, y, .95), .27, n=20)
if veut('loco'):
    scene(12.6, 4.8, px, ech, soleil=3.0, ciel=.68)
    N, V, R, L, F = uni('#1b1c20', .38, .55, neige=.0), uni('#14573a', .28, .25, verni=.8), uni('#b3201c', .35, .1, verni=.5), uni('#d9a441', .22, 1), uni('#26272b', .5, .4)
    boite(N, -5.3, 4.9, -1.15, 1.15, .7, 1.0); boite(F, -1.9, 4.6, -1.62, 1.62, 1.18, 1.28, .03)
    for s in (1, -1): boite(R, -1.9, 4.6, s * 1.62 - .06, s * 1.62 + .06, 1.10, 1.30, .02); boite(R, 4.6, 4.72, s * .2, s * 1.6, .8, 1.35, .03) if s > 0 else boite(R, 4.6, 4.72, -1.6, -.2, .8, 1.35, .03)
    roues((-1.0, .75, 2.5), .92, '#8e1a17', 1.32); roues((4.1, -3.2, -4.5), .5, '#1a1a1c', 1.2)
    A = uni('#c9ccd2', .25, 1)
    for s in (1, -1): boite(A, -1.1, 2.7, s * 1.66 - .05, s * 1.66 + .05, .62, .80, .02); cyl(N, (3.0, s * 1.40, 1.0), (4.3, s * 1.40, 1.0), .42, n=26); boite(A, 1.2, 3.0, s * 1.52 - .04, s * 1.52 + .04, .92, 1.02, .01); cyl(L, (4.3, s * 1.4, 1.0), (4.38, s * 1.4, 1.0), .34, n=22)
    cyl(V, (-1.9, 0, 2.05), (3.3, 0, 2.05), .98, n=60); cyl(N, (3.3, 0, 2.05), (4.75, 0, 2.05), 1.02, n=60); cyl(N, (4.75, 0, 2.05), (4.86, 0, 2.05), .9, .5, n=50)
    for x in (-1.2, .05, 1.35, 2.6, 3.3): cyl(L, (x - .05, 0, 2.05), (x + .05, 0, 2.05), 1.01, n=60)
    cyl(N, (3.95, 0, 2.9), (3.95, 0, 3.5), .40, .36, n=40); cyl(N, (3.95, 0, 3.5), (3.95, 0, 4.1), .36, .50, n=40); T = uni('#050505', .9); cyl(L, (3.95, 0, 4.0), (3.95, 0, 4.12), .53, n=40); cyl(T, (3.95, 0, 4.1), (3.95, 0, 4.17), .40, n=36)
    cyl(L, (1.9, 0, 2.8), (1.9, 0, 3.35), .46, n=40); boule(L, (1.9, 0, 3.35), (.46, .46, .34)); cyl(V, (.55, 0, 2.8), (.55, 0, 3.2), .40, n=36); boule(V, (.55, 0, 3.2), (.40, .40, .28))
    for y in (.18, -.18): cyl(L, (-.85, y, 2.9), (-.85, y, 3.55), .09, n=16); boule(L, (-.85, y, 3.55), .13, 3)
    cyl(L, (3.0, .42, 2.9), (3.0, .42, 3.15), .05, n=10); boule(L, (3.0, .42, 3.2), (.2, .2, .22), 3)   # la cloche
    for s in (1, -1): cyl(L, (-1.8, s * .72, 2.85), (4.4, s * .72, 2.85), .045, n=10); [boule(L, (x, s * .72, 2.85), .085, 2) for x in (-1.0, .6, 2.2, 3.8)]
    boite(V, -4.95, -1.85, -1.5, 1.5, 1.0, 3.3, .08)
    P = [(1.72 * math.sin(t), 3.05 + .62 * math.cos(t)) for t in [(-1 + 2 * k / 24) * 1.25 for k in range(25)]]; K = uni('#1d2024', .55, .2, neige=.42); extrude_x(K, P + [(y, z - .09) for y, z in P[::-1]], -5.35, -1.55, 0, True)
    boite(F, -3.9, -2.9, -.5, .5, 3.6, 3.75, .05); [boite(L, -5.2, -1.7, s * 1.60 - .03, s * 1.60 + .03, 3.12, 3.2, .01) for s in (1, -1)]
    cyl(N, (4.75, 0, 3.05), (5.15, 0, 3.05), .30, n=30); G = lueur('#ffe2a0', 1.2, 30); cyl(G, (5.15, 0, 3.05), (5.2, 0, 3.05), .26, n=30); cyl(L, (5.08, 0, 3.05), (5.18, 0, 3.05), .33, n=30); lampe((5.8, 0, 2.6), 26, (1, .85, .55))
    C = uni('#a81d1a', .35, .1, neige=.5, verni=.4); [pose(maille('soc', [(4.7, 0, 1.25), (4.7, s * 1.75, 1.15), (4.95, s * 1.75, .15), (6.0, 0, .12), (5.35, 0, 1.1)], [(0, 1, 2, 3, 4)], C, False)) for s in (1, -1)]   # le chasse-neige
    lampe((-4.2, 0, 2.4), 10, (1, .4, .12)); attelage(-5.3, -1); sort(D, 'loco')
if veut('tender'):
    scene(6.6, 4.8, px, ech, soleil=3.0, ciel=.68); V, L, N = uni('#14573a', .28, .25, verni=.8), uni('#d9a441', .22, 1), uni('#1b1c20', .4, .5)
    boite(N, -2.7, 2.7, -1.2, 1.2, .7, 1.0); roues((-1.8, 0, 1.8), .55)
    for a in ((-2.7, 2.7, 1.38, 1.5), (-2.7, 2.7, -1.5, -1.38), (-2.7, -2.55, -1.5, 1.5), (2.55, 2.7, -1.5, 1.5)): boite(V, a[0], a[1], a[2], a[3], 1.0, 2.7, .04); boite(L, a[0] - .02, a[1] + .02, a[2] - .02, a[3] + .02, 2.66, 2.74, .02)
    boite(N, -2.6, 2.6, -1.4, 1.4, 1.6, 2.0); K = uni('#0d0d10', .32, .1); r = random.Random(4)
    for k in range(230): x, y = r.uniform(-1.5, 2.45), r.uniform(-1.3, 1.3); g = galet(k % 12, .8, .32, 2, K); pose(g, (x, y, 2.0 + .75 * max(0, 1 - (y / 1.6) ** 2) * (1 - ((x - .4) / 3) ** 2) + r.uniform(-.1, .1)), (r.uniform(0, 6), r.uniform(0, 6), 0), r.uniform(.13, .28))
    boite(V, -2.55, -1.6, -1.38, 1.38, 2.0, 2.62, .05); cyl(L, (-2.08, 0, 2.62), (-2.08, 0, 2.75), .32, n=26); attelage(-2.7, -1); attelage(2.7, 1); sort(D, 'tender', False)
def voiture(nom, c, creme='#f0e2bf', cadeau=False):
    scene(11.6, 4.8, px, ech, soleil=3.0, ciel=.72); C, K, N, L = uni(c, .3, .1, verni=.7), uni(creme, .4), uni('#1f2023', .5, .4), uni('#d9a441', .25, 1)
    boite(N, -5.1, 5.1, -1.3, 1.3, .75, .98); roues((-4.1, -3.0, 3.0, 4.1), .48); boite(C, -4.7, 4.7, -1.5, 1.5, .98, 1.95, .05); boite(K, -4.7, 4.7, -1.48, 1.48, 1.95, 2.95, .05); g = lueur('#ffcf85', .8, 7)
    for x in [-4.1 + 1.02 * i for i in range(9)]: [boite(g, x - .33, x + .33, s * 1.5 - .02, s * 1.5 + .02, 2.08, 2.78, 0) for s in (1, -1)]
    T = uni(c, .42, .1, neige=.30); P = [(1.62 * math.sin(t), 2.72 + .62 * math.cos(t)) for t in [(-1 + 2 * k / 24) * 1.35 for k in range(25)]]; extrude_x(T, P + [(y, z - .08) for y, z in P[::-1]], -5.0, 5.0, 0, True)
    [boite(L, -4.95, 4.95, s * 1.60 - .025, s * 1.60 + .025, 2.80, 2.88, .01) for s in (1, -1)]
    boite(K, -4.2, 4.2, -.62, .62, 3.2, 3.52, .04); [boite(g, x - .3, x + .3, s * .62 - .03, s * .62 + .05 * s + .03, 3.26, 3.50, 0) for x in [-3.8 + .76 * i for i in range(11)] for s in (1, -1)]
    [boite(g, x - .27, x + .27, -.34, .34, 3.54, 3.60, .02) for x in [-3.4 + 1.36 * i for i in range(6)]]   # les verrières du toit : c'est elles qu'on voit briller
    U = uni(c, .45, .1, neige=.42); [boite(U, x - .30, x + .30, -.70, .70, 3.50, 3.62, .04) for x in (-4.0, 4.0)]; boite(U, -4.3, 4.3, .36, .72, 3.50, 3.60, .03); boite(U, -4.3, 4.3, -.72, -.36, 3.50, 3.60, .03); [boite(U, x - .38, x + .38, -.36, .36, 3.50, 3.60, .02) for x in [-2.72 + 1.36 * i for i in range(5)]]
    for x in (-2.05, 2.05): cyl(N, (x, 1.05, 3.1), (x, 1.05, 3.5), .13, n=16); boule(N, (x, 1.05, 3.5), (.2, .2, .1), 3)
    for x in (5.0, -5.0): [cyl(L, (x, y, 1.0), (x, y, 1.9), .03, n=8) for y in (-1.2, -.6, .6, 1.2)]
    [lampe((x, s * 1.9, 1.7), 3.2) for x in (-3.6, -1.2, 1.2, 3.6) for s in (1, -1)]; attelage(-5.1, -1); attelage(5.1, 1); sort(D, nom)
for n, c in (('voiture0', '#9c1f22'), ('voiture1', '#1c4a7a'), ('voiture2', '#7a4a1c')):
    if veut(n): voiture(n, c)
def paquet(x, y, z, a, b, h, c, r, rot=0):
    P, U = uni(c, .45, 0, grain=.05), uni(r, .3, .2); o = []
    o.append(boite(P, x - a, x + a, y - b, y + b, z, z + h, .03, (0, 0, rot))); o.append(boite(U, x - a * 1.02, x + a * 1.02, y - .07, y + .07, z, z + h + .02, .01, (0, 0, rot))); o.append(boite(U, x - .07, x + .07, y - b * 1.02, y + b * 1.02, z, z + h + .02, .01, (0, 0, rot)))
    for s in (1, -1): boule(U, (x + math.cos(rot + .7) * .16 * s, y + math.sin(rot + .7) * .16 * s, z + h + .1), (.17, .10, .09), 3, (0, 0, rot + .7))
if veut('cadeaux'):
    scene(11.6, 4.8, px, ech, soleil=3.0, ciel=.72); B, N = bois('#a8703e'), uni('#1f2023', .5, .4); boite(N, -5.1, 5.1, -1.3, 1.3, .75, .98); roues((-4.1, -3.0, 3.0, 4.1), .48); boite(B, -5, 5, -1.5, 1.5, .98, 1.1, .02)
    for s in (1, -1): [boite(B, -5, 5, s * 1.5 - .07, s * 1.5 + .07, 1.15 + .42 * k, 1.50 + .42 * k, .03) for k in range(3)]; [boite(B, s * 5 - .07, s * 5 + .07, -1.5, 1.5, 1.15 + .42 * k, 1.50 + .42 * k, .03) for k in range(3)]; [boite(N, x - .08, x + .08, s * 1.58 - .05, s * 1.58 + .05, 1.0, 2.5, .01) for x in (-4.2, -1.4, 1.4, 4.2)]
    r = random.Random(9); T = ['#c8232c', '#1f7a4a', '#f1e7cf', '#2a5fa8', '#d9a441', '#7a2d7d', '#e8764a']; U = ['#f3d27a', '#f3e9d5', '#c8232c', '#f3d27a', '#a81d1a', '#f3d27a', '#f3e9d5']; k = 0
    for z in (1.1, 1.75):
        for i in range(8):
            for j in range(3):
                if z > 1.5 and r.random() < .35: continue
                k += 1; q = r.randrange(7); paquet(-4.3 + i * 1.22 + r.uniform(-.12, .12), -.92 + j * .92 + r.uniform(-.06, .06), z, r.uniform(.40, .58), r.uniform(.34, .44), r.uniform(.5, .95), T[q], U[q], r.uniform(-.3, .3))
    attelage(-5.1, -1); attelage(5.1, 1); sort(D, 'cadeaux', False)
if veut('fourgon'):
    scene(9.6, 4.8, px, ech, soleil=3.0, ciel=.72); C, N, L = uni('#a3271f', .4, .05, verni=.4), uni('#1f2023', .5, .4), uni('#d9a441', .25, 1); T = uni('#3a2f2b', .6, .1, neige=.55); boite(N, -4.2, 4.2, -1.3, 1.3, .75, .98); roues((-3.2, -2.2, 2.2, 3.2), .48); boite(C, -3.4, 3.4, -1.45, 1.45, .98, 2.8, .05)
    P = [(1.65 * math.sin(t), 2.55 + .55 * math.cos(t)) for t in [(-1 + 2 * k / 20) * 1.3 for k in range(21)]]; extrude_x(T, P + [(y, z - .08) for y, z in P[::-1]], -4.15, 4.15, 0, True); boite(C, -.9, 1.1, -1.1, 1.1, 3.0, 3.9, .05); g = lueur('#ffcf85', .8, 9)
    [boite(g, x, x + .5, s * 1.1 - .03, s * 1.1 + .03, 3.3, 3.75, 0) for x in (-.65, .3) for s in (1, -1)]; [boite(g, x - .03, x + .03, y - .35, y + .35, 3.3, 3.75, 0) for x in (-.9, 1.1) for y in (-.5, .5)]; boite(T, -1.15, 1.35, -1.3, 1.3, 3.9, 4.05, .05)
    cyl(N, (2.3, .6, 3.0), (2.3, .6, 3.9), .15, n=18); cyl(N, (2.3, .6, 3.9), (2.3, .6, 4.0), .24, n=18); f = lueur('#ff2a18', 1.2, 30); [cyl(f, (-4.2, y, 1.9), (-4.3, y, 1.9), .2, n=20) for y in (1.1, -1.1)]; [cyl(L, (-4.1, y, 1.0), (-4.1, y, 1.9), .03, n=8) for y in (-1.3, -.6, .6, 1.3)]; cyl(L, (-4.1, -1.35, 1.9), (-4.1, 1.35, 1.9), .035, n=8)
    [lampe((x, s * 1.8, 1.8), 3) for x in (-1.6, 1.6) for s in (1, -1)]; lampe((-4.8, 0, 1.6), 5, (1, .12, .06)); attelage(4.2, 1); sort(D, 'fourgon')
if veut('colis'): scene(3, 3, px, ech, 18); paquet(0, 0, 0, .95, .8, 1.1, '#c8232c', '#f3d27a', .15); sort(D, 'colis', False)
if veut('voie'):   # un bout de voie : 12 traverses, le fond de neige tassée et de ballast
    scene(14, 5.4, px, ech, soleil=2.8, ciel=.72); B, A, K = bois('#4d3828', 'Y'), uni('#9a9da3', .25, 1), uni('#6b6660', .8, 0, grain=.3); r = random.Random(3); S = uni('#6d6a68', .8, neige=.62); s2 = neige()
    for k in range(-8, 9): boite(B, k - .26 + r.uniform(-.04, .04), k + .26 + r.uniform(-.04, .04), -1.75, 1.75, .12, .42, .04, (0, 0, r.uniform(-.02, .02)))
    for s in (1, -1): boite(A, -9, 9, s * 1.02 - .05, s * 1.02 + .05, .6, .72, .015); boite(uni('#5a3d2c', .6, .7), -9, 9, s * 1.02 - .11, s * 1.02 + .11, .42, .5, .01); boite(uni('#5a3d2c', .6, .7), -9, 9, s * 1.02 - .035, s * 1.02 + .035, .5, .62, 0)
    ga = [galet(k, .8, .3, 2, K) for k in range(14)]; gn = [galet(k + 30, .7, .3, 2, S) for k in range(10)]
    P = semis(7, 4.3, [(.10, .17, 5200)], .8, 0, 5)   # se répète tous les 7 cm : les bords se raccordent
    for x, y, q in P:
        G = r.choice(ga if r.random() < .55 else gn); a = (r.uniform(0, 6), r.uniform(0, 6), r.uniform(0, 6)); z = .02 + .24 * max(0, 1 - max(0, abs(y) - 1.5) / .7)
        for d in (-7, 0, 7): pose(G, (x + d, y, z), a, q)
    for k in range(-1, 1): boite(s2, -9, 9, -2.05, 2.05, -.3, .10, .2)
    sort(D, 'voie', False)
