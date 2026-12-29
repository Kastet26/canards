"""La table qui craque : les grandes images, calculées sans Blender (numpy). Le plateau de chêne, la roche des parois, la lave, le grain des étoiles.
   python textures.py ../img/ [bois] [roche] [lave] [ciel]"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
D = sys.argv[1]; Q = sys.argv[2:] or ['bois', 'roche', 'lave', 'ciel']
def bruit(h, w, a, bas=1, haut=9999, g=0, ex=1, ey=1):
    """bruit qui se répète, spectre en 1/f^a ; ex, ey : étirement"""
    fy, fx = np.fft.fftfreq(h) * h, np.fft.fftfreq(w) * w; X, Y = np.meshgrid(fx * ex, fy * ey); r = np.hypot(X, Y); s = np.where((r >= bas) & (r <= haut), np.maximum(r, 1) ** -a, 0)
    z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(g).standard_normal((h, w))) * s).real; return (z - z.mean()) / z.std()
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def ecrit(o, nom, **k): Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype('uint8')).save(f'{D}/{nom}', method=6, **k)
def pente(h, e=1): return (np.roll(h, -e, 1) - np.roll(h, e, 1)) / 2 / e, (np.roll(h, -e, 0) - np.roll(h, e, 0)) / 2 / e

if 'bois' in Q:   # 200 x 130 cm, sept planches de chêne dans la longueur
    P = 12; W, H = 200 * P, 130 * P; y, x = np.mgrid[0:H, 0:W].astype(np.float32); x /= P; y /= P; rg = np.random.default_rng(12); alb = np.zeros((H, W, 3), np.float32); ht = np.zeros((H, W), np.float32)
    bords = np.cumsum([0, 17.5, 20, 16.5, 21, 18, 20.5, 16.5]); bords = bords * 130 / bords[-1]
    fib = bruit(H, W, .55, 8, 1200, 1, 9, 1); fin = bruit(H, W, .15, 60, 1200, 2, 14, 1); large = bruit(H, W, 1.8, 1, 60, 3, 3, 1); pores = bruit(H, W, .1, 90, 900, 4, 7, 1); sale = bruit(H, W, 1.7, 1, 200, 5, 1.6, 1)
    for k in range(7):
        a, b = bords[k], bords[k + 1]; m = (y >= a) & (y < b); jx = rg.uniform(60, 140) if k % 2 else None   # certaines planches sont en deux bouts
        for c in ([0, 1] if jx else [0]):
            mm = m & ((x < jx) if (jx and c == 0) else (x >= jx) if jx else True); X, Y = x[mm], y[mm] - (a + b) / 2
            # le tronc : des cernes autour d'une moelle qui serpente, coupés à la profondeur z0. C'est ce qui dessine les flammes du bois
            g1, g2, g3 = rg.uniform(0, 99, 3); z0 = rg.uniform(1.5, 6.5) * rg.choice([-1, 1]); y0 = rg.uniform(-5, 5); on = lambda s, f, g: np.sin(X * f + g) * .6 + np.sin(X * f * 2.3 + g * 1.7) * .3 + np.sin(X * f * 5.1 + g * .6) * .1
            dz = z0 + 3.2 * on(X, .019, g1) + X * rg.uniform(-.012, .012); dy = Y - y0 - 1.9 * on(X, .026, g2) - .4 * on(X, .11, g3)
            for _ in range(rg.integers(0, 3)):   # des nœuds
                nx, ny, r = rg.uniform(8, 190), rg.uniform(-6, 6), rg.uniform(.7, 1.5); d = np.hypot((X - nx) / 2.0, Y - ny); w = np.exp(-(d / (r * 1.8)) ** 2); dz = dz + 4.2 * w * np.sign(z0)
                alb_n = np.exp(-(np.hypot((X - nx) / 1.25, Y - ny) / r) ** 4)
                ht[mm] -= alb_n * .5; alb[mm] -= alb_n[:, None] * np.array([.20, .20, .17]) * (.8 + .2 * np.sin(np.hypot((X - nx) / 1.25, Y - ny) * 14))[:, None]
            R = np.hypot(dy, dz * 1.15) + large[mm] * .10 + fib[mm] * .018; t = R * 1.75; f = t - np.floor(t); cerne = st(.0, .75, f) * (1 - st(.90, 1.0, f)); an = np.sin(np.floor(t) * 12.9898) * 43758.5; an = an - np.floor(an)
            teinte = np.array([.60, .405, .235]) * rg.uniform(.84, 1.10) + rg.uniform(-.02, .02) * np.array([1, .3, -.6]); c0 = teinte[None] * (1.10 - .34 * (cerne * (.45 + .55 * an))[:, None]) * np.array([1, 1, 1])
            c0 = c0 * (1 + .075 * fib[mm][:, None] + .035 * fin[mm][:, None]); po = np.clip(pores[mm] - 1.25, 0, 1) * (1 - cerne * .5); c0 = c0 * (1 - .42 * po[:, None]); alb[mm] += c0; ht[mm] += .16 * cerne * an + .06 * fib[mm] - .5 * po
            bord = np.minimum(y[mm] - a, b - y[mm]); 
            if jx: bord = np.minimum(bord, np.abs(X - jx))
            j = np.exp(-(bord / .10) ** 2); u = np.exp(-(bord / .45) ** 2); alb[mm] *= (1 - .80 * j - .16 * u)[:, None]; ht[mm] -= 2.4 * j + .9 * u
    for k in range(7):   # des chevilles de bois aux deux bouts
        for cx in (6, 194):
            for s in (-1, 1):
                cy = (bords[k] + bords[k + 1]) / 2 + s * 4.4; d = np.hypot(x - cx, y - cy); q = 1 - st(.50, .56, d); an = np.exp(-((d - .56) / .07) ** 2); alb = alb * (1 - .28 * q[..., None]) * (1 - .65 * an[..., None]); ht -= an * 1.2
    for _ in range(90):   # l'usure : rayures et marques de couteau
        a, l = rg.normal(0, .9), rg.uniform(1.5, 9); x0, y0 = rg.uniform(0, 200), rg.uniform(0, 130); n = int(l * P * 1.5); X, Y = ((x0 + np.cos(a) * np.linspace(0, l, n)) * P).astype(int), ((y0 + np.sin(a) * np.linspace(0, l, n)) * P).astype(int); ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H); ht[Y[ok], X[ok]] -= rg.uniform(.5, 1.6)
    for cx, cy, r in [(58, 44, 3.6), (131, 88, 3.9), (100, 61, 3.4), (160, 35, 3.7), (33, 92, 3.5)]:   # des ronds de verre
        d = np.hypot(x - cx, y - cy); an = np.exp(-((d - r) / .16) ** 2) * st(-.6, .8, sale); alb *= (1 - .22 * an)[..., None]
    ht = gaussian_filter(ht, .7); gx, gy = pente(ht); l = np.clip(1 - (gx + gy) * -1.25, .45, 1.6); br = np.clip((gx + gy) * 1.6 - .10, 0, 1) * .16
    c = alb * (1 - .10 * np.clip(sale, -1.5, 1.5))[..., None] * l[..., None] + br[..., None] * np.array([1, .93, .80]); c = np.clip(c, 0, 1) ** .92; ecrit(c, 'bois.webp', quality=86)

if 'roche' in Q:   # rouge, vert : pente ; bleu : clarté. Se répète, 40 cm
    n = 1024; a = bruit(n, n, 1.55, 2, 400, 21, 1, 1.0); r = 1 - np.abs(bruit(n, n, 1.75, 2, 300, 22, 1, .8)); r2 = 1 - np.abs(bruit(n, n, 1.4, 7, 400, 23)); lits = bruit(n, n, 1.6, 2, 200, 24, 6, 1)
    P_ = np.random.default_rng(5).random((90, 2)); T = np.concatenate([P_ + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); Y, X = np.mgrid[0:n, 0:n] / n; w = bruit(n, n, 1.8, 2, 90, 25) * .012; w2 = bruit(n, n, 1.8, 2, 90, 26) * .012; d, i = cKDTree(T * [1, 1.6]).query(np.stack([(X + w).ravel(), (Y + w2).ravel() * 1.6], -1), k=2); pan = np.random.default_rng(6).random(90)[i[:, 0].reshape(n, n) % 90]; f = np.exp(-((d[:, 1] - d[:, 0]).reshape(n, n) / .012) ** 1.2)
    h = a * .5 + r * .8 + r2 * .35 + lits * .35 + pan * 1.6 - f * 1.4; h = gaussian_filter(h, .8, mode='wrap'); gx, gy = pente(h); k = 2.6 * np.std(np.hypot(gx, gy)); lum = np.clip(.52 + .11 * a + .10 * (r - .3) + .10 * lits + (pan - .5) * .22 - f * .34, 0, 1)
    ecrit(np.stack([gx / k * .5 + .5, gy / k * .5 + .5, lum], -1), 'roche.webp', quality=92)

if 'lave' in Q:   # rouge : chaleur (1 = à vif) ; vert : grain de la croûte ; bleu : grands courants. Se répète
    n = 1024; Y, X = np.mgrid[0:n, 0:n] / n; w, w2 = bruit(n, n, 1.7, 2, 120, 31) * .017, bruit(n, n, 1.7, 2, 120, 32) * .017
    def fis(m, g, e):
        p = np.random.default_rng(g).random((m, 2)); T = np.concatenate([p + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, _ = cKDTree(T).query(np.stack([(X + w).ravel(), (Y + w2).ravel()], -1), k=2); return np.exp(-((d[:, 1] - d[:, 0]).reshape(n, n) / e) ** 1.0)
    co = st(-1.2, 1.6, bruit(n, n, 1.9, 1, 40, 33)); c = np.clip(fis(46, 34, .020) * 1.0 + fis(190, 35, .007) * .42 * co, 0, 1); g = np.clip(.5 + .16 * bruit(n, n, 1.1, 4, 400, 36) + .10 * (1 - np.abs(bruit(n, n, 1.3, 6, 300, 37))), 0, 1); ecrit(np.stack([c, g, co], -1), 'lave.webp', quality=92)

if 'ciel' in Q:   # le vide étoilé : nébuleuse et étoiles. Se répète
    n = 1536; a, b, c_ = [bruit(n, n, 1.75, 1, 300, 41 + i) for i in range(3)]; v = st(-.4, 2.0, a + .5 * (1 - np.abs(b))); u = st(-.2, 2.2, c_ + .5 * a); s = np.clip(bruit(n, n, 1.9, 2, 300, 45), 0, 2) * .4
    o = np.array([.012, .016, .045]) + v[..., None] ** 1.5 * np.array([.16, .22, .62]) + u[..., None] ** 1.8 * np.array([.62, .16, .50]) + (v * u)[..., None] * np.array([.35, .42, .45]); o *= (1 - .55 * np.clip(s, 0, 1))[..., None]; rg = np.random.default_rng(8); E = np.zeros((n, n, 3))
    for m, i0, i1 in ((5200, .10, .5), (520, .5, 1.0)): xx, yy = rg.integers(0, n, (2, m)); E[yy, xx] += (rg.uniform(i0, i1, m)[:, None] * np.stack([rg.uniform(.75, 1, m), rg.uniform(.82, 1, m), rg.uniform(.85, 1, m)], -1))
    G = gaussian_filter(E, (.75, .75, 0), mode='wrap') * 3.2
    for _ in range(34):
        x, y = rg.integers(0, n, 2); k = rg.uniform(.5, 1); yy, xx = np.ogrid[-26:27, -26:27]; r = np.hypot(xx, yy); t = k * (np.exp(-(r / 2.0) ** 2) * 1.2 + np.exp(-r / 6) * .30 + (np.exp(-np.abs(xx) / .8 - np.abs(yy) / 7) + np.exp(-np.abs(yy) / .8 - np.abs(xx) / 7)) * .5); iy, ix = (y + np.arange(-26, 27)) % n, (x + np.arange(-26, 27)) % n; G[np.ix_(iy, ix)] += t[..., None] * np.array([rg.uniform(.7, 1), .9, 1])
    ecrit(np.clip(o, 0, 1) ** .8 + G, 'ciel.webp', quality=88)
