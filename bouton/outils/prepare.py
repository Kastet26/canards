# Les rendus de images.py, nettoyés, réduits et rangés en WebP dans bouton/img : python prepare.py <rendus> <bouton/img>
import sys, os, numpy as np
from PIL import Image, ImageEnhance
E, S = sys.argv[1:3]
def net(im, boost=1., cote=None):
    """le receveur d'ombre laisse un voile jusqu'au bord : on le retire"""
    a = np.asarray(im.convert('RGBA')).astype(float) / 255; h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; r = np.hypot(x - w / 2 + .5, y - h / 2 + .5) / (w / 2)
    al = a[..., 3]; al = np.where(al > .97, 1, np.clip((al - .07) / .90, 0, 1)) * np.clip((1.0 - r) / .07, 0, 1); a[..., 3] = np.clip(al * boost, 0, 1)
    return Image.fromarray((a * 255 + .5).astype('uint8'))
def lit(n): return Image.open(os.path.join(E, n + '.png'))
def range_(im, n, c, q=86): im.resize((c, c), Image.LANCZOS).save(os.path.join(S, n + '.webp'), quality=q, method=6, alpha_quality=90); print(n, os.path.getsize(os.path.join(S, n + '.webp')) // 1024, 'Ko')
s = net(lit('socle')); a = s.getchannel('A'); s = ImageEnhance.Color(s.convert('RGB')).enhance(1.28); s.putalpha(a); range_(s, 'socle', 1000)
def sature(im, k):
    a = im.getchannel('A'); im = ImageEnhance.Color(im.convert('RGB')).enhance(k); im.putalpha(a); return im
for n in ('b0', 'b1', 'b2', 'b3'): range_(net(lit(n)), n, 900)
for n in ('v0', 'v3'): range_(sature(net(lit(n)), 1.4), n, 900)
def allume(n):
    """le bouton éclairé du dedans : le rendu dit où passe la lumière, la teinte reste d'un rouge franc (le rendu, lui, la délave)"""
    b, l = (np.asarray(net(lit(k + n))).astype(float) / 255 for k in 'bl'); m = np.clip((l[..., 1] - b[..., 1]) / .42, 0, 1)[..., None]
    b[..., :3] = 1 - (1 - b[..., :3]) * (1 - m * np.array([.95, .11, .06])); return Image.fromarray((b * 255 + .5).astype('uint8'))
for n in '03': range_(allume(n), 'l' + n, 900)
range_(net(lit('cloche'), 1.6), 'cloche', 900); range_(lit('gyro'), 'gyro', 480); range_(net(lit('vis')), 'vis', 128)
range_(lit('fond').convert('RGB'), 'fond', 1600, 80)
for n in ('bougie-oui', 'bougie-non'): range_(lit(n).convert('RGB'), n, 1600, 93)
