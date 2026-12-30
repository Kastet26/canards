"""Le village enneigé : maisons, église, gare, quai. Vus penchés de 40°, la façade vers le bas de l'image.   python village.py sortie/ px échantillons [nom…]"""
from base import *
D, px, ech, Q = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
P0 = 40
def veut(n): return not Q or n in Q
def fenetre(x, y, z, l, h, cadre, vitre, volet=None, face='y'):
    """une fenêtre à croisillons sur une façade tournée vers -y (ou ±x)"""
    def B(m, a0, a1, d0, d1, z0, z1, b=.02):
        if face == 'y': boite(m, x + a0, x + a1, y - d1, y - d0, z0, z1, b)
        else: s = 1 if face == 'x' else -1; boite(m, *sorted((x + s * d0, x + s * d1)), y + a0, y + a1, z0, z1, b)
    B(vitre, -l / 2, l / 2, -.03, .02, z, z + h, 0)
    for a in (-l / 2, 0, l / 2): B(cadre, a - .045, a + .045, 0, .09, z, z + h)
    for c in (z, z + h * .55, z + h): B(cadre, -l / 2 - .05, l / 2 + .05, 0, .09, c - .045, c + .045)
    B(cadre, -l / 2 - .14, l / 2 + .14, 0, .24, z - .16, z - .05); B(NEI, -l / 2 - .1, l / 2 + .1, .04, .25, z - .05, z + .07, .05)
    if volet: [B(volet, s * (l / 2 + .28) - .2, s * (l / 2 + .28) + .2, .02, .09, z - .02, z + h + .02) for s in (1, -1)]
def porte(x, y, z, l, h, m, cadre, feu=True):
    boite(cadre, x - l / 2 - .1, x + l / 2 + .1, y - .10, y, z, z + h + .1, .02); boite(m, x - l / 2, x + l / 2, y - .15, y, z, z + h, .02); boule(uni('#d9a441', .2, 1), (x + l * .32, y - .18, z + h * .45), .06, 2); boite(NEI, x - l / 2 - .35, x + l / 2 + .35, y - .7, y, z - .3, z + .02, .1)
    if feu: V = lueur('#ffcf85', 1.0, 14); boule(V, (x + l / 2 + .38, y - .22, z + h * .85), .13, 3); lampe((x + l / 2 + .4, y - .8, z + h * .8), 24)
    C = uni('#2d5a32', .7); R = uni('#b3201c', .4); [boule(C, (x + math.cos(a) * .24, y - .2, z + h * .66 + math.sin(a) * .24), .085, 2) for a in [k * .449 for k in range(14)]]; boule(R, (x, y - .27, z + h * .66 - .24), .09, 2)
def cheminee(x, y, z, h, m): boite(m, x - .42, x + .42, y - .42, y + .42, z, z + h, .04); boite(m, x - .52, x + .52, y - .52, y + .52, z + h - .25, z + h - .05, .04); coussin(NEI, (x - .55, y - .55, z + h - .05), (1.1, 0, 0), (0, 1.1, 0), .3, 12, 12, 3, rond=.3); boite(uni('#120c0a', .9), x - .2, x + .2, y - .2, y + .2, z + h + .1, z + h + .34, .02)
def glacons(x0, x1, y, z, r):
    G = Mat('glace'); G.set(Base_Color=(.75, .88, 1, 1), Roughness=.08); x = x0
    while x < x1: l = r.uniform(.12, .5); cyl(G, (x, y, z), (x, y, z - l), .05, .005, 8); x += r.uniform(.14, .42)
