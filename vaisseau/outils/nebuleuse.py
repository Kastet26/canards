"""La nébuleuse de fond : trois couches de nuages qui se répètent sans couture (bruit fractal fabriqué par transformée de Fourier).
Rouge et vert = deux couches de gaz, colorées par le jeu selon le secteur ; bleu = poussière sombre.   python3 nebuleuse.py"""
import numpy as np, os
from PIL import Image
N = 1024; rng = np.random.default_rng(5)
fx = np.fft.fftfreq(N)[:, None] * N; fy = np.fft.fftfreq(N)[None, :] * N; F = np.hypot(fx, fy); F[0, 0] = 1


def bruit(beta, coupe=1.5):
    s = np.fft.fft2(rng.standard_normal((N, N))) / F ** beta * (F > coupe)
    b = np.real(np.fft.ifft2(s)); b -= b.min(); return b / b.max()


def tord(a, dx, dy, k):
    y, x = np.mgrid[0:N, 0:N]; xs = (x + (dx - .5) * k) % N; ys = (y + (dy - .5) * k) % N
    x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int); tx = xs - x0; ty = ys - y0; x1 = (x0 + 1) % N; y1 = (y0 + 1) % N
    return a[y0, x0] * (1 - tx) * (1 - ty) + a[y0, x1] * tx * (1 - ty) + a[y1, x0] * (1 - tx) * ty + a[y1, x1] * tx * ty


def couche(beta, pli, seuil, gamma):
    a = tord(bruit(beta), bruit(1.9), bruit(1.9), pli); a = tord(a, bruit(2.2), bruit(2.2), pli * .5)
    fil = 1 - np.abs(bruit(1.6) * 2 - 1); a = a * (.55 + .45 * fil ** 2)      # filaments
    a = np.clip((a - seuil) / (a.max() - seuil), 0, 1) ** gamma
    return a


r = couche(1.75, 420, .30, 1.5); g = couche(1.6, 520, .36, 1.9); b = couche(1.9, 380, .42, 1.2)
im = np.dstack([r, g, b]); im = (np.clip(im, 0, 1) * 255 + rng.random((N, N, 3))).astype(np.uint8)
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'nebuleuse.webp')
Image.fromarray(im).save(d, 'WEBP', quality=86, method=6); print(d, os.path.getsize(d) // 1024, 'Ko')
Image.fromarray(im).save('/tmp/vaisseau/neb.jpg', quality=85)
