"""La table qui craque : ce qui vit au fond, et les petits lutins. Chaque bête est un relief vu de dessus (une hauteur par point), éclairé ici même : numpy, sans Blender.
   python betes.py sortie/ [serpent] [tete] [baleine] [tentacule] [impact] [eclats] [fumee]   ;   l'iris va dans ../img/iris.webp : python betes.py ../img/ iris"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom
D = sys.argv[1]; Q = sys.argv[2:] or ['serpent', 'tete', 'baleine', 'tentacule', 'impact', 'eclats', 'fumee']
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def bruit(h, w, a, bas=1, haut=9999, g=0, ex=1, ey=1):
    n = max(h, w); f = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(f * ex, f * ey); r = np.hypot(X, Y); s = np.where((r >= bas) & (r <= haut), np.maximum(r, 1) ** -a, 0); z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(g).standard_normal((n, n))) * s).real[:h, :w]; return (z - z.mean()) / z.std()
def eclaire(h, alb, k=1, spec=.4, dur=30, lum=(-.45, -.55, .70), amb=.34, ao=14, lueur=None, dessous=(0, 0, 0)):
    """h en points ; dessous : couleur qui lèche les flancs, venue du fond"""
    gy, gx = np.gradient(h * k); n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array(lum) / np.linalg.norm(lum); d = np.clip(n @ L, 0, 1); H = L + np.array([0, 0, 1]); H /= np.linalg.norm(H); s = np.clip(n @ H, 0, 1) ** dur * spec
    o = np.clip(1 - np.clip(gaussian_filter(h, ao) - h, 0, None) * 1.5 / ao, .25, 1); c = alb * ((amb + (1 - amb) * 1.25 * d) * o)[..., None] + s[..., None] * o[..., None] + (np.clip(1 - n[..., 2], 0, 1) ** 1.3 * o)[..., None] * np.array(dessous)
    return c if lueur is None else c + lueur
def ecrit(c, a, n): Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(f'{D}/{n}.png')
def ecailles(U, V, a, b):
    """des écailles qui se recouvrent, pointe vers -U ; rend la hauteur et un numéro"""
    best = np.full(U.shape, -9.); num = np.zeros(U.shape)
    j0 = np.round(V / b)
    for dj in (-1, 0, 1):
        j = j0 + dj; dec = (np.mod(j, 2)) * .5; i0 = np.round(U / a - dec)
        for di in (-1, 0, 1):
            i = i0 + di; x = (U - (i + dec) * a) / a; y = (V - j * b) / b; r = np.hypot((x + .0) / .78, y / .98); h = np.where(r < 1, .55 - .62 * x + .35 * np.sqrt(np.clip(1 - r * r, 0, 1)) + .16 * np.exp(-(y / .13) ** 2), -9); m = h > best; best = np.where(m, h, best); num = np.where(m, i * 37.7 + j * 91.3, num)
    q = np.sin(num * 12.9898) * 43758.5; return best, q - np.floor(q)
FEU = np.array([1, .36, .06])
if 'serpent' in Q:   # le corps, tête à droite : 2400 x 200
    W, H = 2400, 200; y, x = np.mgrid[0:H, 0:W].astype(float); v = (y + .5) / H * 2 - 1; th = np.arcsin(np.clip(v / .97, -1, 1)); dedans = 1 - st(.945, .985, np.abs(v)); s, q = ecailles(x, th * 88, 58, 25); cyl = np.sqrt(np.clip(1 - (v / .97) ** 2, 0, 1)) * 80
    crete = np.zeros_like(x); cx = np.round(x / 52) * 52; u = (x - cx) / 26; crete = np.clip(1 - np.abs(u + .15) ** 1.6 - (np.abs(y - H / 2) / (13 * np.clip(1 - .55 * (u + .1), .1, 2))) ** 2, 0, 1); h = cyl * .8 + s * 11 + crete * 26 + gaussian_filter(bruit(H, W, 1.2, 8, 300, 1), 2) * .5
    creux = st(.62, .22, s) * (1 - st(.02, .2, crete)); alb = np.array([.115, .085, .085]) + (q * .07)[..., None] * np.array([1.2, .8, .7]) + st(0, .5, crete)[..., None] * np.array([.18, .06, .03]); pul = np.clip(.45 + .30 * bruit(H, W, 1.8, 2, 60, 2), .1, 1); lu = (creux * pul * (.5 + .5 * np.abs(v)))[..., None] * FEU * 1.15; lu = lu + gaussian_filter(lu, (5, 5, 0)) * .8
    ecrit(eclaire(h, alb, .8, .75, 24, lueur=lu, dessous=(.95, .30, .05)), dedans, 'serpent')
if 'tete' in Q:   # la tête, vers la droite : 640 x 520, 20 points par unité
    W, H = 640, 520; y, x = np.mgrid[0:H, 0:W].astype(float); X = (x - 250) / 100; Y = (y - H / 2) / 100; A = np.abs(Y); lar = np.interp(X, [-1.7, -1.2, -.7, -.2, .3, .8, 1.4, 2.0, 2.45, 2.72, 2.86], [.88, .92, 1.12, 1.22, 1.12, .88, .70, .62, .56, .36, 0]); lar = gaussian_filter(lar, (0, 9)); ha = np.interp(X, [-1.7, -.6, .2, 1, 2, 2.8], [.85, .98, .92, .66, .48, .26]); ha = gaussian_filter(ha, (0, 14))
    t = np.clip(A / np.maximum(lar, .01), 0, 1.2); h = ha * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)); a = 1 - st(.97, 1.0, t); a[X > 2.85] = 0
    h += .26 * np.exp(-((A - .56 - .10 * (X - .2)) / .15) ** 2) * st(-.7, .1, X) * (1 - st(.95, 1.35, X)); h += .12 * np.exp(-(Y / .10) ** 2) * st(-1.6, -.5, X) * (1 - st(1.2, 2.4, X)); h -= .10 * np.exp(-((A - .30) / .10) ** 2) * st(1.1, 1.5, X) * (1 - st(2.0, 2.4, X))
    nar = np.exp(-(((X - 2.36) / .13) ** 2 + ((A - .25) / .075) ** 2)); h += .13 * np.exp(-(((X - 2.32) / .25) ** 2 + ((A - .25) / .16) ** 2)) - .26 * nar; s, q = ecailles(x + 20 * A * A, y * (1 + .1 * X), 25, 14); fine = 1 - st(1.3, 2.4, X) * .6; ec = s * .038 * fine
    oe = ((X - .72) / .27) ** 2 + ((A - .76 + .10 * (X - .72)) / .115) ** 2; oeil = 1 - st(.75, 1.1, oe); fente = np.exp(-((X - .74) / .035) ** 2) * oeil; h += ec; h = h * 100
    lu = (st(.62, .22, s) * .42 * fine * a)[..., None] * FEU + (nar * .9)[..., None] * FEU; alb = np.array([.125, .09, .088]) + (q * .06)[..., None] * np.array([1.2, .8, .7]); c = eclaire(h, alb, .8, .8, 22, lueur=lu, dessous=(.9, .28, .05), ao=16); ye = np.array([1.0, .74, .12]) * (1.15 - .35 * oe[..., None]) * (1 - .97 * fente[..., None]); c = c * (1 - oeil[..., None]) + ye * oeil[..., None]; c += (np.exp(-np.clip(oe - 1, 0, 9) * .8) * (1 - oeil) * .5)[..., None] * FEU * a[..., None]
    out = np.zeros((H, W, 4)); out[..., :3] = c; out[..., 3] = a
    def corne(P, r0, ann):   # une corne : boules posées le long d'une courbe
        global out
        hh = np.full((H, W), -1e3); tt = np.zeros((H, W)); n = 160
        for i in range(n):
            u = i / (n - 1); px = (1 - u) ** 2 * P[0][0] + 2 * u * (1 - u) * P[1][0] + u * u * P[2][0]; py = (1 - u) ** 2 * P[0][1] + 2 * u * (1 - u) * P[1][1] + u * u * P[2][1]; r = r0 * (1 - u) ** .8 * (1 + .07 * np.sin(u * ann)) + .6; d2 = (x - px) ** 2 + (y - py) ** 2; z = np.where(d2 < r * r, np.sqrt(np.clip(r * r - d2, 0, None)) + 30 * u, -1e3); m = z > hh; hh = np.where(m, z, hh); tt = np.where(m, u, tt)
        m = gaussian_filter((hh > -500).astype(float), .8); hh = np.where(hh > -500, hh, 0); al = np.array([.30, .23, .18]) * (1 - tt[..., None] * .2) + tt[..., None] * np.array([.30, .22, .14]); cc = eclaire(hh, al * (.85 + .15 * np.sin(tt * ann))[..., None], .9, .5, 30, dessous=(.6, .2, .05), ao=5); out = np.dstack([out[..., :3] * (1 - m[..., None]) + cc * m[..., None], np.maximum(out[..., 3], m)])
    for s_ in (-1, 1):
        corne([(205, 260 + s_ * 62), (110, 260 + s_ * 95), (8, 260 + s_ * 52)], 23, 90); corne([(230, 260 + s_ * 98), (175, 260 + s_ * 165), (70, 260 + s_ * 185)], 17, 70); corne([(265, 260 + s_ * 112), (235, 260 + s_ * 170), (165, 260 + s_ * 215)], 11, 50)
    ecrit(out[..., :3], out[..., 3], 'tete')
if 'baleine' in Q:   # 1800 x 900, tête à droite, le corps sur la ligne du milieu
    W, H = 1800, 900; y, x = np.mgrid[0:H, 0:W].astype(float); u = x / W; Y = (y - H / 2); lw = np.interp(u, [0, .035, .10, .18, .30, .45, .60, .74, .86, .94, .98, .995, 1], [0, 13, 16, 26, 62, 112, 146, 156, 142, 104, 62, 20, 0]); lw = gaussian_filter(lw, (0, 14)); t = np.abs(Y) / np.maximum(lw, .1); body = 1 - st(.985, 1.0, t); body[lw < 4] = 0; hb = np.sqrt(np.clip(1 - np.clip(t, 0, 1) ** 2.2, 0, 1)) * lw * .85
    def aile(bx, by, tx, ty, la, cou):   # une nageoire : une feuille le long d'une courbe
        A = np.abs(Y); d = np.full(x.shape, 9.); hh = np.zeros(x.shape)
        for i in range(120):
            k = i / 119; px = bx + (tx - bx) * k + cou * np.sin(np.pi * k); py = by + (ty - by) * k; r = la * (np.sin(np.pi * np.clip(k * .86 + .14, 0, 1)) ** .75) + 2; q = np.hypot((x - px), (A - py)) / r; hh = np.maximum(hh, np.sqrt(np.clip(1 - q * q, 0, 1)) * r * .30); d = np.minimum(d, q)
        return 1 - st(.95, 1.0, d), hh
    p, hp = aile(1290, 100, 960, 428, 74, 80); q_, hq = aile(75, 8, 6, 285, 62, 78); a = np.maximum(body, np.maximum(p, q_)); h = np.maximum(hb, np.maximum(hp * p, hq * q_)); dors = np.exp(-((x - 640) / 60) ** 2 - (Y / 9) ** 2) * 26; h = h + dors + bruit(H, W, 1.7, 6, 160, 3) * 1.6; h += 7 * np.exp(-(Y / 9) ** 2) * st(.80, .86, u) * (1 - st(.95, .985, u))
    for s_ in (-1, 1): h -= 14 * np.exp(-(((x - 1480) / 24) ** 2 + ((Y - s_ * 11) / 6) ** 2)); h += 5 * np.exp(-((np.abs(Y) - 92) / 5) ** 2) * st(.87, .9, u) * (1 - st(.95, .97, u)) * .5
    tac = st(.35, 1.6, bruit(H, W, 1.25, 10, 200, 5)); alb = np.array([.075, .125, .235]) + tac[..., None] * np.array([.05, .10, .16]) + (np.maximum(p, q_) * (1 - body))[..., None] * np.array([.03, .05, .08]); rg = np.random.default_rng(4); lum = np.zeros((H, W, 3))
    I = Image.new('L', (W, H), 0); g = ImageDraw.Draw(I); pts = []   # une constellation sur le dos
    while len(pts) < 46:
        px, py = rg.uniform(330, 1710), rg.uniform(-140, 140)
        if abs(py) < np.interp(px, x[0], lw[0]) * .80 and all(np.hypot(px - a_, py - b_) > 42 for a_, b_ in pts): pts.append((px, py))
    for i, (px, py) in enumerate(pts):
        dd = sorted((np.hypot(px - a_, py - b_), a_, b_) for a_, b_ in pts if (a_, b_) != (px, py)); 
        for _, a_, b_ in dd[:rg.integers(1, 3)]: g.line([(px, py + H / 2), (a_, b_ + H / 2)], fill=110, width=2)
    lum += gaussian_filter(np.asarray(I) / 255., 1.0)[..., None] * np.array([.35, .75, 1.0]) * .9; E = np.zeros((H, W))
    for px, py in pts: r = rg.uniform(3.0, 6.5); E += np.exp(-((x - px) ** 2 + (Y - py) ** 2) / r ** 2) * 1.1 + np.exp(-np.hypot(x - px, Y - py) / 11) * .35
    for _ in range(1500): px, py = rg.uniform(60, 1760), rg.uniform(-420, 420); iy, ix = int(py + H / 2), int(px); E[iy, ix] += rg.uniform(1, 9)
    E = np.where(True, E, 0); E = gaussian_filter(E, .9); lum += E[..., None] * np.array([.62, .90, 1.0]); lis = np.exp(-((1 - t) * lw / 9) ** 2) * body; lum += (lis * .30)[..., None] * np.array([.25, .65, 1.0]) + (np.maximum(p, q_) * (1 - body) * .10)[..., None] * np.array([.3, .7, 1])
    ecrit(eclaire(h, alb, .9, .25, 18, amb=.42, lueur=lum * a[..., None], dessous=(.10, .26, .48), ao=26), a, 'baleine')
if 'tentacule' in Q:   # 1800 x 220 : la pointe à droite (tête du ruban), la racine à gauche
    W, H = 1800, 220; y, x = np.mgrid[0:H, 0:W].astype(float); v = (y + .5) / H * 2 - 1; dedans = 1 - st(.95, .985, np.abs(v)); cyl = np.sqrt(np.clip(1 - (v / .97) ** 2, 0, 1)) * 85; b = bruit(H, W, 1.6, 4, 90, 7); fin = gaussian_filter(bruit(H, W, .9, 40, 400, 9), 1.6); pli = np.sin(x / 9 + b * .9); h = cyl * .85 + pli * 1.0 + b * 1.4 + np.clip(fin, 0, 3) * 1.1
    alb = np.array([.36, .085, .115]) * (1 + .28 * b[..., None] * .6) + st(.2, 1.4, bruit(H, W, 1.3, 14, 140, 8))[..., None] * np.array([.22, .10, .07]) - st(-.1, -.95, v)[..., None] * np.array([.10, .03, .02])
    pale = st(.10, .5, v); alb = alb * (1 - pale[..., None] * .75) + pale[..., None] * np.array([.62, .40, .38]) * .75
    for rang, (vy, r, dec) in enumerate([(.36, 23, 0), (.72, 19, 30)]):   # deux rangs de ventouses
        cx = np.round((x - dec) / 60) * 60 + dec; d = np.hypot(x - cx, (v - vy) * H / 2 / (.94 if rang == 0 else .66)); m = d < r + 5; h = h + np.where(m, 11 * np.exp(-((d - r * .78) / 4.2) ** 2) - 9 * np.exp(-(d / (r * .5)) ** 2), 0); an = np.exp(-((d - r * .78) / 5) ** 2); fo = np.exp(-(d / (r * .55)) ** 2); alb = alb * (1 - fo[..., None] * .62) + an[..., None] * np.array([.16, .11, .10])
    ecrit(eclaire(h, alb, .85, .85, 38, amb=.30, dessous=(.10, .02, .10), ao=11), dedans, 'tentacule')
if 'iris' in Q:   # déplié : angle en large, de la pupille au bord en haut
    W, H = 2048, 320; y, x = np.mgrid[0:H, 0:W].astype(float); r = y / H; f1 = bruit(W, W, .9, 20, 900, 11, 1, 6)[:H]; f2 = bruit(W, W, 1.3, 10, 300, 12, 1, 3)[:H]; f3 = bruit(W, W, 1.6, 3, 60, 13, 1, 1.5)[:H]; k = np.clip(.52 + .20 * f1 + .16 * f2, 0, 1.3); col = np.stack([np.interp(r, [0, .12, .35, .6, .85, 1], c) for c in ([.95, 1.0, .98, .80, .42, .06], [.55, .80, .62, .34, .13, .02], [.05, .16, .08, .05, .04, .02])], -1)
    c = col * (.30 + 1.0 * k[..., None]) * (1 + .18 * f3[..., None]); gor = np.exp(-((r - .20 - .02 * f2) / .035) ** 2); c = c * (1 - .45 * gor[..., None]); cry = st(1.0, 2.1, f2) * st(.2, .4, r) * (1 - st(.7, .9, r)); c *= (1 - .55 * cry)[..., None]; Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(f'{D}/iris.webp', quality=92, method=6)
if 'impact' in Q:   # l'étoile de fissures sous le doigt
    n = 1024; I = Image.new('L', (n, n), 0); g = ImageDraw.Draw(I); rg = np.random.default_rng(3)
    def trait(x, y, a, l, w, k=0):
        while l > 0:
            p = rg.uniform(14, 34); a2 = a + rg.normal(0, .32); x2, y2 = x + np.cos(a2) * p * 1.12, y + np.sin(a2) * p * .9; g.line([(x, y), (x2, y2)], fill=255, width=max(1, round(w))); 
            if k < 2 and rg.random() < .22: trait(x2, y2, a + rg.choice([-1, 1]) * rg.uniform(.5, 1.0), l * rg.uniform(.25, .55), w * .6, k + 1)
            x, y, l, w = x2, y2, l - p, max(1.2, w * .93)
    for i in range(9): trait(n / 2, n / 2, i * 2 * np.pi / 9 + rg.uniform(-.25, .25), rg.uniform(210, 440), rg.uniform(7, 11))
    m = gaussian_filter(np.asarray(I) / 255., 1.0); yy, xx = np.mgrid[0:n, 0:n]; r = np.hypot(xx - n / 2, yy - n / 2); m = np.clip(m + np.exp(-(r / 24) ** 2) * 1.0, 0, 1); cl = np.clip(np.roll(m, (3, 3), (0, 1)) - m, 0, 1); a = np.clip(m * .96 + cl * .55, 0, 1); c = np.where((m > cl)[..., None], np.array([.045, .025, .015]), np.array([.86, .66, .42])); ecrit(c * np.ones((n, n, 1)), a, 'impact')
if 'eclats' in Q:   # des échardes de chêne
    for k in range(5):
        W, H = 300, 90; rg = np.random.default_rng(20 + k); y, x = np.mgrid[0:H, 0:W].astype(float); u = x / W; ha = np.interp(u, np.linspace(0, 1, 9), np.r_[0, rg.uniform(.35, 1, 7), 0]) * 24 * np.interp(u, [0, .5, 1], [.7, 1, .5]); ha = gaussian_filter(ha + bruit(H, W, .8, 8, 120, 30 + k)[0] * 2.0 * np.sin(np.pi * u[0]), (0, 1.2)); mi = H / 2 + bruit(H, W, 1.8, 1, 8, 40 + k)[0] * 4; d = ha - np.abs(y - mi); a = st(0, 1.5, d); fib = bruit(W, W, .4, 6, 300, 50 + k, 9, 1)[:H]; h = np.clip(d, 0, 9) * 1.3 + fib * 1.4; alb = np.array([.80, .58, .34]) * (1 + .16 * fib[..., None]) * (.8 + .3 * rg.random()); ecrit(eclaire(h, alb, .8, .1, 12, amb=.42, ao=8), a, f'eclat{k}')
if 'fumee' in Q:
    for k in range(3):
        n = 320; yy, xx = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(xx, yy); b = bruit(n, n, 1.7, 2, 90, 60 + k); d = st(1.0, .1, r + b * .13) ** 1.3; h = gaussian_filter(d, 5) * 60 + b * 3; c = eclaire(h, np.ones((n, n, 3)) * .82, .55, 0, amb=.62, ao=20); ecrit(np.clip(c, 0, 1), d * np.clip(.72 + .22 * b, 0, 1) * st(1, .82, r), f'fumee{k}')