def toit_y(w, d, z, h, m, deb=.55, g=0, ep=.42):
    """toit à deux pans, pignon vers le bas de l'image (faîtage selon y) ; w demi-largeur, d demi-profondeur"""
    k = h / w; W = w + deb; y0, y1 = -d - deb, d + deb * .7
    for s in (1, -1):
        V = [(0, y0, z + h), (0, y1, z + h), (s * W, y1, z - deb * k), (s * W, y0, z - deb * k)]; o = pose(maille('pan', [(*v[:2], v[2]) for v in V] + [(v[0], v[1], v[2] - .22) for v in V], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (2, 6, 7, 3)], m, False))
        coussin(NEI, (0, y0 + .05, z + h), (s * (W - .04), 0, -(h + deb * k) * (W - .04) / W), (0, y1 - y0 - .1, 0), ep, 24, 26, g + s, rond=.4)
    cyl(NEI, (0, y0 + .1, z + h + .15), (0, y1 - .1, z + h + .15), .36, .36, 20)
def toit_x(w, d, z, h, m, deb=.5, g=0, ep=.42):
    """faîtage selon x : un pan vers nous"""
    k = h / d; E = d + deb; x0, x1 = -w - deb, w + deb
    for s in (1, -1):
        V = [(x0, 0, z + h), (x1, 0, z + h), (x1, s * E, z - deb * k), (x0, s * E, z - deb * k)]; pose(maille('pan', V + [(v[0], v[1], v[2] - .22) for v in V], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (2, 6, 7, 3)], m, False))
        coussin(NEI, (x0 + .05, 0, z + h), (x1 - x0 - .1, 0, 0), (0, s * (E - .04), -(h + deb * k) * (E - .04) / E), ep, 30, 22, g + s, rond=.4)
    cyl(NEI, (x0 + .1, 0, z + h + .15), (x1 - .1, 0, z + h + .15), .36, .36, 20)
def pignon(m, w, d, z, h): pose(maille('pig', [(-w, -d, z), (w, -d, z), (0, -d, z + h), (-w, d, z), (w, d, z), (0, d, z + h)], [(0, 1, 2), (4, 3, 5)], m, False))
def guirlande(pts, n=16, creux=.35):
    C = ['#ff5a3c', '#ffd24a', '#5ad17a', '#6ab4ff']; M = [lueur(c, 1.4, 22) for c in C]; k = 0
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b)
        for i in range(n): t = i / n; p = a.lerp(b, t); p.z -= creux * 4 * t * (1 - t); boule(M[k % 4], p, .085, 2); k += 1
def base(w, d, g):
    [butte(NEI, x, y, rx, ry, h, g + i) for i, (x, y, rx, ry, h) in enumerate(((-w, -d * .3, 1.6, d * 1.0, .7), (w, -d * .2, 1.5, d * 1.05, .8), (-w * .55, -d - .1, w * .55, 1.2, .55), (w * .6, -d - .1, w * .5, 1.2, .6), (0, d, w * 1.1, 1.3, .7)))]
def depart(l=17, h=17, s=1.7, c=.66): global NEI; scene(l, h, px, ech, P0, s, c); NEI = neige()
DEC = (0, .10)
if veut('maison0'):   # chalet de rondins, pignon et balcon
    depart(); W, B, N = bois('#8a5a34'), bois('#5c3a22', 'Z'), bois('#e9dcc0'); w, d, z = 3.5, 2.7, 4.4; boite(pierre(), -w - .1, w + .1, -d - .1, d + .1, 0, 1.1, .05)
    for k in range(9): cyl(W, (-w - .3, -d, 1.3 + k * .36), (w + .3, -d, 1.3 + k * .36), .2, n=14); [cyl(W, (s * w, -d - .3, 1.45 + k * .36), (s * w, d, 1.45 + k * .36), .2, n=14) for s in (1, -1)]
    boite(W, -w, w, -d + .05, d, 1, z, 0); pignon(bois('#a06b3e', 'Z'), w, d, z, 3.3); toit_y(w, d, z, 3.3, B, .9, 1); V = lueur('#ffbf66'); R = uni('#a3271f', .6)
    fenetre(-1.9, -d - .18, 2.0, 1.1, 1.3, N, V, R); porte(.9, -d - .15, 1.05, 1.0, 2.1, bois('#3f6b4a', 'Z'), N); fenetre(0, -d - .02, 5.0, 1.0, 1.1, N, V)
    boite(B, -2.6, 2.6, -d - .95, -d, 4.35, 4.5, .02); [boite(B, x - .05, x + .05, -d - .95, -d - .85, 4.5, 5.1, .01) for x in [-2.55 + .3 * i for i in range(18)]]; boite(B, -2.6, 2.6, -d - 1.0, -d - .8, 5.08, 5.2, .02); boite(NEI, -2.6, 2.6, -d - 1.02, -d - .78, 5.2, 5.36, .07)
    guirlande([(-2.6, -d - 1.03, 5.1), (0, -d - 1.03, 5.1), (2.6, -d - 1.03, 5.1)], 9, .25); cheminee(1.7, .9, 5.0, 2.8, pierre()); base(w, d, 1); lampe((-1.9, -d - 1.2, 2.4), 10); lampe((0, -d - 1.6, 5.8), 6); sort(D, 'maison0', decal=DEC)
