"""Les yeux dans le noir : la peau, l'iris, les dents, la langue, le givre et les petits effets. Tout est calculé ici (numpy, pillow, scipy), sans photo.
   python matieres.py ../img/"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
D = sys.argv[1]
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def bruit(h, w, a, bas=1, haut=9999, g=0):
    fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.fftfreq(w)[None] * w; r = np.hypot(fx * min(h, w) / w, fy * min(h, w) / h) if h != w else np.hypot(fx, fy)
    s = np.where((r >= bas) & (r <= haut), np.maximum(r, 1) ** -a, 0); z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(g).standard_normal((h, w))) * s).real; return (z - z.mean()) / z.std()
def voronoi(n, N, g):   # cellules qui se raccordent aux bords : distance au bord de la cellule, numéro
    from scipy.spatial import cKDTree
    q = int(np.sqrt(N)); r = np.random.default_rng(g); i, j = np.mgrid[0:q, 0:q]; P = np.stack([(i + .5 + r.uniform(-.42, .42, (q, q))) / q, (j + .5 + r.uniform(-.42, .42, (q, q))) / q], -1).reshape(-1, 2)
    T = np.concatenate([P + [a, b] for a in (-1, 0, 1) for b in (-1, 0, 1)]); y, x = np.mgrid[0:n, 0:n] / n
    dx = bruit(n, n, 1.6, 2, 40, g + 5) * .010; dy = bruit(n, n, 1.6, 2, 40, g + 6) * .010
    d, k = cKDTree(T).query(np.stack([y + dy, x + dx], -1), k=2); return (d[..., 1] - d[..., 0]) * q, k[..., 0] % len(P)
def sauve(c, n, **k): Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype('uint8')).save(f'{D}/{n}', **k)
def lum(h, alb, k=1, spec=.5, dur=30, L=(-.35, -.6, .72), amb=.30, ao=10):
    gy, gx = np.gradient(h * k); n = np.stack([-gx, -gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array(L) / np.linalg.norm(L); d = np.clip(n @ L, 0, 1); H = L + [0, 0, 1]; H /= np.linalg.norm(H); s = np.clip(n @ H, 0, 1) ** dur * spec
    o = np.clip(1 - np.clip(gaussian_filter(h, ao) - h, 0, None) * 1.5 / ao, .25, 1); return alb * ((amb + (1 - amb) * 1.3 * d) * o)[..., None] + s[..., None] * o[..., None]
# ---------- la peau : grosses écailles souples, plis et pores ; R et V la pente, B le ton ----------
n = 512; b1, i1 = voronoi(n, 200, 3); b2, i2 = voronoi(n, 1700, 9); ton = np.random.default_rng(1).uniform(0, 1, 5000)
h = st(0, .55, b1) * 7 + st(0, .6, b2) * 2.0 + bruit(n, n, 1.7, 2, 60, 2) * 1.3; H = np.pad(h, 24, 'wrap'); gy, gx = np.gradient(gaussian_filter(H, .8)); gx, gy = gx[24:-24, 24:-24], gy[24:-24, 24:-24]
t = .30 + .30 * st(0, .35, b1) + .16 * st(0, .4, b2) + .20 * (ton[i1] - .5) + .06 * bruit(n, n, 1.4, 2, 40, 7); sauve(np.dstack([.5 + gx * .34, .5 + gy * .34, t]), 'peau.webp', lossless=True)
# ---------- l'iris déroulé : angle en x (se raccorde), du bord de la pupille (bas) au blanc (haut) ----------
W, H_ = 1024, 128; y, x = np.mgrid[0:H_, 0:W]; r = 1 - y / (H_ - 1.); a = np.zeros((H_, W))
for f, amp, g in ((90, .5, 1), (190, .35, 2), (420, .22, 3)):
    s = bruit(H_, W, 0, 1, 9999, g); F = np.fft.fft2(s); fx = np.abs(np.fft.fftfreq(W) * W)[None]; fy = np.abs(np.fft.fftfreq(H_) * H_)[:, None]; s = np.fft.ifft2(F * np.exp(-((fx - f) / (f * .35)) ** 2 - (fy / 5.) ** 2)).real; a += amp * s / s.std()
tr = bruit(H_, W, 1.2, 3, 30, 8); fib = np.clip(.50 + .20 * a + .06 * tr, 0, 1); col = np.exp(-((r - .30 - .03 * a) / .05) ** 2); cry = st(1.1, 2.0, tr) * st(.3, .5, r) * (1 - st(.75, .9, r)); v = fib * (1 - .5 * cry) + .22 * col
sauve(np.dstack([v, st(.25, .9, 1 - r + .05 * a), cry]), 'iris.webp', quality=88)
# ---------- les dents : une rangée qui se raccorde, la pointe en bas ----------
W, HH = 1024, 256; y, x = np.mgrid[0:HH, 0:W].astype(float); h = np.zeros((HH, W)); al = np.zeros((HH, W)); num = np.zeros((HH, W)); rg = np.random.default_rng(12); lar = np.array([118, 92, 134, 98, 126, 104, 88, 138, 126]); lar = lar * W / lar.sum(); cx = np.cumsum(lar) - lar / 2; LO = [205, 160, 236, 172, 214, 152, 178, 240, 190]
for i, (c, l, lo) in enumerate(zip(cx, lar, LO)):
    lean = rg.uniform(-10, 10); dx = (x - c - lean * (y / 200) + W / 2) % W - W / 2; v = y / lo; w = l * .56 * np.clip(1 - np.clip(v, 0, 1) ** 2.1, 0, 1) ** .62 * (1 + .10 * np.sin(np.clip(v, 0, 1) * 3.1)); u = np.abs(dx) / np.maximum(w, .5); m = np.where((v < 1) & (u < 1), 1., 0); z = np.sqrt(np.clip(1 - u ** 2.3, 0, 1)) * 40 * np.tanh(w / 40) * 1.1 * np.sqrt(np.clip(1 - np.clip(v, 0, 1) ** 4, 0, 1)); z += 1.0 * np.sin(dx * .32 + i) * m * (1 - v)
    k = z + (9 if lo > 200 else 0) * m > h; h = np.where(k & (m > 0), z + (9 if lo > 200 else 0), h); num = np.where(k & (m > 0), i, num); al = np.maximum(al, m)
al = gaussian_filter(al, .9); v = y / 220; tart = st(.45, .02, v + .05 * bruit(HH, W, 1.2, 3, 50, 4)); base = np.array([.93, .88, .74])[None, None] * (1 - .05 * np.sin(num * 7.1))[..., None]; base = base * (1 - tart[..., None] * .62) + tart[..., None] * np.array([.44, .27, .10]) * .62; base = base * (1 - .10 * st(.8, 1.8, bruit(HH, W, 1.0, 6, 200, 5)))[..., None]
c = lum(h, base, .9, .55, 34, amb=.34, ao=6)
gen = 34 + 13 * np.cos((np.minimum.reduce([np.abs((x - q + W / 2) % W - W / 2) / (l / 2) for q, l in zip(cx, lar)])).clip(0, 1) * np.pi) * -1; mg = st(3, -3, y - gen); hg = np.sqrt(np.clip((gen - y) / 24, 0, 1)) * 15 + bruit(HH, W, 1.5, 4, 80, 6) * .8; cg = lum(hg, np.array([.55, .12, .14])[None, None] * (1 + .1 * bruit(HH, W, 1.4, 3, 60, 9))[..., None], .9, .6, 26, amb=.3, ao=7)
c = c * (1 - .45 * st(26, 0, y - gen))[..., None]; c = c * (1 - mg[..., None]) + cg * mg[..., None]; sauve(np.dstack([c, np.maximum(al, mg)]), 'dents.webp', quality=88)
# ---------- la langue : la racine en haut, la pointe en bas ----------
W, HH = 256, 768; y, x = np.mgrid[0:HH, 0:W].astype(float); X = (x - 127.5) / 127.5; v = y / HH; w = .93 * np.sqrt(np.clip(1 - (np.clip(v - .70, 0, 1) / .295) ** 2.2, 0, 1)); u = np.abs(X) / np.maximum(w, .01); al = 1 - st(.965, 1.0, u); al[v > .994] = 0; z = np.sqrt(np.clip(1 - np.clip(u, 0, 1) ** 3.0, 0, 1)) * 46 * np.minimum(w / .9, 1); z -= 13 * np.exp(-(X / .10) ** 2) * st(.98, .75, v); b, k = voronoi(768, 3000, 21); pap = st(0, .7, b[:, :256]); z += pap * 2.6 + bruit(HH, W, 1.6, 3, 40, 2) * 1.0
alb = np.array([.80, .22, .25])[None, None] * (1 + .10 * bruit(HH, W, 1.5, 2, 30, 3))[..., None] + (pap * .06)[..., None] * np.array([1, .7, .7]); alb = alb * (1 - .30 * np.exp(-(X / .12) ** 2))[..., None]; sauve(np.dstack([lum(z, alb, .85, .75, 22, amb=.34, ao=9), al]), 'langue.webp', quality=88)
# ---------- le givre : R la forme des aiguilles, V l'instant où il pousse (du bord vers le centre se fait dans la page) ----------
n = 512; b, k = voronoi(n, 60, 33); y, x = np.mgrid[0:n, 0:n] / n; an = np.random.default_rng(3).uniform(0, 6.28, 4000)[k]; f = np.zeros((n, n))
for q in range(3): aa = an + q * 1.047; f = np.maximum(f, .5 + .5 * np.sin((x * np.cos(aa) + y * np.sin(aa)) * 2 * np.pi * 34 + bruit(n, n, 1.4, 2, 30, q) * 1.6))
nz = bruit(n, n, 1.3, 2, 200, 40); sauve(np.dstack([np.clip(.30 + .55 * f ** 3 + .12 * nz + .35 * st(.12, 0, b), 0, 1), np.clip(.5 + .22 * bruit(n, n, 1.5, 1, 60, 41) + .12 * (f - .5), 0, 1), st(.10, 0, b)]), 'givre.webp', quality=86)
# ---------- les effets : planche de 4 x 4 cases de 256, blanc à teinter ----------
P = np.zeros((1024, 1024, 4)); n = 256; y, x = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(x, y); an = np.arctan2(y, x)
def pose(i, rgb, a): P[i // 4 * n:i // 4 * n + n, i % 4 * n:i % 4 * n + n] = np.dstack([np.broadcast_to(rgb, (n, n, 3)), np.clip(a, 0, 1) * st(1, .97, np.maximum(np.abs(x), np.abs(y)))])
un = np.ones((n, n, 3)); bord = st(1, .55, r)
pose(0, un, np.exp(-(r / .36) ** 2) * bord)                                            # 0 lueur douce
for q in (0, 1): b = bruit(n, n, 1.7, 2, 40, 50 + q); m = st(.05, .75, 1 - r + .22 * b); pose(1 + q, np.repeat((.72 + .16 * bruit(n, n, 1.5, 2, 30, 60 + q) - .18 * y)[..., None], 3, 2), m * .8)   # 1, 2 vapeur
for q in (0, 1):                                                                        # 3, 4 flamme, la base en bas
    b = bruit(n, n, 1.5, 2, 24, 70 + q); yy = (1 - y) / 2; wx = .62 * np.clip(yy * 5, 0, 1) ** .5 * np.clip(1 - yy, 0, 1) ** .75; u = np.abs(x + .16 * b * yy + .1 * np.sin(yy * 7 + q * 2)) / np.maximum(wx, .02); m = st(1.05, .25, u) * st(0, .12, yy) * st(1, .8, yy); ch = np.clip(m * 1.25 - yy * .42, 0, 1); pose(3 + q, np.dstack([np.ones((n, n)), np.clip(.16 + 1.0 * ch, 0, 1), np.clip(ch * 1.6 - .85, 0, 1)]), m)
# 5 goutte
yy = y * 1.05; w = .46 * np.sqrt(np.clip(1 - ((yy - .30) / .62) ** 2, 0, 1)); ww = np.where(yy > .1, w, .46 * np.clip((yy + .95) / 1.05, 0, 1) ** 1.35); u = np.abs(x) / np.maximum(ww, .01); m = st(1.04, .94, u) * (yy < .92) * (yy > -.95); s = np.exp(-(((x + .16) / .07) ** 2 + ((yy - .18) / .18) ** 2)); pose(5, np.repeat((.55 + .35 * st(.2, 1, u) + s)[..., None], 3, 2), m * (.35 + .55 * st(.3, 1, u) + s))
# 6 bulle
m = st(1, .97, r / .94); ri = st(.62, .96, r) ** 1.4; s = np.exp(-(((x + .42) * .8 + (y + .42) * .8) / .10) ** 2 - (((x + .42) - (y + .42)) / .30) ** 2); pose(6, np.dstack([.80 + .2 * np.sin(an * 2), .86 + .14 * np.sin(an * 2 + 2), 1 + 0 * r]), m * (.05 + .75 * ri + s))
# 7 coeur
X, Y = np.abs(x) * 1.18, -y * 1.18 + .02; f = (X ** 2 + (Y * 1.05 - .62 * np.sqrt(X + 1e-6)) ** 2 - .62) * .35; m = st(.012, -.012, f); z = np.sqrt(np.clip(gaussian_filter(m, 26), 0, 1)) * 60 * m; c = lum(z, np.repeat(np.array([[[.90, .10, .20]]]), n, 0).repeat(n, 1), .8, .7, 24, amb=.4, ao=5); pose(7, c, gaussian_filter(m, .8))
# 8 éclaboussure
rg = np.random.default_rng(8); q0 = 1.1 / (1 + (r / .30) ** 4)   # des boules qui fondent les unes dans les autres
for _ in range(24): a, d, q = rg.uniform(0, 6.28), rg.uniform(.26, .80) ** 1.1, rg.uniform(.05, .15); q *= 1.25 - d; q0 = q0 + 1.0 / (1 + (np.hypot(x - np.cos(a) * d, y - np.sin(a) * d) / q) ** 4)
m = st(.42, .52, q0) * st(1, .95, r)
z = np.sqrt(np.clip(gaussian_filter(m, 9), 0, 1)) * 34; pose(8, lum(z, un * .62, .9, .9, 26, amb=.35, ao=5), gaussian_filter(m, .8))
# 9, 10 la mouche, ailes hautes et basses (vue de dos, tête en haut)
for q in (0, 1):
    h = np.zeros((n, n)); m = np.zeros((n, n)); c = np.zeros((n, n, 3))
    for cx_, cy_, a, b, co in ((0, .26, .20, .34, (.10, .16, .12)), (0, -.12, .19, .20, (.12, .13, .14)), (0, -.40, .21, .13, (.10, .09, .09)), (-.13, -.42, .10, .11, (.55, .08, .05)), (.13, -.42, .10, .11, (.55, .08, .05))):
        d = np.hypot((x - cx_) / a, (y - cy_) / b); k = d < 1; h = np.where(k, np.sqrt(np.clip(1 - d * d, 0, 1)) * 24, h); c[k] = co; m = np.maximum(m, st(1.06, .96, d))
    c = lum(h, c * 1.6, .8, .9, 14, amb=.4, ao=5); wa = np.zeros((n, n))
    for s in (-1, 1): t_ = s * (.95 if q == 0 else .45); X = (x - s * .1) * np.cos(t_) + (y + .12) * np.sin(t_) * 1; Y = -(x - s * .1) * np.sin(t_) + (y + .12) * np.cos(t_); wa = np.maximum(wa, st(1.05, .9, np.hypot(X / .17, (Y - .42) / .44)))
    pose(9 + q, c * m[..., None] + (1 - m[..., None]) * np.array([.75, .85, .9]), np.maximum(m, wa * .38))
# 11 étoile de lumière, 12 éclat de glace, 13 confetti, 14 anneau, 15 fissures
pose(11, un, np.clip(np.exp(-np.abs(x) / .03) * np.exp(-np.abs(y) / .28) + np.exp(-np.abs(y) / .03) * np.exp(-np.abs(x) / .28) + np.exp(-(r / .10) ** 2), 0, 1) * bord)
m = ((y > -.8) & (y - 1.3 * x < .75) & (y + 1.9 * x < .9) & (x > -.75)).astype(float); z = np.minimum.reduce([y + .8, (.75 - y + 1.3 * x) / 1.64, (.9 - y - 1.9 * x) / 2.15]).clip(0, .16) * 120; pose(12, lum(z, np.broadcast_to([.62, .80, .92], (n, n, 3)), .5, .8, 10, amb=.45, ao=4), gaussian_filter(m, .8) * .85)
m = ((np.abs(x) < .8) & (np.abs(y) < .42)).astype(float); pose(13, un * (.75 + .25 * np.sin(x * 4 + 1))[..., None], gaussian_filter(m, .8)); pose(14, un, np.exp(-((r - .80) / .05) ** 2))
m = np.zeros((n, n)); rg = np.random.default_rng(5)
from PIL import ImageDraw
I = Image.new('L', (n * 2, n * 2), 0); g = ImageDraw.Draw(I)
for q in range(11):
    a = q / 11 * 6.28 + rg.uniform(-.2, .2); X, Y = n * 1., n * 1.; L = rg.uniform(.6, .93) * n; d = 0
    while d < L: a += rg.uniform(-.45, .45); s = rg.uniform(14, 34); X2, Y2 = X + np.cos(a) * s, Y + np.sin(a) * s; g.line([(X, Y), (X2, Y2)], fill=255, width=max(2, int(7 * (1 - d / L)))); X, Y = X2, Y2; d += s
pose(15, un, np.asarray(I.resize((n, n), 3)) / 255.)
sauve(P, 'effets.webp', quality=90)
