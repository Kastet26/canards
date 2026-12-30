"""Range les lutins de la table qui craque dans une seule image (img/lutins.webp) et écrit leur plan (lutins.js).   python atlas.py dossier_lutins/ ../"""
import sys, json, math
import numpy as np
from PIL import Image
src, dest = sys.argv[1:3]; S = []
# nom : largeur sur la table (cm), points par cm dans l'image rangée
T = {'serpent': (150, 13.6), 'tete': (32, 15), 'baleine': (110, 13), 'tentacule': (110, 16), 'impact': (26, 18), 'fumee0': (12, 16), 'fumee1': (12, 16), 'fumee2': (12, 16), **{f'eclat{k}': (4, 40) for k in range(5)}}
for n, (cm, d) in T.items():
    i = Image.open(f'{src}/{n}.png').convert('RGBA'); h = cm * i.height / i.width; S.append((n, i.convert('RGBa').resize((round(cm * d), round(h * d)), Image.LANCZOS).convert('RGBA'), cm, h))
def fait(n, px, cm, f):
    y, x = np.mgrid[0:px, 0:px]; r = np.hypot(x + .5 - px / 2, y + .5 - px / 2) / (px / 2); o = np.ones((px, px, 4)); o[..., 3] = np.clip(f(r), 0, 1); S.append((n, Image.fromarray((o * 255).astype('uint8'), 'RGBA'), cm, cm))
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
fait('halo', 128, 10, lambda r: np.exp(-r * r * 4.2) - .015); fait('disque', 512, 20, lambda r: 1 - st(.955, .995, r)); fait('grain', 32, 1, lambda r: (1 - st(.35, .95, r)) * .95); fait('anneau', 256, 20, lambda r: np.exp(-((r - .80) / .055) ** 2))
S.sort(key=lambda s: -s[1].height); W = 2560; x = y = h = 0; pad = 14; P = {}; pos = []
for n, i, w, hh in S:
    if x + i.width + pad > W: x = 0; y += h; h = 0
    pos.append((x + pad // 2, y + pad // 2)); x += i.width + pad; h = max(h, i.height + pad)
H = 4 * math.ceil((y + h) / 4); A = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for (n, i, w, hh), (a, b) in zip(S, pos): A.paste(i, (a, b)); P[n] = [round(a / W, 6), round(b / H, 6), round((a + i.width) / W, 6), round((b + i.height) / H, 6), round(w, 3), round(hh, 3)]
A.save(dest + '/img/lutins.webp', quality=88, alpha_quality=92, method=6)
open(dest + '/lutins.js', 'w').write("/* Fabriqué par outils/atlas.py : la place de chaque lutin de la table qui craque dans img/lutins.webp et sa taille sur la table, en cm. */\n'use strict';\nconst LUTINS=Object.fromEntries(Object.entries(" + json.dumps(P, separators=(',', ':')) + ").map(([n,a])=>[n,{u0:a[0],v0:a[1],u1:a[2],v1:a[3],w:a[4],h:a[5]}]));\n"); print(W, H, len(P))