def colombage(w, d, z, h, c, tr):
    boite(uni(c, .85, grain=.07), -w, w, -d, d, .6, z, .02); pignon(uni(c, .85, grain=.07), w, d, z, h); b = .11
    for x in (-w, -w * .42, w * .42, w): boite(tr, x - b, x + b, -d - .07, -d + .05, .6, z, .01)
    for a in (.7, 2.6, z): boite(tr, -w - .05, w + .05, -d - .08, -d + .05, a - b, a + b, .01)
    for s in (1, -1):
        L = math.hypot(w, h); boite(tr, s * w / 2 - L / 2, s * w / 2 + L / 2, -d - .09, -d + .04, z + h / 2 - b - .12, z + h / 2 + b - .12, .01, (0, s * math.atan2(h, w), 0)); boite(tr, s * w * .71 - .1, s * w * .71 + .1, -d - .07, -d + .04, 2.7, z, .01, (0, s * .42, 0))
    boite(tr, -b, b, -d - .08, -d + .04, z, z + h - .3, .01); boite(tr, -w * .5, w * .5, -d - .08, -d + .04, z + h * .48 - b, z + h * .48 + b, .01)
if veut('maison1'):   # à colombages, crème
    depart(); T = bois('#4a2c1a', 'Z'); w, d, z, h = 3.2, 2.8, 5.0, 3.9; boite(pierre('#9a8f86'), -w - .12, w + .12, -d - .12, d + .1, 0, .7, .05); colombage(w, d, z, h, '#f0dfba', T); toit_y(w, d, z, h, T, .6, 5); V = lueur('#ffbf66'); N = uni('#f6f0e2', .6); R = uni('#2f6b57', .6)
    fenetre(-1.95, -d - .05, 1.15, .95, 1.1, N, V, None); fenetre(1.95, -d - .05, 1.15, .95, 1.1, N, V, None); porte(0, -d - .05, .6, 1.05, 1.85, bois('#8c2f22', 'Z'), N); [fenetre(x, -d - .05, 3.15, .95, 1.2, N, V, R) for x in (-1.85, 1.85)]; fenetre(0, -d - .05, 3.15, .85, 1.2, N, V); [fenetre(s * .75, -d - .05, 5.5, .62, .85, N, V) for s in (1, -1)]
    cheminee(-1.6, 1.2, 5.6, 3.1, uni('#8a4a36', .8)); base(w, d, 7); lampe((-1.9, -d - 1.2, 1.7), 7); lampe((1.9, -d - 1.2, 1.7), 7); sort(D, 'maison1', decal=DEC)
