"""Range les lutins du train dans une seule image (img/lutins.webp) et écrit leur plan (lutins.js). Le milieu de chaque lutin reste le milieu de l'image calculée.
   python atlas.py dossier_lutins/ ../"""
import sys, os, glob, json, math
import numpy as np
from PIL import Image
src, dest = sys.argv[1:3]; S = []
def px(n):   # points par cm de l'image calculée, puis de l'image rangée
    if n.startswith('fumee'): return 25.6, 14
    if n.startswith('montgolfiere'): return 28 * .8, 15
    if n in ('loco', 'locoL', 'tender', 'cadeaux', 'fourgon', 'fourgonL', 'colis', 'voie') or n.startswith('voiture'): return 32, 21
    return 28, 18.5
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]; i = Image.open(f).convert('RGBA'); a, b = px(n); A = np.asarray(i).astype(float) / 255
    if n.endswith('L'): m = A[..., :3].max(-1) * A[..., 3]; A = np.dstack([np.where(m[..., None] > .004, A[..., :3] * A[..., 3:] / np.maximum(m, .004)[..., None], 0), m]); i = Image.fromarray((np.clip(A, 0, 1) * 255).astype('uint8'), 'RGBA')
    if n == 'voie': w = i.width; c = round(12 * 32 / 2); i = i.crop((w // 2 - round(3.5 * 32), 0, w // 2 + round(3.5 * 32), i.height))   # 7 cm qui se répètent
    else:
        o = np.argwhere(np.asarray(i)[..., 3] > 6); cy, cx = i.height / 2, i.width / 2; hx = min(cx, max(abs(o[:, 1] - cx)) + 3); hy = min(cy, max(abs(o[:, 0] - cy)) + 3); i = i.crop((round(cx - hx), round(cy - hy), round(cx + hx), round(cy + hy)))
    w, h = i.width / a, i.height / a; q = Image.fromarray(np.asarray(i)).convert('RGBa').resize((max(2, round(w * b)), max(2, round(h * b))), Image.LANCZOS).convert('RGBA'); S.append((n, q, w, h))
def fait(n, px, cm, f):
    y, x = np.mgrid[0:px, 0:px]; r = np.hypot(x + .5 - px / 2, y + .5 - px / 2) / (px / 2); o = np.ones((px, px, 4)); o[..., 3] = np.clip(f(r), 0, 1); S.append((n, Image.fromarray((o * 255).astype('uint8'), 'RGBA'), cm, cm))
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
fait('halo', 128, 10, lambda r: np.exp(-r * r * 4.2) - .015); fait('disque', 512, 20, lambda r: 1 - st(.955, .995, r)); fait('flocon', 32, 1, lambda r: (1 - st(.35, .95, r)) * .95)
S.sort(key=lambda s: -s[1].height); W = 2560; x = y = h = 0; pad = 12; P = {}; pos = []
for n, i, w, hh in S:
    if x + i.width + pad > W: x = 0; y += h; h = 0
    pos.append((x + pad // 2, y + pad // 2)); x += i.width + pad; h = max(h, i.height + pad)
H = 4 * math.ceil((y + h) / 4); A = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for (n, i, w, hh), (a, b) in zip(S, pos): A.paste(i, (a, b)); e = 1 if n == 'voie' else 0; P[n] = [round((a + e) / W, 6), round(b / H, 6), round((a + i.width - e) / W, 6), round((b + i.height) / H, 6), round(w, 3), round(hh, 3)]
A.save(dest + '/img/lutins.webp', quality=88, alpha_quality=92, method=6)
open(dest + '/lutins.js', 'w').write("/* Fabriqué par outils/atlas.py : la place de chaque lutin du train dans img/lutins.webp et sa taille sur la table, en cm. */\n'use strict';\nconst LUTINS=Object.fromEntries(Object.entries(" + json.dumps(P, separators=(',', ':')) + ").map(([n,a])=>[n,{u0:a[0],v0:a[1],u1:a[2],v1:a[3],w:a[4],h:a[5]}]));\n")
print(W, H, len(P))
