"""Les deux tuiles de l'eau (512 × 512, elles se raccordent) :
   eau.png     R, V = pente des vaguelettes ; B = hauteur
   reflets.png R = caustiques (la lumière que les vagues concentrent au fond, 6 millions de rayons) ; V = écume ; B = bruit doux
   v/bin/python eau.py sortie/"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
o = sys.argv[1]; N = 512; rg = np.random.default_rng(4)
def bruit(pente, fmin, fmax, graine):
    r = np.random.default_rng(graine); k = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(k, k); m = np.hypot(kx, ky); a = np.where((m >= fmin) & (m <= fmax), 1 / np.maximum(m, 1) ** pente, 0)
    h = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((N, N)))).real; return h / h.std()
h = bruit(1.9, 3, 60, 1); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; s = 3.2 * max(gx.std(), gy.std())
Image.fromarray(np.stack([np.clip(gx / s * .5 + .5, 0, 1), np.clip(gy / s * .5 + .5, 0, 1), np.clip(h / 6 + .5, 0, 1)], 2).__mul__(255).round().astype('uint8')).save(o + '/eau.png')
# caustiques : chaque rayon est dévié par la pente d'une houle plus large, puis on compte où il tombe
q = bruit(2.6, 3, 22, 9); n = 2450; X, Y = np.meshgrid((np.arange(n) + .5) / n * N, (np.arange(n) + .5) / n * N); px = ndimage.map_coordinates((np.roll(q, -1, 1) - np.roll(q, 1, 1)) / 2, [Y, X], order=1, mode='grid-wrap'); py = ndimage.map_coordinates((np.roll(q, -1, 0) - np.roll(q, 1, 0)) / 2, [Y, X], order=1, mode='grid-wrap')
f = 190; c, _, _ = np.histogram2d(((Y - py * f) % N).ravel(), ((X - px * f) % N).ravel(), bins=N, range=[[0, N], [0, N]]); c = c / c.mean(); c = ndimage.gaussian_filter(c, .8, mode='wrap'); c = np.clip(c / 4.2, 0, 1) ** .75
# écume : des bulles serrées de toutes tailles
def bulles(k, g):
    p = np.random.default_rng(g).random((k, 2)) * N; P = np.concatenate([p + (a * N, b * N) for a in (-1, 0, 1) for b in (-1, 0, 1)]); G = np.stack(np.meshgrid(np.arange(N), np.arange(N)), 2).reshape(-1, 2); d, _ = cKDTree(P).query(G, k=2, workers=-1); e = (d[:, 1] - d[:, 0]).reshape(N, N); return 1 - np.clip(e / e.max() * 3.2, 0, 1)
e = .5 * bulles(420, 1) + .3 * bulles(1700, 2) + .2 * bulles(5200, 3); m = bruit(1.6, 2, 14, 5); e = np.clip(e * .75 + m * .13 + .08, 0, 1)
d = np.clip(bruit(1.5, 2, 24, 7) / 6 + .5, 0, 1)
Image.fromarray((np.stack([c, e, d], 2) * 255).round().astype('uint8')).save(o + '/reflets.png'); print(c.mean(), e.mean())