if veut('maison2'):   # boulangerie rouge, faîtage en largeur, vitrine et store
    depart(); C, N = uni('#b5442f', .85, grain=.07), uni('#f6f0e2', .6); w, d, z = 4.1, 2.5, 4.7; boite(pierre('#8d8a88'), -w - .1, w + .1, -d - .1, d + .1, 0, .6, .04); boite(C, -w, w, -d, d, .5, z, .03); toit_x(w, d, z, 2.7, bois('#4a2c1a'), .55, 9); [pose(maille('p', [(s * w, -d, z), (s * w, d, z), (s * w, 0, z + 2.7)], [(0, 1, 2)], C, False)) for s in (1, -1)]
    V = lueur('#ffc36e', .9, 9); boite(N, -3.6, .7, -d - .12, -d, .75, 2.85, .03); boite(V, -3.4, .5, -d - .16, -d, .95, 2.55, 0); [boite(N, x - .05, x + .05, -d - .2, -d, .95, 2.55, .01) for x in (-3.4, -2.1, -.8, .5)]; r = random.Random(2); [boule(uni(c, .6), (x, -d - .24, 1.12), (.17, .13, .12), 3) for x, c in [(-3.2 + .27 * i, r.choice(['#c98a45', '#a86a30', '#e0b36a'])) for i in range(14)]]
    for k in range(10): x = -3.75 + .46 * k; pose(maille('store', [(x, -d, 3.15), (x + .46, -d, 3.15), (x + .46, -d - 1.0, 2.6), (x, -d - 1.0, 2.6), (x + .46, -d - 1.0, 2.42), (x, -d - 1.0, 2.42)], [(0, 1, 2, 3), (3, 2, 4, 5)], uni('#fbf6ea' if k % 2 else '#1f7a4a', .7), False))
    porte(2.4, -d, .55, 1.05, 1.95, bois('#1f5a3a', 'Z'), N); [fenetre(x, -d, 3.45, .9, .95, N, V, uni('#f0e2bf', .6)) for x in (-2.6, 0, 2.6)]; cheminee(-2.6, .9, 5.2, 2.7, uni('#7a3a2c', .8)); guirlande([(-w - .4, -d - .62, 4.25), (0, -d - .62, 4.25), (w + .4, -d - .62, 4.25)], 15, .15); base(w, d, 11); lampe((-1.5, -d - 1.4, 1.9), 22); sort(D, 'maison2', decal=DEC)
if veut('maison3'):   # maison bleue haute
    depart(); T = uni('#2b3a4a', .7); C, N = uni('#6f93ad', .85, grain=.07), uni('#f6f0e2', .6); w, d, z, h = 2.8, 2.5, 5.6, 3.6; boite(pierre('#8d8a88'), -w - .1, w + .1, -d - .1, d + .1, 0, .7, .04); boite(C, -w, w, -d, d, .5, z, .03); pignon(C, w, d, z, h); toit_y(w, d, z, h, T, .55, 13); V = lueur('#ffbf66')
    porte(-1.2, -d, .6, 1.0, 1.95, bois('#d9b04a', 'Z'), N); fenetre(1.15, -d, 1.2, 1.2, 1.25, N, V, N); [fenetre(x, -d, 3.5, .95, 1.25, N, V, N) for x in (-1.35, 1.35)]; W = lueur('#ffbf66'); cyl(N, (0, -d - .1, 6.75), (0, -d, 6.75), .55, n=30); cyl(W, (0, -d - .14, 6.75), (0, -d, 6.75), .43, n=30); boite(N, -.43, .43, -d - .17, -d, 6.72, 6.78, 0); boite(N, -.03, .03, -d - .17, -d, 6.32, 7.18, 0)
    cheminee(1.4, 1.1, 6.6, 2.6, uni('#8a4a36', .8)); base(w, d, 17); lampe((1.2, -d - 1.2, 1.8), 9); sort(D, 'maison3', decal=DEC)
