"""Les textures du sol, qui se répètent sans raccord : sol.webp (rouge, vert : le grain de la neige en pente ; bleu : grains qui brillent) et glace.webp (le lac gelé).   python sol.py ../img/"""
import sys, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
D = sys.argv[1]; rg = np.random.default_rng(4)
def bruit(n, a, bas=2, haut=400, g=0):
    f = np.fft.fftfreq(n) * n; r = np.hypot(*np.meshgrid(f, f)); s = np.where((r >= bas) & (r <= haut), np.maximum(r, 1) ** -a, 0); z = np.fft.ifft2(np.fft.fft2(np.random.default_rng(g).standard_normal((n, n))) * s).real; return (z - z.mean()) / z.std()
n = 1024
h = bruit(n, 1.5, 6, 240, 1) * .8 + bruit(n, .6, 60, 330, 2) * .22; gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); k = 2.4 * np.std(np.hypot(gx, gy)); e = np.clip(bruit(n, 0, 120, 500, 3) / 3.4, 0, 1) ** 3
o = np.stack([gx / k * .5 + .5, gy / k * .5 + .5, e], -1); Image.fromarray((np.clip(o, 0, 1) * 255).astype('uint8')).resize((512, 512), Image.LANCZOS).quantize(4096 // 16, dither=0).convert('RGB').save(D + '/sol.webp', lossless=True, method=6)
n = 1536; y, x = np.mgrid[0:n, 0:n] / n; w1, w2 = bruit(n, 1.9, 2, 60, 5) * .012, bruit(n, 1.9, 2, 60, 6) * .012
def fissures(m, g, ep):
    P = np.random.default_rng(g).random((m, 2)); T = np.concatenate([P + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, _ = cKDTree(T).query(np.stack([(x + w1).ravel(), (y + w2).ravel()], -1), k=2); return np.exp(-((d[:, 1] - d[:, 0]).reshape(n, n) / ep) ** 1.1)
f = fissures(16, 7, .0024) * np.clip(.55 + bruit(n, 1.8, 1, 12, 8) * .5, 0, 1) + .55 * fissures(70, 9, .0016) * np.clip(bruit(n, 1.8, 1, 14, 10) * .8, 0, 1)
v = np.zeros((n, n))   # les traces des patins : de longues courbes fines
for _ in range(150):
    a, b, r = rg.random() * 6.28, rg.random() * 6.28, rg.uniform(.08, .5); c = rg.random(2); t = np.linspace(a, a + rg.uniform(.4, 1.8), 1800); X, Y = ((c[0] + r * np.cos(t)) % 1 * n).astype(int), ((c[1] + r * np.sin(t) * rg.uniform(.7, 1)) % 1 * n).astype(int); v[Y, X] = np.maximum(v[Y, X], rg.uniform(.25, .8))
from scipy.ndimage import gaussian_filter
v = np.clip(gaussian_filter(v, .8, mode='wrap') * 2.6, 0, 1); q = np.clip(.5 + bruit(n, 1.7, 2, 90, 11) * .22, 0, 1)[..., None]; bu = np.clip(bruit(n, .9, 40, 200, 12) - 1.9, 0, 1)[..., None]
c = np.array([.16, .36, .48]) * (1 - q) + np.array([.38, .62, .72]) * q; c = c + (np.array([.88, .96, 1]) - c) * (np.clip(f, 0, 1)[..., None] * .75); c = c + (np.array([.85, .93, .98]) - c) * (v[..., None] * .42); c = c + (np.array([.8, .92, .97]) - c) * bu * .5
Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(D + '/glace.webp', quality=84, method=6)
def fumee(g):   # une bouffée de vapeur
    n = 256; y, x = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; b = np.random.default_rng(g); A = np.zeros((n, n)); L = np.zeros((n, n))
    for _ in range(46):
        a, d, r = b.random() * 6.28, b.random() ** .6 * .52, b.uniform(.16, .36); X, Y = np.cos(a) * d, np.sin(a) * d; q = np.clip(1 - ((x - X) ** 2 + (y - Y) ** 2) / r / r, 0, 1); z = np.sqrt(q); l = .74 + .26 * np.clip((-(x - X) - (y - Y)) / r * .7 + z * .6, -1, 1); m = q ** .7 * .55; L = L * (1 - m) + l * m; A = A * (1 - m) + m
    L = L / np.maximum(A, .01); A *= np.clip(1.15 - np.hypot(x, y), 0, 1) ** .6; return np.dstack([np.clip(L * k, 0, 1) for k in (.96, .98, 1)] + [np.clip(A * 1.05, 0, 1)])
for i in range(3): Image.fromarray((fumee(20 + i) * 255).astype('uint8')).save(sys.argv[2] + f'/fumee{i}.png')