if veut('grange'):
    depart(); C = bois('#8f2a20', 'Z'); N = uni('#f3ead6', .7); w, d, z, h = 4.0, 2.7, 3.7, 3.4; boite(C, -w, w, -d, d, 0, z, .03); pignon(C, w, d, z, h); toit_y(w, d, z, h, bois('#3d3430'), .6, 19); boite(N, -1.5, 1.5, -d - .08, -d, 0, 2.9, .02); [boite(C, s * .7 - .66, s * .7 + .66, -d - .13, -d, .05, 2.8, .02) for s in (1, -1)]
    for s in (1, -1):
        for a in (1, -1): boite(N, s * .7 - .75 * 1.55, s * .7 + .75 * 1.55, -d - .17, -d - .1, 1.36, 1.5, 0, (0, a * 1.11, 0))
    V = lueur('#ffbf66'); fenetre(0, -d, 4.5, 1.0, .95, N, V); [fenetre(x, -d, 1.5, .8, .8, N, V) for x in (-2.8, 2.8)]; F = lueur('#ffcf85', 1, 14); boule(F, (0, -d - .5, 3.45), .17, 3); lampe((0, -d - 1.1, 3.1), 26); base(w, d, 23); r = random.Random(3); [cyl(bois('#a8794a', 'Y'), (3.9 + .5 * a - .25 * (k % 2), -3.6, .3 + k * .42), (3.9 + .5 * a - .25 * (k % 2), -2.2, .3 + k * .42), .23, n=14) for k in range(3) for a in range(3 - k)]; sort(D, 'grange', decal=DEC)
if veut('eglise'):
    depart(19, 24); C, T, N = uni('#e6ddcb', .85, grain=.08), uni('#4a5560', .6), pierre('#a59c90'); w, d, z, h = 2.9, 3.5, 5.0, 3.6; boite(N, -w - .12, w + .12, -d - .1, d + .1, 0, .8, .04); boite(C, -w, w, -d, d, .5, z, .02); pignon(C, w, d, z, h); toit_y(w, d, z, h, T, .45, 29); V = lueur('#ffc266', .8, 10)
    y = -d - .4; boite(C, -1.55, 1.55, y - 1.5, y + 1.5, 0, 9.2, .04); [boite(N, sx * 1.55 - .16, sx * 1.55 + .16, y - 1.62, y + 1.6, 0, 9.2, .03) for sx in (1, -1)]; boite(N, -1.75, 1.75, y - 1.7, y + 1.7, 9.1, 9.4, .04); boite(N, -1.7, 1.7, y - 1.65, y + 1.65, 5.7, 5.9, .03)
    f = y - 1.52; [boite(V, x - .32, x + .32, f - .03, f + .1, 6.7, 8.2, 0) for x in (-.6, .6)]; [cyl(V, (x, f - .03, 8.2), (x, f + .1, 8.2), .32, n=24) for x in (-.6, .6)]; H = uni('#fbf6ea', .4); cyl(uni('#d9a441', .3, 1), (0, f - .1, 4.6), (0, f, 4.6), .85, n=40); cyl(H, (0, f - .13, 4.6), (0, f, 4.6), .72, n=40); K = uni('#111111', .5); boite(K, -.04, .04, f - .17, f - .12, 4.6, 5.2, 0); boite(K, 0, .42, f - .17, f - .12, 4.56, 4.64, 0)
    porte(0, f, .3, 1.3, 2.3, bois('#5a3420', 'Z'), N); cyl(V, (0, f - .04, 3.35), (0, f, 3.35), .36, n=24); [fenetre(s * 2.25, -d, 1.8, .55, 1.9, N, V) for s in (1, -1)]
    A = [(-1.85, y - 1.85, 9.4), (1.85, y - 1.85, 9.4), (1.85, y + 1.85, 9.4), (-1.85, y + 1.85, 9.4)]; S = (0, y, 16.0); pose(maille('fl', A + [S], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], T, False))
    for i in range(4):
        a, b, s = Vector(A[i]), Vector(A[(i + 1) % 4]), Vector(S); Ve, Fa = [], []; n = (b - a).cross(s - a).normalized()
        for p in range(19):
            for q in range(13): u = p / 18; t = q / 12; c = (a.lerp(b, .03 + .94 * t)).lerp(s, u * .98); e = min(1, min(t, 1 - t) * 7 * (1 - u) + .02) ** .5 * min(1, u * 9 + .1); hole = noise.noise(Vector((t * 2 + i * 3, u * 3, 4.2))) > .22; Ve.append(c + n * (.26 * e * (0.02 if hole else 1)))
        for p in range(18):
            for q in range(12): k = p * 13 + q; Fa.append((k, k + 1, k + 14, k + 13))
        pose(maille('nf', Ve, Fa, NEI))
    O = uni('#d9a441', .2, 1); boule(O, (0, y, 16.05), .22, 3); boite(O, -.05, .05, y - .05, y + .05, 16.1, 17.2, .01); boite(O, -.32, .32, y - .05, y + .05, 16.7, 16.8, .01); base(w, d, 31); lampe((0, f - 1.4, 3), 24); lampe((0, f - 1.6, 7.2), 14); sort(D, 'eglise', decal=(0, .16))
if veut('gare'):   # large, marquise, horloge, GARE sur un panneau
    depart(23, 17); C, N, T = uni('#d8a25a', .85, grain=.08), uni('#f6f0e2', .6), uni('#3d4a52', .6); K = uni('#1f4a3c', .4, .3); w, d, z = 5.0, 2.6, 4.4; boite(pierre('#8f8a86'), -9, 9, -5.2, d + .1, 0, .55, .05); boite(C, -w, w, -d, d, .5, z, .03); [boite(C, s * 7 - 2, s * 7 + 2, -d + .5, d - .3, .5, 3.2, .03) for s in (1, -1)]
    toit_x(w, d, z, 2.4, T, .5, 37); [pose(maille('p', [(s * w, -d, z), (s * w, d, z), (s * w, 0, z + 2.4)], [(0, 1, 2)], C, False)) for s in (1, -1)]
    for s in (1, -1): boite(T, s * 7 - 2.3, s * 7 + 2.3, -d + .1, d, 3.2, 3.42, .03); coussin(NEI, (s * 7 - 2.3, -d + .1, 3.42), (4.6, 0, 0), (0, 2 * d - .1, 0), .5, 24, 24, 41 + s)
    boite(C, -1.8, 1.8, -d - .25, 0, .5, 6.3, .03); pose(maille('pg', [(-1.8, -d - .25, 6.3), (1.8, -d - .25, 6.3), (0, -d - .25, 8.0)], [(0, 1, 2)], C, False))
    for s in (1, -1): a = Vector((0, -d - .7, 8.15)); u = Vector((s * 2.25, 0, -2.12)); pose(maille('pt', [a, a + u, a + u + Vector((0, 3.4, 0)), a + Vector((0, 3.4, 0))], [(0, 1, 2, 3)], T, False)); coussin(NEI, a, u, (0, 3.3, 0), .4, 20, 20, 47 + s)
    f = -d - .27; cyl(uni('#d9a441', .3, 1), (0, f - .1, 6.0), (0, f, 6.0), .78, n=40); hh = lueur('#fff3d6', .9, 5); cyl(hh, (0, f - .13, 6.0), (0, f, 6.0), .65, n=40); E = uni('#111111', .5); boite(E, -.04, .04, f - .17, f - .12, 6.0, 6.5, 0); boite(E, -.36, 0, f - .17, f - .12, 5.96, 6.04, 0)
    V = lueur('#ffc266'); [fenetre(x, -d, 1.4, .95, 1.8, N, V) for x in (-4.0, -2.6, 2.6, 4.0)]; [fenetre(s * 7 + a, -d + .5, 1.2, .9, 1.3, N, V) for s in (1, -1) for a in (-.95, .95)]; porte(0, f + .05, .55, 1.5, 2.3, bois('#1f5a3a', 'Z'), N)
    boite(K, -8.6, 8.6, -4.9, -2.75, 3.75, 3.87, .02); boite(NEI, -8.5, 8.5, -4.8, -2.9, 3.87, 4.05, .08) if 0 else coussin(NEI, (-8.6, -4.9, 3.87), (17.2, 0, 0), (0, 1.7, 0), .34, 50, 14, 53, rond=.25); [cyl(K, (x, -4.7, .55), (x, -4.7, 3.75), .10, n=14) for x in (-8.3, -5.5, -2.7, 2.7, 5.5, 8.3)]
    for x in [-8.4 + .4 * i for i in range(43)]: pose(maille('dent', [(x, -4.92, 3.75), (x + .4, -4.92, 3.75), (x + .2, -4.92, 3.35)], [(0, 1, 2)], N, False))
    b = boite(uni('#17406b', .4), -2.1, 2.1, -5.05, -4.95, 3.55, 4.75, .03); t = bpy.data.curves.new('t', 'FONT'); t.body = 'GARE'; t.size = 1.05; t.align_x = 'CENTER'; t.extrude = .02; o = bpy.data.objects.new('t', t); o.location = (0, -5.08, 3.8); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.scene.collection.objects.link(o); t.materials.append(lueur('#fff6df', .9, 5, '#fff6df').m)
    F = lueur('#ffcf85', 1, 14); [(boule(F, (x, -4.0, 3.45), .16, 3), lampe((x, -4.2, 3.0), 15)) for x in (-6.9, -4.1, 4.1, 6.9)]; coussin(NEI, (-9, -5.2, .5), (18, 0, 0), (0, .55, 0), .2, 40, 6, 59, rond=.2); boite(bois('#7a4a2c'), -6.6, -4.9, -3.4, -2.9, .95, 1.08, .02); boite(bois('#7a4a2c'), 4.9, 6.6, -3.4, -2.9, .95, 1.08, .02); cheminee(3.4, .8, 5.0, 2.4, uni('#8a4a36', .8)); [butte(NEI, x, 2.7, 3.5, 1.3, .8, 60 + i) for i, x in enumerate((-6.5, 0, 6.5))]; [butte(NEI, s * 9.1, -1.2, 1.1, 3.6, .7, 70 + s) for s in (1, -1)]; sort(D, 'gare', decal=(0, .05))
if veut('marche'):   # une échoppe de Noël
    depart(9, 9); B, N = bois('#8a5a34', 'Z'), uni('#f6f0e2', .6); boite(B, -1.9, 1.9, -.9, 1.3, 0, 1.35, .03); [boite(B, x - .09, x + .09, y - .09, y + .09, 0, 2.9, .02) for x in (-1.85, 1.85) for y in (-.9, 1.25)]; boite(B, -1.9, 1.9, 1.2, 1.3, 0, 2.9, .02); r = random.Random(5); [boule(uni(r.choice(['#c8232c', '#d9a441', '#e9dcc0', '#1f7a4a', '#b5652c']), .3), (-1.7 + .26 * i, -.6 + .3 * j, 1.45), .13, 3) for i in range(14) for j in range(4)]
    for k in range(9): x = -2.25 + .5 * k; pose(maille('s', [(x, .5, 3.7), (x + .5, .5, 3.7), (x + .5, -1.5, 2.75), (x, -1.5, 2.75), (x + .5, -1.5, 2.5), (x, -1.5, 2.5)], [(0, 1, 2, 3), (3, 2, 4, 5)], uni('#fbf6ea' if k % 2 else '#c8232c', .7), False))
    coussin(NEI, (-2.25, .3, 3.72), (4.5, 0, 0), (0, 1.4, -.5), .4, 20, 14, 3); coussin(NEI, (-2.25, .4, 3.7), (4.5, 0, 0), (0, -.95, -.45), .25, 20, 14, 4); guirlande([(-2.2, -1.53, 2.62), (0, -1.53, 2.62), (2.2, -1.53, 2.62)], 9, .12); F = lueur('#ffcf85', 1, 16); boule(F, (0, -.5, 2.7), .17, 3); lampe((0, -.6, 2.3), 26); lampe((0, -2, 1.6), 9); butte(NEI, -2, 0, .9, 1.6, .5, 3); butte(NEI, 2, 0, .9, 1.6, .5, 4); sort(D, 'marche', decal=(0, .06))
